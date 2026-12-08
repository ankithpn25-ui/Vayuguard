import React from 'react';
import { getAqiSeverity, getSeverityStyle } from '../lib/aqiUtils.ts';
import type { PollutantMetric } from '../types.ts';

interface PollutantGridProps {
  pollutants: PollutantMetric[];
  dominantPollutant: string;
}

export const PollutantGrid: React.FC<PollutantGridProps> = ({
  pollutants,
  dominantPollutant,
}) => {
  return (
    <section id="pollutants" className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Pollutant Telemetry &amp; WHO Guideline Comparison
          </h2>
          <p className="text-xs text-slate-400">
            Six regulated ambient pollutants benchmarked against World Health Organization 2021 air quality limits.
          </p>
        </div>
        <p className="font-mono text-xs text-slate-400">
          Primary Driver: <span className="text-cyan-300">{dominantPollutant}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pollutants.map((item) => {
          const ratio = item.value / item.whoLimit;
          const barWidth = Math.min(100, Math.max(4, Math.round((ratio / 4) * 100)));
          const severity = getAqiSeverity(item.subIndex);
          const style = getSeverityStyle(severity);
          const isDominant = item.label === dominantPollutant;

          return (
            <div
              key={item.key}
              className={`rounded-xl border bg-[#0E141F] p-5 transition-colors ${
                isDominant ? 'border-cyan-500/40' : 'border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-semibold text-slate-100">
                      {item.label}
                    </span>
                    {isDominant && (
                      <span className="text-[11px] font-medium text-cyan-300">
                        · Dominant
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{item.fullName}</p>
                </div>

                <span className={`font-mono text-xs font-medium ${style.textClass}`}>
                  Sub-AQI {item.subIndex}
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-bold text-slate-100">
                  {item.value}
                </span>
                <span className="font-mono text-xs text-slate-400">{item.unit}</span>
              </div>

              {/* WHO Comparison Meter */}
              <div className="mt-4 space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${style.barClass}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400">{item.whoGuidelineLabel}</span>
                  <span className={ratio > 1 ? style.textClass : 'text-emerald-400'}>
                    {ratio > 1
                      ? `${ratio.toFixed(1)}× WHO limit`
                      : `${Math.round(ratio * 100)}% of limit`}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
