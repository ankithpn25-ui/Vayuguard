import React from 'react';
import { AlertTriangle, ShieldCheck, Wind } from 'lucide-react';
import type {
  AgeGroup,
  HealthAdvisory,
  HealthSensitivity,
  PlannedActivity,
  UserHealthProfile,
} from '../types.ts';

interface AdvisoryPanelProps {
  profile: UserHealthProfile;
  advisory: HealthAdvisory | null;
  loading: boolean;
  error: string | null;
  onChangeProfile: (next: UserHealthProfile) => void;
  onGenerate: () => void;
}

const AGE_GROUPS: AgeGroup[] = ['Child', 'Adult', 'Senior'];
const SENSITIVITIES: HealthSensitivity[] = [
  'General Public',
  'Asthma/Respiratory',
  'Heart Condition',
  'Pregnant',
  'Outdoor Athlete',
];
const ACTIVITIES: PlannedActivity[] = [
  'Morning Jog/Run',
  'Commute',
  'Outdoor Work',
  'Indoor Stay',
];

function getRiskColor(level: HealthAdvisory['riskLevel']): string {
  switch (level) {
    case 'Low':
      return 'text-emerald-400';
    case 'Moderate':
      return 'text-amber-400';
    case 'Elevated':
      return 'text-orange-400';
    case 'High':
      return 'text-rose-400';
    case 'Critical':
      return 'text-red-400';
  }
}

export const AdvisoryPanel: React.FC<AdvisoryPanelProps> = ({
  profile,
  advisory,
  loading,
  error,
  onChangeProfile,
  onGenerate,
}) => {
  return (
    <div
      id="advisory"
      className="h-full rounded-xl border border-slate-800 bg-[#0E141F] p-6 space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Personalized Health &amp; Activity Advisory
          </h2>
          <p className="text-xs text-slate-400">
            Tailored exposure limits, mask grade, and indoor mitigation generated with Gemini 3.5 Flash-Lite.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? 'Analyzing Telemetry...' : 'Generate Personalized Advisory'}
        </button>
      </div>

      {/* Profile Selectors */}
      <div className="grid grid-cols-1 gap-4 border-y border-slate-800/80 py-4 md:grid-cols-3">
        <div>
          <span className="block text-[11px] font-medium text-slate-400 mb-2">
            Age Group
          </span>
          <div className="flex flex-wrap gap-1.5">
            {AGE_GROUPS.map((age) => (
              <button
                key={age}
                type="button"
                onClick={() => onChangeProfile({ ...profile, ageGroup: age })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  profile.ageGroup === age
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                    : 'bg-[#070B11] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {age}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="sensitivity-select"
            className="block text-[11px] font-medium text-slate-400 mb-2"
          >
            Health Sensitivity
          </label>
          <select
            id="sensitivity-select"
            value={profile.sensitivity}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                sensitivity: e.target.value as HealthSensitivity,
              })
            }
            className="w-full rounded-lg border border-slate-800 bg-[#070B11] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          >
            {SENSITIVITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="activity-select"
            className="block text-[11px] font-medium text-slate-400 mb-2"
          >
            Planned Activity
          </label>
          <select
            id="activity-select"
            value={profile.activity}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                activity: e.target.value as PlannedActivity,
              })
            }
            className="w-full rounded-lg border border-slate-800 bg-[#070B11] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          >
            {ACTIVITIES.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-4 text-xs text-rose-200 flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Unable to generate advisory</p>
            <p className="mt-1 text-rose-300/90">{error}</p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !advisory && (
        <div className="space-y-4 animate-pulse" aria-busy="true">
          <div className="h-14 rounded-lg bg-slate-800/60" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="h-40 rounded-lg bg-slate-800/50" />
            <div className="h-40 rounded-lg bg-slate-800/50" />
            <div className="h-40 rounded-lg bg-slate-800/50" />
          </div>
        </div>
      )}

      {/* Empty Initial State */}
      {!loading && !error && !advisory && (
        <div className="py-8 text-center text-xs text-slate-400">
          Select your profile parameters above and click{' '}
          <span className="text-slate-200 font-medium">
            Generate Personalized Advisory
          </span>{' '}
          to compute tailored exposure and activity guidance.
        </div>
      )}

      {/* Structured Advisory Content */}
      {advisory && (
        <div className={`space-y-6 ${loading ? 'opacity-60 transition-opacity' : ''}`}>
          {/* Clinical Summary */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={`font-semibold ${getRiskColor(advisory.riskLevel)}`}>
                Risk Assessment: {advisory.riskLevel}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {advisory.model} · Generated{' '}
                {new Date(advisory.generatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">
              {advisory.summary}
            </p>
          </div>

          {/* 3-Column Guidance Grid using hairline dividers */}
          <div className="grid grid-cols-1 gap-6 border-t border-slate-800 pt-5 lg:grid-cols-3">
            {/* Column 1: Safe Exposure & Mask */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Safe Exposure &amp; Mask</span>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-400">Optimal Window</dt>
                  <dd className="mt-0.5 font-medium text-slate-100">
                    {advisory.safeExposureWindow.windowText}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Continuous Outdoor Cap</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-100">
                    {advisory.safeExposureWindow.maxOutdoorMinutes} minutes max
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Mask Requirement</dt>
                  <dd className="mt-0.5 font-semibold text-slate-100">
                    {advisory.safeExposureWindow.maskRecommendation}
                  </dd>
                  <dd className="mt-1 text-slate-400 leading-relaxed">
                    {advisory.safeExposureWindow.maskReason}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Column 2: Activity Modification */}
            <div className="space-y-3 lg:border-l lg:border-slate-800 lg:pl-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Wind className="h-4 w-4 shrink-0" />
                <span>Activity Modification</span>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-400">Protocol for {profile.activity}</dt>
                  <dd className="mt-0.5 text-slate-100 leading-relaxed">
                    {advisory.activityModification.guidance}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Intensity Cap</dt>
                  <dd className="mt-0.5 font-medium text-slate-100">
                    {advisory.activityModification.intensityCap}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Safer Alternative</dt>
                  <dd className="mt-0.5 text-slate-300">
                    {advisory.activityModification.recommendedAlternative}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Column 3: Indoor Mitigation & Symptom Watchlist */}
            <div className="space-y-3 lg:border-l lg:border-slate-800 lg:pl-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Indoor Air &amp; Symptom Watchlist</span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <span className="text-slate-400">Filtration &amp; Ventilation</span>
                  <p className="mt-0.5 font-medium text-slate-100">
                    {advisory.indoorMitigation.purifierSetting}
                  </p>
                  <p className="mt-1 text-slate-400">
                    {advisory.indoorMitigation.ventilationAdvice}
                  </p>
                </div>

                <ul className="space-y-1 text-slate-300 list-disc pl-4">
                  {advisory.indoorMitigation.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>

                <div className="border-t border-slate-800/80 pt-2.5">
                  <span className="text-slate-400">Symptom Watchlist</span>
                  <ul className="mt-1 space-y-1 text-rose-300 list-disc pl-4">
                    {advisory.symptomWatchlist.map((sym, i) => (
                      <li key={i}>{sym}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
