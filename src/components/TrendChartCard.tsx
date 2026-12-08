import React, { useState } from 'react';
import { getAqiSeverity, getSeverityStyle } from '../lib/aqiUtils.ts';
import type { HourlyPoint } from '../types.ts';

interface TrendChartCardProps {
  hourlyTrend: HourlyPoint[];
  cityName: string;
}

export const TrendChartCard: React.FC<TrendChartCardProps> = ({
  hourlyTrend,
  cityName,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!hourlyTrend.length) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0E141F] p-6 flex items-center justify-center text-sm text-slate-400">
        No 24-hour trend telemetry available for this location.
      </div>
    );
  }

  const width = 680;
  const height = 240;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const aqiValues = hourlyTrend.map((p) => p.aqi);
  const rawMax = Math.max(...aqiValues, 100);
  const yMax = Math.min(500, Math.max(150, Math.ceil(rawMax / 50) * 50 + 50));
  const minVal = Math.min(...aqiValues);
  const maxVal = Math.max(...aqiValues);
  const bestPoint = hourlyTrend.reduce((best, curr) =>
    curr.aqi < best.aqi ? curr : best
  );

  const xForIndex = (idx: number) => {
    if (hourlyTrend.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (hourlyTrend.length - 1)) * plotW;
  };

  const yForAqi = (aqi: number) => {
    const ratio = Math.min(1, Math.max(0, aqi / yMax));
    return padTop + plotH - ratio * plotH;
  };

  const linePoints = hourlyTrend.map((pt, i) => ({
    x: xForIndex(i),
    y: yForAqi(pt.aqi),
    pt,
    idx: i,
  }));

  const linePath = linePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${linePoints[linePoints.length - 1].x.toFixed(
    1
  )} ${(padTop + plotH).toFixed(1)} L ${linePoints[0].x.toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} Z`;

  const referenceLevels = [50, 150, 250, 350].filter((v) => v <= yMax);
  const activeIdx =
    hoveredIdx !== null ? hoveredIdx : linePoints.length - 1;
  const activeNode = linePoints[activeIdx];
  const activeSeverity = getAqiSeverity(activeNode.pt.aqi);
  const activeStyle = getSeverityStyle(activeSeverity);

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#0E141F] p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">
            24-Hour Diurnal Trajectory
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold text-slate-100">
            Hourly AQI &amp; Particulate Trend — {cityName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono">
          <span>
            Low <strong className="text-slate-100">{minVal}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Peak <strong className="text-slate-100">{maxVal}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Cleanest{' '}
            <strong className="text-cyan-300">{bestPoint.hourLabel}</strong>
          </span>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label="24-hour AQI trend chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="vgAqiArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid & Threshold Lines */}
          {referenceLevels.map((lvl) => {
            const y = yForAqi(lvl);
            return (
              <g key={lvl}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1E293B"
                  strokeDasharray={lvl === 50 || lvl === 250 ? '4 4' : undefined}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {lvl}
                </text>
              </g>
            );
          })}

          {/* Baseline */}
          <line
            x1={padLeft}
            y1={padTop + plotH}
            x2={width - padRight}
            y2={padTop + plotH}
            stroke="#334155"
            strokeWidth="1"
          />

          {/* Area & Line */}
          <path d={areaPath} fill="url(#vgAqiArea)" />
          <path
            d={linePath}
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Vertical Crosshair for Active/Hovered Point */}
          <line
            x1={activeNode.x}
            y1={padTop}
            x2={activeNode.x}
            y2={padTop + plotH}
            stroke="#475569"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Active Point Marker */}
          <circle
            cx={activeNode.x}
            cy={activeNode.y}
            r="5"
            fill="#070B11"
            stroke={activeStyle.strokeHex}
            strokeWidth="2.5"
          />

          {/* X-axis Labels every 4 hours */}
          {linePoints.map((node, idx) => {
            if (idx % 4 !== 0 && idx !== linePoints.length - 1) return null;
            return (
              <text
                key={node.pt.timestamp + idx}
                x={node.x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {node.pt.hourLabel}
              </text>
            );
          })}

          {/* Invisible hit columns for smooth pointer snapping */}
          {linePoints.map((node, idx) => {
            const colWidth = plotW / linePoints.length;
            return (
              <rect
                key={`hit-${idx}`}
                x={node.x - colWidth / 2}
                y={padTop}
                width={colWidth}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(idx)}
              />
            );
          })}
        </svg>
      </div>

      {/* Synchronized Inspection HUD */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 pt-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-mono font-semibold text-slate-100">
            {activeNode.pt.hourLabel}
          </span>
          <span className={`font-semibold ${activeStyle.textClass}`}>
            {activeStyle.glyph} AQI {activeNode.pt.aqi} ({activeSeverity})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-slate-400">
          <span>
            PM2.5 <strong className="text-slate-200">{activeNode.pt.pm25}</strong> µg/m³
          </span>
          <span aria-hidden="true">·</span>
          <span>
            PM10 <strong className="text-slate-200">{activeNode.pt.pm10}</strong> µg/m³
          </span>
          <span aria-hidden="true">·</span>
          <span>
            O₃ <strong className="text-slate-200">{activeNode.pt.o3}</strong> ppb
          </span>
        </div>
      </div>
    </div>
  );
};
