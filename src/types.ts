export type AqiSeverity = 'Good' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe';

export type PollutantKey = 'pm25' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3';

export type DataMode = 'demo' | 'live';

export interface PollutantMetric {
  key: PollutantKey;
  label: string;
  fullName: string;
  value: number;
  unit: string;
  whoLimit: number;
  whoGuidelineLabel: string;
  subIndex: number;
}

export interface HourlyPoint {
  timestamp: string;
  hourLabel: string;
  aqi: number;
  pm25: number;
  pm10: number;
  o3: number;
}

export interface WardBreakdown {
  id: string;
  wardName: string;
  sectorType: string;
  coordinates: string;
  aqi: number;
  severity: AqiSeverity;
  pm25: number;
  dominantPollutant: string;
  deltaFromCity: number;
}

export interface AqiDashboardData {
  locationId: string;
  displayName: string;
  region: string;
  latitude: number;
  longitude: number;
  dataMode: DataMode;
  sourceAttribution: string;
  observedAt: string;
  aqi: number;
  severity: AqiSeverity;
  dominantPollutant: string;
  pollutants: PollutantMetric[];
  hourlyTrend: HourlyPoint[];
  wards: WardBreakdown[];
}

export type AgeGroup = 'Child' | 'Adult' | 'Senior';

export type HealthSensitivity =
  | 'General Public'
  | 'Asthma/Respiratory'
  | 'Heart Condition'
  | 'Pregnant'
  | 'Outdoor Athlete';

export type PlannedActivity =
  | 'Morning Jog/Run'
  | 'Commute'
  | 'Outdoor Work'
  | 'Indoor Stay';

export interface UserHealthProfile {
  ageGroup: AgeGroup;
  sensitivity: HealthSensitivity;
  activity: PlannedActivity;
}

export type DoseIntensity = 'resting' | 'walking' | 'jogging';

export type DoseProtection = 'none' | 'surgical' | 'n95';

export interface LungDoseInputs {
  durationMinutes: number;
  intensity: DoseIntensity;
  protection: DoseProtection;
}

export interface LungDoseResult {
  pm25UgM3: number;
  ventilationLpm: number;
  intensityLabel: string;
  protectionLabel: string;
  reductionPct: number;
  airVolumeM3: number;
  inhaledWithoutMaskUg: number;
  inhaledWithMaskUg: number;
  cigarettesWithoutMask: number;
  cigarettesWithMask: number;
}

export interface HealthAdvisory {
  summary: string;
  riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Critical';
  safeExposureWindow: {
    windowText: string;
    maxOutdoorMinutes: number;
    maskRecommendation: string;
    maskReason: string;
  };
  activityModification: {
    guidance: string;
    intensityCap: string;
    recommendedAlternative: string;
  };
  indoorMitigation: {
    purifierSetting: string;
    ventilationAdvice: string;
    tips: string[];
  };
  symptomWatchlist: string[];
  generatedAt: string;
  model: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface CityPreset {
  id: string;
  label: string;
  searchQuery: string;
  region: string;
  latitude: number;
  longitude: number;
}
