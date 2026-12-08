import React, { useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { CITY_PRESETS } from '../lib/aqiUtils.ts';
import type { AqiDashboardData, DataMode } from '../types.ts';

interface LocationToolbarProps {
  activePresetId: string | null;
  dataMode: DataMode;
  aqiData: AqiDashboardData | null;
  loading: boolean;
  onSelectPreset: (presetId: string) => void;
  onSearchQuery: (query: string) => void;
  onToggleMode: (mode: DataMode) => void;
  onRefresh: () => void;
}

export const LocationToolbar: React.FC<LocationToolbarProps> = ({
  activePresetId,
  dataMode,
  aqiData,
  loading,
  onSelectPreset,
  onSearchQuery,
  onToggleMode,
  onRefresh,
}) => {
  const [searchInput, setSearchInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    onSearchQuery(trimmed);
  };

  const formattedObserved = aqiData?.observedAt
    ? new Date(aqiData.observedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  return (
    <section
      id="overview"
      className="border-b border-slate-800/80 bg-[#0A0F18]"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        {/* Title & unboxed metadata row */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-100 text-balance">
              VayuGuard AI — Hyperlocal Air Quality &amp; Health Advisory
            </h1>
            {aqiData ? (
              <p className="text-xs sm:text-sm text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-slate-200 font-medium">{aqiData.displayName}</span>
                <span aria-hidden="true">·</span>
                <span>{aqiData.region}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs text-slate-400">
                  {aqiData.latitude.toFixed(3)}°N, {aqiData.longitude.toFixed(3)}°E
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs text-slate-400">
                  Observed {formattedObserved}
                </span>
              </p>
            ) : (
              <p className="text-sm text-slate-400">
                Real-time pollutant telemetry, hyperlocal ward breakdown, and clinical health guidance.
              </p>
            )}
          </div>

          {/* Demo / Live segmented toggle + Refresh */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Data source mode"
              className="inline-flex items-center rounded-lg border border-slate-800 bg-[#070B11] p-1"
            >
              <button
                type="button"
                onClick={() => onToggleMode('demo')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dataMode === 'demo'
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Demo Data
              </button>
              <button
                type="button"
                onClick={() => onToggleMode('live')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dataMode === 'live'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Live Data
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh air quality readings"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-800 bg-[#0E141F] text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* City presets + custom search */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Quick-select city presets"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CITY_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                      : 'bg-[#0E141F] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 w-full lg:w-auto lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search city or pincode (e.g. Pune, 721302)"
                aria-label="Search custom city or pincode"
                className="w-full rounded-lg border border-slate-800 bg-[#070B11] pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !searchInput.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
