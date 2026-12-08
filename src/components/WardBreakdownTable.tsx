import React from 'react';
import { getSeverityStyle } from '../lib/aqiUtils.ts';
import type { WardBreakdown } from '../types.ts';

interface WardBreakdownTableProps {
  wards: WardBreakdown[];
  cityAqi: number;
}

export const WardBreakdownTable: React.FC<WardBreakdownTableProps> = ({
  wards,
  cityAqi,
}) => {
  return (
    <div className="h-full rounded-xl border border-slate-800 bg-[#0E141F] p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Hyperlocal 3-Point Ward Breakdown
          </h2>
          <p className="text-xs text-slate-400">
            Micro-zone air quality variance across nearby transit, industrial, and residential sectors.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400">
          City Baseline: {cityAqi} AQI
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
              <th className="py-2.5 pr-4">Ward / Monitoring Zone</th>
              <th className="py-2.5 px-3">Sector</th>
              <th className="py-2.5 px-3 text-right">AQI</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">PM2.5</th>
              <th className="py-2.5 pl-3 text-right">vs City Avg</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-xs">
            {wards.map((ward) => {
              const style = getSeverityStyle(ward.severity);
              const deltaSign = ward.deltaFromCity > 0 ? '+' : '';
              return (
                <tr
                  key={ward.id}
                  className="hover:bg-slate-800/35 transition-colors"
                >
                  <td className="py-3 pr-4">
                    <div className="font-medium text-slate-100">{ward.wardName}</div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {ward.coordinates}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                    {ward.sectorType}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-slate-100">
                    {ward.aqi}
                  </td>
                  <td className={`py-3 px-3 font-medium whitespace-nowrap ${style.textClass}`}>
                    {style.glyph} {ward.severity}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-200 whitespace-nowrap">
                    {ward.pm25} µg/m³
                  </td>
                  <td
                    className={`py-3 pl-3 text-right font-mono whitespace-nowrap ${
                      ward.deltaFromCity > 0
                        ? 'text-rose-400'
                        : ward.deltaFromCity < 0
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {deltaSign}
                    {ward.deltaFromCity}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
