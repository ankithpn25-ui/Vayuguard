import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  DOSE_INTENSITIES,
  DOSE_PROTECTIONS,
} from '../lib/aqiUtils.ts';
import type {
  DoseIntensity,
  DoseProtection,
  LungDoseInputs,
  LungDoseResult,
} from '../types.ts';

interface LungDoseCalculatorProps {
  cityName: string;
  inputs: LungDoseInputs;
  dose: LungDoseResult;
  verdict: string | null;
  verdictLoading: boolean;
  verdictError: string | null;
  isModal?: boolean;
  onChangeInputs: (next: LungDoseInputs) => void;
  onRefreshVerdict: () => void;
  onCloseModal?: () => void;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

const INTENSITY_KEYS: DoseIntensity[] = ['resting', 'walking', 'jogging'];
const PROTECTION_KEYS: DoseProtection[] = ['none', 'surgical', 'n95'];

export const LungDoseCalculator: React.FC<LungDoseCalculatorProps> = ({
  cityName,
  inputs,
  dose,
  verdict,
  verdictLoading,
  verdictError,
  isModal = false,
  onChangeInputs,
  onRefreshVerdict,
  onCloseModal,
}) => {
  return (
    <div
      id={isModal ? undefined : 'lung-dose-calculator'}
      className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#0E141F] p-6"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Exposure &amp; Lung Dose Calculator
            </h2>
            <p className="text-xs text-slate-400">
              {cityName} · <span className="font-mono text-slate-200">{dose.pm25UgM3} µg/m³</span> PM2.5
            </p>
          </div>
          {isModal && onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close calculator"
              className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Input 1: Planned Outdoor Duration */}
        <div className="space-y-2 border-t border-slate-800/80 pt-4">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor={isModal ? 'modal-dose-duration' : 'panel-dose-duration'}
              className="font-medium text-slate-300"
            >
              Planned Outdoor Duration
            </label>
            <span className="font-mono font-semibold text-cyan-300">
              {formatDuration(inputs.durationMinutes)}
            </span>
          </div>
          <input
            id={isModal ? 'modal-dose-duration' : 'panel-dose-duration'}
            type="range"
            min={15}
            max={480}
            step={15}
            value={inputs.durationMinutes}
            onChange={(e) =>
              onChangeInputs({
                ...inputs,
                durationMinutes: Number(e.target.value),
              })
            }
            className="w-full accent-cyan-400 cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-500">
            <span>15 min</span>
            <span>2 hr</span>
            <span>4 hr</span>
            <span>6 hr</span>
            <span>8 hr</span>
          </div>
        </div>

        {/* Input 2: Activity Intensity */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-300">
            Activity Intensity &amp; Minute Ventilation
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {INTENSITY_KEYS.map((key) => {
              const meta = DOSE_INTENSITIES[key];
              const active = inputs.intensity === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeInputs({ ...inputs, intensity: key })}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#070B11] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-medium truncate">
                    {meta.label.split(' / ')[0]}
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {meta.ventilationLpm} L/min
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Input 3: Protection Level */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-300">
            Respiratory Protection
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {PROTECTION_KEYS.map((key) => {
              const meta = DOSE_PROTECTIONS[key];
              const active = inputs.protection === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeInputs({ ...inputs, protection: key })}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#070B11] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-medium truncate">{meta.label}</div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {meta.reductionPct === 0
                      ? '0% filter'
                      : `~${meta.reductionPct}% filter`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Outputs */}
      <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] text-slate-400">Equivalent Cigarettes</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {dose.cigarettesWithMask.toFixed(2)}
              <span className="ml-1 text-xs font-normal text-slate-400">cig</span>
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              {inputs.protection === 'none'
                ? 'Unprotected exposure'
                : `${dose.cigarettesWithoutMask.toFixed(2)} cig without mask`}
            </p>
          </div>

          <div className="border-l border-slate-800 pl-4">
            <p className="text-[11px] text-slate-400">Inhaled PM2.5 Mass</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {dose.inhaledWithMaskUg}
              <span className="ml-1 text-xs font-normal text-slate-400">µg</span>
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              {inputs.protection === 'none'
                ? `${dose.airVolumeM3} m³ air breathed`
                : `${dose.inhaledWithoutMaskUg} µg without mask`}
            </p>
          </div>
        </div>

        {/* 1-Sentence Gemini Micro-Verdict */}
        <div className="border-t border-slate-800/80 pt-3">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="font-medium text-cyan-300">Gemini Dose Verdict</span>
            <button
              type="button"
              onClick={onRefreshVerdict}
              disabled={verdictLoading}
              aria-label="Refresh Gemini verdict"
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${verdictLoading ? 'animate-spin' : ''}`} />
              <span>Update</span>
            </button>
          </div>
          {verdictError ? (
            <p className="mt-1 text-xs text-rose-400">{verdictError}</p>
          ) : (
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {verdictLoading && !verdict
                ? 'Calculating Gemini exposure verdict...'
                : verdict ?? 'Adjust duration or intensity to evaluate dose impact.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
