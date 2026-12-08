import React from 'react';
import { getSeverityStyle } from '../lib/aqiUtils.ts';
import type { AqiDashboardData } from '../types.ts';

interface AqiGaugeCardProps {
  aqiData: AqiDashboardData;
}

export const AqiGaugeCard: React.FC<AqiGaugeCardProps> = ({ aqiData }) => {
  const style = getSeverityStyle(aqiData.severity);
  const clampedAqi = Math.min(500, Math.max(0, aqiData.aqi));
  const dominantMetric = aqiData.pollutants.find(
    (p) => p.label === aqiData.dominantPollutant
  );

  // SVG 220-degree radial arc gauge
  const cx = 130;
  const cy = 118;
  const radius = 88;
  const startAngle = -200;
  const endAngle = 20;
  const totalSweep = endAngle - startAngle; // 220 deg

  const polarToCartesian = (angleDeg: number, r: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, finishDeg: number, r: number) => {
    const start = polarToCartesian(startDeg, r);
    const end = polarToCartesian(finishDeg, r);
    const largeArc = finishDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(
      2
    )} ${end.y.toFixed(2)}`;
  };

  const progressRatio = clampedAqi / 500;
  const activeEndAngle = startAngle + totalSweep * progressRatio;
  const indicatorPt = polarToCartesian(activeEndAngle, radius);

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#0E141F] p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-400">
            Composite Air Quality Index
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold text-slate-100">
            {aqiData.displayName}
          </h2>
        </div>

        <div className="text-right">
          <span
            className={`inline-flex items-center gap-1.5 text-sm font-semibold ${style.textClass}`}
          >
            <span aria-hidden="true">{style.glyph}</span>
            <span>{aqiData.severity}</span>
          </span>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
            {aqiData.dataMode === 'live' ? 'Live Telemetry' : 'Demo Profile'}
          </p>
        </div>
      </div>

      {/* Radial Gauge */}
      <div className="my-4 flex flex-col items-center">
        <svg
          viewBox="0 0 260 170"
          className="w-full max-w-[280px] overflow-visible"
          role="img"
          aria-label={`AQI ${aqiData.aqi}, ${aqiData.severity}`}
        >
          {/* Background track */}
          <path
            d={describeArc(startAngle, endAngle, radius)}
            fill="none"
            stroke="#1E293B"
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Reference tick marks at 50, 150, 250, 350, 500 */}
          {[0, 50, 150, 250, 350, 500].map((val) => {
            const ang = startAngle + (val / 500) * totalSweep;
            const inner = polarToCartesian(ang, radius - 13);
            const outer = polarToCartesian(ang, radius + 11);
            const labelPt = polarToCartesian(ang, radius + 23);
            return (
              <g key={val}>
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="#334155"
                  strokeWidth="1.25"
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-slate-500 font-mono text-[9px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Active arc */}
          {clampedAqi > 0 && (
            <path
              d={describeArc(startAngle, activeEndAngle, radius)}
              fill="none"
              stroke={style.strokeHex}
              strokeWidth="12"
              strokeLinecap="round"
            />
          )}

          {/* Needle tip marker */}
          <circle
            cx={indicatorPt.x}
            cy={indicatorPt.y}
            r="5.5"
            fill="#070B11"
            stroke={style.strokeHex}
            strokeWidth="3"
          />

          {/* Center Numeric Display */}
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            className="fill-slate-100 font-mono text-[42px] font-bold"
          >
            {aqiData.aqi}
          </text>
          <text
            x={cx}
            y={cy + 20}
            textAnchor="middle"
            className="fill-slate-400 text-[11px] font-medium"
          >
            NAQI Scale (0–500)
          </text>
        </svg>
      </div>

      {/* Bottom Summary Strip */}
      <div className="border-t border-slate-800/90 pt-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Dominant Pollutant</span>
          <span className="font-mono font-semibold text-slate-100">
            {aqiData.dominantPollutant}
            {dominantMetric
              ? ` · ${dominantMetric.value} ${dominantMetric.unit}`
              : ''}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          {style.description}
        </p>
        <p className="text-[11px] text-slate-500 truncate">
          Source: {aqiData.sourceAttribution}
        </p>
      </div>
    </div>
  );
};
