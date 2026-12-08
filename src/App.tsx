import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { AqiGaugeCard } from './components/AqiGaugeCard.tsx';
import { AdvisoryPanel } from './components/AdvisoryPanel.tsx';
import { AskVayuGuardChat } from './components/AskVayuGuardChat.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { LocationToolbar } from './components/LocationToolbar.tsx';
import { LungDoseCalculator } from './components/LungDoseCalculator.tsx';
import { PollutantGrid } from './components/PollutantGrid.tsx';
import { TrendChartCard } from './components/TrendChartCard.tsx';
import { WardBreakdownTable } from './components/WardBreakdownTable.tsx';
import { calculateLungDose, CITY_PRESETS } from './lib/aqiUtils.ts';
import type {
  AqiDashboardData,
  DataMode,
  HealthAdvisory,
  LungDoseInputs,
  LungDoseResult,
  UserHealthProfile,
} from './types.ts';

export default function App() {
  const [activePresetId, setActivePresetId] = useState<string | null>(
    CITY_PRESETS[0].id
  );
  const [customQuery, setCustomQuery] = useState<string>('');
  const [dataMode, setDataMode] = useState<DataMode>('demo');

  const [aqiData, setAqiData] = useState<AqiDashboardData | null>(null);
  const [aqiLoading, setAqiLoading] = useState<boolean>(true);
  const [aqiError, setAqiError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserHealthProfile>({
    ageGroup: 'Adult',
    sensitivity: 'General Public',
    activity: 'Morning Jog/Run',
  });

  const [doseInputs, setDoseInputs] = useState<LungDoseInputs>({
    durationMinutes: 60,
    intensity: 'walking',
    protection: 'none',
  });
  const [doseModalOpen, setDoseModalOpen] = useState<boolean>(false);
  const [doseVerdict, setDoseVerdict] = useState<string | null>(null);
  const [doseVerdictLoading, setDoseVerdictLoading] = useState<boolean>(false);
  const [doseVerdictError, setDoseVerdictError] = useState<string | null>(null);

  const [advisory, setAdvisory] = useState<HealthAdvisory | null>(null);
  const [advisoryLoading, setAdvisoryLoading] = useState<boolean>(false);
  const [advisoryError, setAdvisoryError] = useState<string | null>(null);

  const advisoryAbortRef = useRef<AbortController | null>(null);
  const verdictAbortRef = useRef<AbortController | null>(null);

  const currentPm25 = useMemo(() => {
    if (!aqiData) return 0;
    return aqiData.pollutants.find((p) => p.key === 'pm25')?.value ?? 0;
  }, [aqiData]);

  const doseResult = useMemo(
    () => calculateLungDose(currentPm25, doseInputs),
    [currentPm25, doseInputs]
  );

  const loadAqi = useCallback(
    async (opts: { presetId: string | null; query: string; mode: DataMode }) => {
      setAqiLoading(true);
      setAqiError(null);
      try {
        const params = new URLSearchParams({ mode: opts.mode });
        if (opts.presetId) {
          params.set('presetId', opts.presetId);
        } else if (opts.query) {
          params.set('query', opts.query);
        }
        const res = await fetch(`/api/aqi?${params.toString()}`);
        const json = (await res.json()) as AqiDashboardData & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || 'Failed to load air quality data.');
        }
        setAqiData(json);
      } catch (err) {
        setAqiError(
          err instanceof Error ? err.message : 'Unable to fetch AQI telemetry.'
        );
      } finally {
        setAqiLoading(false);
      }
    },
    []
  );

  const runAdvisory = useCallback(
    async (targetAqi: AqiDashboardData, targetProfile: UserHealthProfile) => {
      advisoryAbortRef.current?.abort();
      const controller = new AbortController();
      advisoryAbortRef.current = controller;

      setAdvisoryLoading(true);
      setAdvisoryError(null);

      try {
        const res = await fetch('/api/advisory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            aqiData: targetAqi,
            profile: targetProfile,
          }),
        });
        const json = (await res.json()) as HealthAdvisory & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || 'Failed to generate advisory.');
        }
        setAdvisory(json);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setAdvisoryError(
          err instanceof Error ? err.message : 'Failed to generate advisory.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setAdvisoryLoading(false);
        }
      }
    },
    []
  );

  const runDoseVerdict = useCallback(
    async (
      targetAqi: AqiDashboardData,
      targetDuration: number,
      targetDose: LungDoseResult,
      targetProfile: UserHealthProfile
    ) => {
      verdictAbortRef.current?.abort();
      const controller = new AbortController();
      verdictAbortRef.current = controller;

      setDoseVerdictLoading(true);
      setDoseVerdictError(null);

      try {
        const res = await fetch('/api/dose-verdict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            cityName: targetAqi.displayName,
            aqi: targetAqi.aqi,
            severity: targetAqi.severity,
            durationMinutes: targetDuration,
            dose: targetDose,
            profile: targetProfile,
          }),
        });
        const json = (await res.json()) as { verdict?: string; error?: string };
        if (!res.ok || !json.verdict) {
          throw new Error(json.error || 'Failed to compute dose verdict.');
        }
        setDoseVerdict(json.verdict);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setDoseVerdictError(
          err instanceof Error ? err.message : 'Failed to compute dose verdict.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setDoseVerdictLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadAqi({
      presetId: activePresetId,
      query: customQuery,
      mode: dataMode,
    });
  }, [activePresetId, customQuery, dataMode, loadAqi]);

  // Automatically regenerate advisory when city AQI or profile changes
  useEffect(() => {
    if (!aqiData) return;
    const timer = window.setTimeout(() => {
      void runAdvisory(aqiData, profile);
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aqiData?.locationId, aqiData?.dataMode, aqiData?.aqi, profile]);

  // Debounced Gemini 1-sentence dose verdict when city, calculator inputs, or profile change
  useEffect(() => {
    if (!aqiData) return;
    const timer = window.setTimeout(() => {
      void runDoseVerdict(
        aqiData,
        doseInputs.durationMinutes,
        doseResult,
        profile
      );
    }, 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    aqiData?.locationId,
    aqiData?.dataMode,
    aqiData?.aqi,
    doseInputs.durationMinutes,
    doseInputs.intensity,
    doseInputs.protection,
    profile,
  ]);

  // Close modal with Escape key
  useEffect(() => {
    if (!doseModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDoseModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doseModalOpen]);

  const handleSelectPreset = (presetId: string) => {
    setCustomQuery('');
    setActivePresetId(presetId);
  };

  const handleSearchQuery = (query: string) => {
    setActivePresetId(null);
    setCustomQuery(query);
  };

  const handleToggleMode = (mode: DataMode) => {
    setDataMode(mode);
  };

  const handleRefresh = () => {
    void loadAqi({
      presetId: activePresetId,
      query: customQuery,
      mode: dataMode,
    });
  };

  return (
    <div className="min-h-screen bg-[#070B11] text-slate-100 flex flex-col">
      <HeaderBar onOpenCalculator={() => setDoseModalOpen(true)} />

      <LocationToolbar
        activePresetId={activePresetId}
        dataMode={dataMode}
        aqiData={aqiData}
        loading={aqiLoading}
        onSelectPreset={handleSelectPreset}
        onSearchQuery={handleSearchQuery}
        onToggleMode={handleToggleMode}
        onRefresh={handleRefresh}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {aqiError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-4 text-xs text-rose-200 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              <span>{aqiError}</span>
            </div>
            <button
              type="button"
              onClick={() => handleToggleMode('demo')}
              className="px-3 py-1.5 rounded-md bg-slate-800 text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to Demo Data
            </button>
          </div>
        )}

        {aqiLoading && !aqiData ? (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-[360px] rounded-xl bg-slate-900 border border-slate-800 lg:col-span-5" />
              <div className="h-[360px] rounded-xl bg-slate-900 border border-slate-800 lg:col-span-7" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-36 rounded-xl bg-slate-900 border border-slate-800"
                />
              ))}
            </div>
          </div>
        ) : (
          aqiData && (
            <>
              {/* Row 1: Focal Anchor AQI Gauge + 24h Interactive Trend Chart */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col">
                  <AqiGaugeCard aqiData={aqiData} />
                </div>
                <div className="lg:col-span-7 flex flex-col">
                  <TrendChartCard
                    hourlyTrend={aqiData.hourlyTrend}
                    cityName={aqiData.displayName}
                  />
                </div>
              </div>

              {/* Row 2: 6 Pollutant Cards */}
              <PollutantGrid
                pollutants={aqiData.pollutants}
                dominantPollutant={aqiData.dominantPollutant}
              />

              {/* Row 3: 3-Point Ward Breakdown + Exposure & Lung Dose Calculator */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 flex flex-col">
                  <WardBreakdownTable
                    wards={aqiData.wards}
                    cityAqi={aqiData.aqi}
                  />
                </div>
                <div className="lg:col-span-5 flex flex-col">
                  <LungDoseCalculator
                    cityName={aqiData.displayName}
                    inputs={doseInputs}
                    dose={doseResult}
                    verdict={doseVerdict}
                    verdictLoading={doseVerdictLoading}
                    verdictError={doseVerdictError}
                    onChangeInputs={setDoseInputs}
                    onRefreshVerdict={() =>
                      void runDoseVerdict(
                        aqiData,
                        doseInputs.durationMinutes,
                        doseResult,
                        profile
                      )
                    }
                  />
                </div>
              </div>

              {/* Row 4: Gemini Personalized Advisory + Ask VayuGuard Q&A Chat */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7">
                  <AdvisoryPanel
                    profile={profile}
                    advisory={advisory}
                    loading={advisoryLoading}
                    error={advisoryError}
                    onChangeProfile={setProfile}
                    onGenerate={() => void runAdvisory(aqiData, profile)}
                  />
                </div>
                <div className="lg:col-span-5">
                  <AskVayuGuardChat aqiData={aqiData} profile={profile} />
                </div>
              </div>
            </>
          )
        )}
      </main>

      {/* Quick-Access Modal for Exposure & Lung Dose Calculator */}
      {doseModalOpen && aqiData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exposure and Lung Dose Calculator"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDoseModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg">
            <LungDoseCalculator
              cityName={aqiData.displayName}
              inputs={doseInputs}
              dose={doseResult}
              verdict={doseVerdict}
              verdictLoading={doseVerdictLoading}
              verdictError={doseVerdictError}
              isModal
              onChangeInputs={setDoseInputs}
              onRefreshVerdict={() =>
                void runDoseVerdict(
                  aqiData,
                  doseInputs.durationMinutes,
                  doseResult,
                  profile
                )
              }
              onCloseModal={() => setDoseModalOpen(false)}
            />
          </div>
        </div>
      )}

      <footer className="border-t border-slate-800/80 py-5 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1360px] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>VayuGuard AI — Hyperlocal Environmental Health Advisory</span>
          <span>
            Consult a clinician for acute respiratory or cardiac symptoms.
          </span>
        </div>
      </footer>
    </div>
  );
}
