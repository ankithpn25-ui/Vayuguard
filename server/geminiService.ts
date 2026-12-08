import { GoogleGenAI, Type } from '@google/genai';
import type {
  AqiDashboardData,
  ChatMessage,
  HealthAdvisory,
  LungDoseResult,
  UserHealthProfile,
} from '../src/types.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to generate AI health advisories.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildContextSummary(
  aqi: AqiDashboardData,
  profile: UserHealthProfile
): string {
  const pollutantLines = aqi.pollutants
    .map(
      (p) =>
        `- ${p.label} (${p.fullName}): ${p.value} ${p.unit} (${(
          p.value / p.whoLimit
        ).toFixed(1)}x WHO limit of ${p.whoLimit} ${p.unit}, sub-index ${p.subIndex})`
    )
    .join('\n');

  const trendValues = aqi.hourlyTrend.map((h) => h.aqi);
  const minAqi = trendValues.length ? Math.min(...trendValues) : aqi.aqi;
  const maxAqi = trendValues.length ? Math.max(...trendValues) : aqi.aqi;
  const bestHours = aqi.hourlyTrend
    .slice()
    .sort((a, b) => a.aqi - b.aqi)
    .slice(0, 3)
    .map((h) => `${h.hourLabel} (AQI ${h.aqi})`)
    .join(', ');

  const wardLines = aqi.wards
    .map(
      (w) =>
        `- ${w.wardName} [${w.sectorType}]: AQI ${w.aqi} (${w.severity}), PM2.5 ${w.pm25} µg/m³`
    )
    .join('\n');

  return `Location: ${aqi.displayName} (${aqi.region}) | Mode: ${aqi.dataMode.toUpperCase()}
Overall AQI: ${aqi.aqi} (${aqi.severity}) | Dominant Pollutant: ${aqi.dominantPollutant}
24h AQI Range: Min ${minAqi} to Max ${maxAqi} | Lowest-AQI Hours: ${bestHours || 'N/A'}

Pollutant Concentrations:
${pollutantLines}

Hyperlocal Ward Breakdown:
${wardLines}

User Health Profile:
- Age Group: ${profile.ageGroup}
- Health Sensitivity: ${profile.sensitivity}
- Planned Activity: ${profile.activity}`;
}

export async function generateHealthAdvisory(
  aqi: AqiDashboardData,
  profile: UserHealthProfile
): Promise<HealthAdvisory> {
  const ai = getGeminiClient();
  const context = buildContextSummary(aqi, profile);

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Analyze the following hyperlocal air quality telemetry and user health profile. Produce a medically grounded, practical, concise personalized health and activity advisory.\n\n${context}`,
    config: {
      systemInstruction:
        'You are VayuGuard AI, an environmental pulmonology and preventive health advisor. Ground every recommendation strictly in the provided AQI numbers, pollutant ratios against WHO guidelines, 24-hour trend, and user age/sensitivity/planned activity. Be specific with durations, mask grades (e.g. N95/FFP2, N99, or none needed), indoor HEPA/ventilation steps, and actionable symptoms.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description: '2-sentence clinical and environmental risk summary.',
          },
          riskLevel: {
            type: Type.STRING,
            description: 'One of: Low, Moderate, Elevated, High, Critical.',
          },
          safeExposureWindow: {
            type: Type.OBJECT,
            properties: {
              windowText: {
                type: Type.STRING,
                description: 'Best time window today based on the 24h AQI curve.',
              },
              maxOutdoorMinutes: {
                type: Type.INTEGER,
                description: 'Recommended maximum continuous outdoor minutes.',
              },
              maskRecommendation: {
                type: Type.STRING,
                description: 'Exact mask guidance e.g. "N95 / FFP2 Respirator Required".',
              },
              maskReason: {
                type: Type.STRING,
                description: 'Brief explanation tied to dominant pollutant particle/gas size.',
              },
            },
            required: ['windowText', 'maxOutdoorMinutes', 'maskRecommendation', 'maskReason'],
          },
          activityModification: {
            type: Type.OBJECT,
            properties: {
              guidance: {
                type: Type.STRING,
                description: 'Concrete guidance for the user planned activity.',
              },
              intensityCap: {
                type: Type.STRING,
                description: 'Minute-ventilation / pace / exertion limit.',
              },
              recommendedAlternative: {
                type: Type.STRING,
                description: 'Safer indoor or timing alternative.',
              },
            },
            required: ['guidance', 'intensityCap', 'recommendedAlternative'],
          },
          indoorMitigation: {
            type: Type.OBJECT,
            properties: {
              purifierSetting: {
                type: Type.STRING,
                description: 'HEPA purifier fan speed / CADR recommendation.',
              },
              ventilationAdvice: {
                type: Type.STRING,
                description: 'When to keep windows sealed vs cross-ventilate.',
              },
              tips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise indoor air protection actions.',
              },
            },
            required: ['purifierSetting', 'ventilationAdvice', 'tips'],
          },
          symptomWatchlist: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              '3 to 4 early warning symptoms tailored to the user sensitivity and dominant pollutant.',
          },
        },
        required: [
          'summary',
          'riskLevel',
          'safeExposureWindow',
          'activityModification',
          'indoorMitigation',
          'symptomWatchlist',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty advisory response.');
  }

  const parsed = JSON.parse(rawText) as Omit<HealthAdvisory, 'generatedAt' | 'model'>;
  const validLevels = new Set(['Low', 'Moderate', 'Elevated', 'High', 'Critical']);
  const riskLevel = validLevels.has(parsed.riskLevel)
    ? parsed.riskLevel
    : aqi.aqi > 300
      ? 'Critical'
      : aqi.aqi > 200
        ? 'High'
        : aqi.aqi > 100
          ? 'Elevated'
          : 'Moderate';

  return {
    ...parsed,
    riskLevel,
    generatedAt: new Date().toISOString(),
    model: 'gemini-3.5-flash-lite',
  };
}

export async function generateDoseVerdict(params: {
  cityName: string;
  aqi: number;
  severity: string;
  durationMinutes: number;
  dose: LungDoseResult;
  profile: UserHealthProfile;
}): Promise<string> {
  const ai = getGeminiClient();
  const { cityName, aqi, severity, durationMinutes, dose, profile } = params;

  const prompt = `City: ${cityName} (AQI ${aqi}, ${severity}, PM2.5 ${dose.pm25UgM3} µg/m³)
User Profile: ${profile.ageGroup}, ${profile.sensitivity}
Planned Exposure: ${durationMinutes} minutes of ${dose.intensityLabel} (${dose.ventilationLpm} L/min)
Protection: ${dose.protectionLabel} (${dose.reductionPct}% PM2.5 reduction)
Calculated Dose: ${dose.inhaledWithMaskUg} µg inhaled PM2.5 (${dose.cigarettesWithMask} equivalent cigarettes) vs ${dose.inhaledWithoutMaskUg} µg (${dose.cigarettesWithoutMask} cigarettes) without a mask.

Write exactly ONE concise, actionable sentence telling the user whether they should reschedule, proceed as planned, or switch to an N95/FFP2 respirator.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      systemInstruction:
        'You are VayuGuard AI. Reply with strictly one single sentence (max 28 words), clinical and direct, stating whether to reschedule or wear an N95/FFP2 based on the calculated lung dose.',
    },
  });

  const text = (response.text ?? '').trim().replace(/\s+/g, ' ');
  if (!text) {
    throw new Error('Gemini returned an empty dose verdict.');
  }
  return text;
}

export async function sendAdvisoryChat(params: {
  messages: ChatMessage[];
  aqi: AqiDashboardData;
  profile: UserHealthProfile;
}): Promise<string> {
  const { messages, aqi, profile } = params;
  const ai = getGeminiClient();
  const context = buildContextSummary(aqi, profile);

  const recentMessages = messages.slice(-10);
  const latestUserMessage = recentMessages[recentMessages.length - 1];
  if (!latestUserMessage || latestUserMessage.role !== 'user') {
    throw new Error('A user message is required.');
  }

  const history = recentMessages.slice(0, -1).map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const chat = ai.chats.create({
    model: 'gemini-3.5-flash-lite',
    history,
    config: {
      systemInstruction: `You are "Ask VayuGuard", a concise, science-grounded environmental health assistant.
Answer the user's question using the live dashboard telemetry and their personal health profile below.
Cite specific numbers (AQI, PM2.5, O₃, NO₂, WHO multiples, or ward differences) whenever relevant.
Keep replies focused, well-structured, and under 160 words unless asked for deeper detail. Always advise seeking medical care for acute chest pain or severe shortness of breath.

CURRENT CONTEXT:
${context}`,
    },
  });

  const response = await chat.sendMessage({
    message: latestUserMessage.text,
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty chat response.');
  }
  return text;
}
