import type {
  AqiSeverity,
  CityPreset,
  DoseIntensity,
  DoseProtection,
  LungDoseInputs,
  LungDoseResult,
  PollutantKey,
  PollutantMetric,
} from '../types.ts';

export const CITY_PRESETS: CityPreset[] = [
  {
    id: 'delhi-anand-vihar',
    label: 'Delhi (Anand Vihar)',
    searchQuery: 'Delhi',
    region: 'East Delhi NCR, India',
    latitude: 28.6469,
    longitude: 77.316,
  },
  {
    id: 'kharagpur-iit',
    label: 'Kharagpur (IIT Campus)',
    searchQuery: 'Kharagpur',
    region: 'Paschim Medinipur, West Bengal',
    latitude: 22.3149,
    longitude: 87.3105,
  },
  {
    id: 'mumbai-bandra',
    label: 'Mumbai (Bandra)',
    searchQuery: 'Mumbai',
    region: 'Mumbai Suburban, Maharashtra',
    latitude: 19.0596,
    longitude: 72.8295,
  },
  {
    id: 'bengaluru-whitefield',
    label: 'Bengaluru (Whitefield)',
    searchQuery: 'Bengaluru',
    region: 'Bengaluru Urban, Karnataka',
    latitude: 12.9698,
    longitude: 77.7499,
  },
];

export function getAqiSeverity(aqi: number): AqiSeverity {
  if (aqi <= 50) return 'Good';
  if (aqi <= 150) return 'Moderate';
  if (aqi <= 250) return 'Poor';
  if (aqi <= 350) return 'Very Poor';
  return 'Severe';
}

export function getSeverityStyle(severity: AqiSeverity): {
  textClass: string;
  barClass: string;
  strokeHex: string;
  glyph: string;
  description: string;
} {
  switch (severity) {
    case 'Good':
      return {
        textClass: 'text-emerald-400',
        barClass: 'bg-emerald-500',
        strokeHex: '#10b981',
        glyph: '●',
        description: 'Minimal impact; clean air dispersion.',
      };
    case 'Moderate':
      return {
        textClass: 'text-amber-400',
        barClass: 'bg-amber-400',
        strokeHex: '#fbbf24',
        glyph: '◐',
        description: 'Acceptable for most; sensitive groups should monitor symptoms.',
      };
    case 'Poor':
      return {
        textClass: 'text-orange-400',
        barClass: 'bg-orange-500',
        strokeHex: '#f97316',
        glyph: '▲',
        description: 'Breathing discomfort likely on prolonged outdoor exertion.',
      };
    case 'Very Poor':
      return {
        textClass: 'text-rose-400',
        barClass: 'bg-rose-500',
        strokeHex: '#f43f5e',
        glyph: '▲',
        description: 'Respiratory illness risk on prolonged exposure; limit outdoor activity.',
      };
    case 'Severe':
      return {
        textClass: 'text-red-400',
        barClass: 'bg-red-500',
        strokeHex: '#ef4444',
        glyph: '✖',
        description: 'Health emergency conditions; affects healthy people seriously.',
      };
  }
}

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

const PM25_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
];

const PM10_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 430, cHigh: 600, iLow: 401, iHigh: 500 },
];

const NO2_PPB_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 21, iLow: 0, iHigh: 50 },
  { cLow: 21, cHigh: 42, iLow: 51, iHigh: 100 },
  { cLow: 42, cHigh: 96, iLow: 101, iHigh: 200 },
  { cLow: 96, cHigh: 149, iLow: 201, iHigh: 300 },
  { cLow: 149, cHigh: 212, iLow: 301, iHigh: 400 },
  { cLow: 212, cHigh: 400, iLow: 401, iHigh: 500 },
];

const SO2_PPB_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 15, iLow: 0, iHigh: 50 },
  { cLow: 15, cHigh: 30, iLow: 51, iHigh: 100 },
  { cLow: 30, cHigh: 145, iLow: 101, iHigh: 200 },
  { cLow: 145, cHigh: 305, iLow: 201, iHigh: 300 },
  { cLow: 305, cHigh: 610, iLow: 301, iHigh: 400 },
  { cLow: 610, cHigh: 1000, iLow: 401, iHigh: 500 },
];

const CO_PPM_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 0.9, iLow: 0, iHigh: 50 },
  { cLow: 0.9, cHigh: 1.7, iLow: 51, iHigh: 100 },
  { cLow: 1.7, cHigh: 8.7, iLow: 101, iHigh: 200 },
  { cLow: 8.7, cHigh: 14.8, iLow: 201, iHigh: 300 },
  { cLow: 14.8, cHigh: 29.7, iLow: 301, iHigh: 400 },
  { cLow: 29.7, cHigh: 50, iLow: 401, iHigh: 500 },
];

const O3_PPB_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 25, iLow: 0, iHigh: 50 },
  { cLow: 25, cHigh: 51, iLow: 51, iHigh: 100 },
  { cLow: 51, cHigh: 85, iLow: 101, iHigh: 200 },
  { cLow: 85, cHigh: 106, iLow: 201, iHigh: 300 },
  { cLow: 106, cHigh: 381, iLow: 301, iHigh: 400 },
  { cLow: 381, cHigh: 500, iLow: 401, iHigh: 500 },
];

function computeSubIndex(value: number, bps: Breakpoint[]): number {
  const v = Math.max(0, value);
  for (const bp of bps) {
    if (v <= bp.cHigh) {
      const ratio = (v - bp.cLow) / Math.max(0.0001, bp.cHigh - bp.cLow);
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }
  return 500;
}

export function buildPollutantMetrics(raw: {
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
}): {
  pollutants: PollutantMetric[];
  overallAqi: number;
  dominantPollutant: string;
} {
  const specs: Array<{
    key: PollutantKey;
    label: string;
    fullName: string;
    value: number;
    unit: string;
    whoLimit: number;
    whoGuidelineLabel: string;
    subIndex: number;
  }> = [
    {
      key: 'pm25',
      label: 'PM2.5',
      fullName: 'Fine Particulate Matter',
      value: Number(raw.pm25.toFixed(1)),
      unit: 'µg/m³',
      whoLimit: 15,
      whoGuidelineLabel: 'WHO 24h: 15 µg/m³',
      subIndex: computeSubIndex(raw.pm25, PM25_BP),
    },
    {
      key: 'pm10',
      label: 'PM10',
      fullName: 'Coarse Particulate Matter',
      value: Number(raw.pm10.toFixed(1)),
      unit: 'µg/m³',
      whoLimit: 45,
      whoGuidelineLabel: 'WHO 24h: 45 µg/m³',
      subIndex: computeSubIndex(raw.pm10, PM10_BP),
    },
    {
      key: 'no2',
      label: 'NO₂',
      fullName: 'Nitrogen Dioxide',
      value: Number(raw.no2.toFixed(1)),
      unit: 'ppb',
      whoLimit: 13.3,
      whoGuidelineLabel: 'WHO 24h: 13.3 ppb',
      subIndex: computeSubIndex(raw.no2, NO2_PPB_BP),
    },
    {
      key: 'so2',
      label: 'SO₂',
      fullName: 'Sulfur Dioxide',
      value: Number(raw.so2.toFixed(1)),
      unit: 'ppb',
      whoLimit: 15.3,
      whoGuidelineLabel: 'WHO 24h: 15.3 ppb',
      subIndex: computeSubIndex(raw.so2, SO2_PPB_BP),
    },
    {
      key: 'co',
      label: 'CO',
      fullName: 'Carbon Monoxide',
      value: Number(raw.co.toFixed(2)),
      unit: 'ppm',
      whoLimit: 3.5,
      whoGuidelineLabel: 'WHO 24h: 3.5 ppm',
      subIndex: computeSubIndex(raw.co, CO_PPM_BP),
    },
    {
      key: 'o3',
      label: 'O₃',
      fullName: 'Ground-Level Ozone',
      value: Number(raw.o3.toFixed(1)),
      unit: 'ppb',
      whoLimit: 51,
      whoGuidelineLabel: 'WHO 8h: 51 ppb',
      subIndex: computeSubIndex(raw.o3, O3_PPB_BP),
    },
  ];

  let maxSub = specs[0];
  for (const item of specs) {
    if (item.subIndex > maxSub.subIndex) {
      maxSub = item;
    }
  }

  return {
    pollutants: specs,
    overallAqi: Math.min(500, Math.max(0, maxSub.subIndex)),
    dominantPollutant: maxSub.label,
  };
}

export const DOSE_INTENSITIES: Record<
  DoseIntensity,
  { label: string; ventilationLpm: number }
> = {
  resting: { label: 'Resting / Sitting', ventilationLpm: 8 },
  walking: { label: 'Walking / Commuting', ventilationLpm: 25 },
  jogging: { label: 'Jogging / Cycling', ventilationLpm: 50 },
};

export const DOSE_PROTECTIONS: Record<
  DoseProtection,
  { label: string; reductionPct: number }
> = {
  none: { label: 'No Mask', reductionPct: 0 },
  surgical: { label: 'Surgical Mask', reductionPct: 30 },
  n95: { label: 'N95 / FFP2', reductionPct: 95 },
};

export function calculateLungDose(
  pm25UgM3: number,
  inputs: LungDoseInputs
): LungDoseResult {
  const safePm25 = Math.max(0, pm25UgM3);
  const durationMinutes = Math.min(480, Math.max(15, inputs.durationMinutes));
  const intensityMeta = DOSE_INTENSITIES[inputs.intensity];
  const protectionMeta = DOSE_PROTECTIONS[inputs.protection];

  const airVolumeM3 = (intensityMeta.ventilationLpm * durationMinutes) / 1000;
  const inhaledWithoutMaskUg = safePm25 * airVolumeM3;
  const transmissionFactor = 1 - protectionMeta.reductionPct / 100;
  const inhaledWithMaskUg = inhaledWithoutMaskUg * transmissionFactor;

  // Berkeley Earth baseline: 22 ug/m3 PM2.5 for 24h (1440 min) at resting 8 L/min = 1 cigarette (253.44 ug inhaled)
  const oneCigaretteMassUg = 22 * ((8 * 1440) / 1000);
  const cigarettesWithoutMask = inhaledWithoutMaskUg / oneCigaretteMassUg;
  const cigarettesWithMask = inhaledWithMaskUg / oneCigaretteMassUg;

  return {
    pm25UgM3: Number(safePm25.toFixed(1)),
    ventilationLpm: intensityMeta.ventilationLpm,
    intensityLabel: intensityMeta.label,
    protectionLabel: protectionMeta.label,
    reductionPct: protectionMeta.reductionPct,
    airVolumeM3: Number(airVolumeM3.toFixed(2)),
    inhaledWithoutMaskUg: Number(inhaledWithoutMaskUg.toFixed(1)),
    inhaledWithMaskUg: Number(inhaledWithMaskUg.toFixed(1)),
    cigarettesWithoutMask: Number(cigarettesWithoutMask.toFixed(2)),
    cigarettesWithMask: Number(cigarettesWithMask.toFixed(2)),
  };
}

