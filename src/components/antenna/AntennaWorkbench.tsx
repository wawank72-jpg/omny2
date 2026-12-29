import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Printer,
  RotateCcw,
  Trash2
} from 'lucide-react';
import {
  AMATEUR_BANDS,
  AntennaParams,
  COMPACT_PRESET,
  CoilMountMode,
  DEFAULT_PARAMS,
  DutyMode,
  MAXIMAL_LOW_LOSS_PRESET,
  MatchMode,
  SoilQuality,
  UnunRatio,
  analyzeAntenna,
  computeAllBandsMatrix,
  getCoilPositionForMount
} from '../../lib/antennaPhysics';
import { AntennaSchematicSvg } from './AntennaSchematicSvg';
import { BuildGuidePanel } from './BuildGuidePanel';
import { CoilDiagramSvg } from './CoilDiagramSvg';
import { SwrSweepChart } from './SwrSweepChart';
import { UnunDiagramSvg } from './UnunDiagramSvg';

interface AntennaWorkbenchProps {
  onOpenUnar?: () => void;
  onOpenPoster?: () => void;
  onOpenTransceiver?: () => void;
}

interface SavedPreset {
  id: string;
  name: string;
  params: AntennaParams;
}

const PARAMS_KEY = 'vertikal_hf_params_v2';
const PRESETS_KEY = 'vertikal_hf_presets_v1';

function loadInitialParams(): AntennaParams {
  try {
    const raw = JSON.parse(localStorage.getItem(PARAMS_KEY) || 'null');
    if (raw && typeof raw === 'object' && typeof raw.freqMhz === 'number') {
      return { ...DEFAULT_PARAMS, ...raw };
    }
  } catch {}
  return DEFAULT_PARAMS;
}

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    if (Array.isArray(raw)) return raw;
  } catch {}
  return [];
}

export function AntennaWorkbench({
  onOpenUnar,
  onOpenPoster,
  onOpenTransceiver
}: AntennaWorkbenchProps) {
  const [params, setParams] = useState<AntennaParams>(loadInitialParams);
  const [presets, setPresets] = useState<SavedPreset[]>(loadSavedPresets);
  const [presetName, setPresetName] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(PARAMS_KEY, JSON.stringify(params));
    } catch {}
  }, [params]);

  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
    } catch {}
  }, [presets]);

  const result = useMemo(() => analyzeAntenna(params), [params]);
  const bandMatrix = useMemo(() => computeAllBandsMatrix(params), [params]);

  const update = <K extends keyof AntennaParams>(key: K, value: AntennaParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectBand = (bandId: string) => {
    const band = AMATEUR_BANDS.find((b) => b.id === bandId);
    if (!band) return;
    setParams((prev) => ({
      ...prev,
      bandId: band.id,
      freqMhz: band.fCenter
    }));
  };

  const handleCoilMountChange = (mount: CoilMountMode) => {
    setParams((prev) => ({
      ...prev,
      coilMount: mount,
      coilPosM: getCoilPositionForMount(mount, prev.heightM)
    }));
  };

  const handleHeightChange = (heightM: number) => {
    setParams((prev) => ({
      ...prev,
      heightM,
      coilPosM: getCoilPositionForMount(prev.coilMount, heightM)
    }));
  };

  const handleSavePreset = () => {
    const label = presetName.trim() || `${result.band.label} ${params.freqMhz.toFixed(2)} MHz · ${params.heightM}m`;
    const item: SavedPreset = {
      id: Date.now().toString(36),
      name: label,
      params: { ...params }
    };
    setPresets((prev) => [item, ...prev.slice(0, 5)]);
    setPresetName('');
  };

  const applyProfile = (profile: 'maximal' | 'compact') => {
    setParams((prev) => {
      const preset = profile === 'maximal' ? MAXIMAL_LOW_LOSS_PRESET : COMPACT_PRESET;
      const nextMount = preset.coilMount ?? prev.coilMount;
      return {
        ...prev,
        ...preset,
        coilPosM: getCoilPositionForMount(nextMount, prev.heightM)
      };
    });
  };

  const isMaximalProfile =
    params.topHatDiaCm >= 100 && params.coilMount === 'upper' && params.radialCount >= 8 && params.autoUnun;

  const isCompactProfile =
    params.topHatDiaCm === 0 && params.radialCount <= 4 && params.radialLengthCm <= 125;

  const swrStatusOk = result.meetsTargetSwr;
  const totalLossW = result.groundLossW + result.coilLossW + result.ununLossW;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#skematik"
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            VertikalHF
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#skematik" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Skematik
            </a>
            <a href="#uji-swr" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Uji SWR
            </a>
            <a href="#kumparan" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Kumparan
            </a>
            <a href="#unun" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              UNUN &amp; Radial
            </a>
            <a href="#konstruksi" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Konstruksi
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Blueprint</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Hero Intro & Quick Band Switcher */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="max-w-2xl">
            <h1 className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Vertikal {params.heightM.toFixed(1)} m · Loading Coil{params.topHatDiaCm > 0 ? ' + Top-Hat' : ''} Rendah Rugi
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Rancangan sederhana presisi tinggi (80m–10m) untuk meminimalkan rugi tanah, koil, dan inti ferit — target SWR ≤ 1.20 pada daya {params.txPowerW} W.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-3 text-xs">
            {(onOpenUnar || onOpenPoster || onOpenTransceiver) && (
              <div className="flex items-center gap-3 text-slate-500">
                {onOpenTransceiver && (
                  <button
                    type="button"
                    onClick={onOpenTransceiver}
                    className="hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Transceiver
                  </button>
                )}
                {onOpenUnar && (
                  <button
                    type="button"
                    onClick={onOpenUnar}
                    className="hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Latihan UNAR
                  </button>
                )}
                {onOpenPoster && (
                  <button
                    type="button"
                    onClick={onOpenPoster}
                    className="hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Poster 2M
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Full-Width Band Selector Bar */}
        <section className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {AMATEUR_BANDS.map((band) => {
              const active = params.bandId === band.id;
              return (
                <button
                  key={band.id}
                  type="button"
                  onClick={() => handleSelectBand(band.id)}
                  className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {band.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => applyProfile('maximal')}
                className={`px-3 py-1 font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isMaximalProfile
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Maksimal · Rendah Rugi
              </button>
              <button
                type="button"
                onClick={() => applyProfile('compact')}
                className={`px-3 py-1 font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCompactProfile
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ringkas · 4×125 cm
              </button>
            </div>

            <div className="text-xs text-slate-600 flex items-center gap-2">
              {swrStatusOk ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  SWR {result.swr.toFixed(2)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  SWR {result.swr.toFixed(2)}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Full-Width 5-Column KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-slate-200 bg-white rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-4">
            <div className="text-xs text-slate-500">SWR Estimasi</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {result.swr.toFixed(2)}
              <span className="text-xs font-normal text-slate-400 ml-1">: 1</span>
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
              RL {result.returnLossDb.toFixed(1)} dB · Pantul {result.reflectedW.toFixed(1)} W
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-slate-500">Impedansi Terlihat</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {result.rMatchedOhm.toFixed(1)}
              <span className="text-xs font-normal text-slate-400 ml-1">Ω</span>
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
              {result.xMatchedOhm >= 0 ? '+' : '−'}j{Math.abs(result.xMatchedOhm).toFixed(1)} Ω · UNUN {result.unun.ratio}:1
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-slate-500">
              {result.coil.needsSeriesCap ? 'Kapasitor Seri' : 'Loading Coil'}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {result.coil.isBypassed
                ? 'Bypass'
                : result.coil.needsSeriesCap
                  ? `${Math.round(result.coil.seriesCapPf)}`
                  : result.coil.requiredUh.toFixed(2)}
              <span className="text-xs font-normal text-slate-400 ml-1">
                {result.coil.isBypassed ? '¼λ' : result.coil.needsSeriesCap ? 'pF' : 'µH'}
              </span>
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
              {result.coil.isBypassed
                ? 'Resonansi alami 7 m'
                : result.coil.needsSeriesCap
                  ? `Rating ≥ ${Math.max(3, Math.ceil((result.coil.peakVoltageV * 1.5) / 1000))} kV`
                  : `${result.coil.turns} lilit · Q ≈ ${Math.round(result.coil.qUnloaded)}`}
            </div>
          </div>

          <div className="p-4">
            <div className="text-xs text-slate-500">Efisiensi &amp; Pancar</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-blue-700">
              {result.efficiencyPct.toFixed(1)}
              <span className="text-xs font-normal text-slate-400 ml-1">%</span>
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
              {result.radiatedW.toFixed(0)} W terpancar · Rugi {totalLossW.toFixed(1)} W
            </div>
          </div>

          <div className="p-4 col-span-2 sm:col-span-1">
            <div className="text-xs text-slate-500">Tegangan Puncak Koil</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {Math.round(result.coil.peakVoltageV > 0 ? result.coil.peakVoltageV : result.forwardVpk).toLocaleString('id-ID')}
              <span className="text-xs font-normal text-slate-400 ml-1">Vpk</span>
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
              I = {(result.coil.coilCurrentA > 0 ? result.coil.coilCurrentA : Math.sqrt(params.txPowerW / Math.max(1, result.rTotalOhm))).toFixed(2)} A · +{Math.round(result.coil.tempRiseC)}°C
            </div>
          </div>
        </section>

        {/* Asymmetric Split Console */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Control & Parameter Rail */}
          <aside className="no-print w-full lg:w-[320px] xl:w-[340px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Group 1: Frekuensi & Matching */}
            <div className="p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900">Frekuensi &amp; Penyesuaian</h2>
                <button
                  type="button"
                  onClick={() => setParams(DEFAULT_PARAMS)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Frekuensi Kerja</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {params.freqMhz.toFixed(3)} MHz
                  </span>
                </div>
                <input
                  type="range"
                  min={result.band.fStart}
                  max={result.band.fEnd}
                  step={0.005}
                  value={params.freqMhz}
                  onChange={(e) => update('freqMhz', Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                  <span>{result.band.fStart.toFixed(2)}</span>
                  <span>{result.band.fEnd.toFixed(2)} MHz</span>
                </div>
              </label>

              <div className="space-y-1.5">
                <span className="text-xs text-slate-600 block">Mode Matching</span>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-md">
                  {([
                    { id: 'auto', label: 'Auto ≤1.2' },
                    { id: 'coil_cap', label: 'Koil/C' },
                    { id: 'unun_only', label: 'UNUN' }
                  ] as { id: MatchMode; label: string }[]).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => update('matchMode', m.id)}
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                        params.matchMode === m.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Rasio UNUN</span>
                  <span className="font-mono text-slate-500">Saran: {result.recommendedUnun}:1</span>
                </div>
                <div className="grid grid-cols-5 gap-1 p-0.5 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => update('autoUnun', true)}
                    className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                      params.autoUnun ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Auto
                  </button>
                  {([1, 2, 4, 9] as UnunRatio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setParams((p) => ({ ...p, autoUnun: false, ununRatio: r }))}
                      className={`py-1.5 text-[11px] font-mono font-medium rounded transition-colors ${
                        !params.autoUnun && params.ununRatio === r
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {r}:1
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Group 2: Dimensi Tiang & Loading Coil */}
            <div className="p-4 space-y-3.5">
              <h2 className="text-xs font-semibold text-slate-900">Dimensi Radiator &amp; Koil</h2>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Tinggi Total Antena</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {params.heightM.toFixed(1)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={4.0}
                  max={10.0}
                  step={0.1}
                  value={params.heightM}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs text-slate-600 block">Posisi Loading Coil</span>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-md">
                  {([
                    { id: 'base', label: 'Pangkal' },
                    { id: 'center', label: 'Tengah' },
                    { id: 'upper', label: 'Atas' }
                  ] as { id: CoilMountMode; label: string }[]).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleCoilMountChange(m.id)}
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        params.coilMount === m.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Top-Hat Kapasitif (Ujung Atas)</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {params.topHatDiaCm > 0 ? `Ø${params.topHatDiaCm} cm` : 'Mati'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={10}
                  value={params.topHatDiaCm}
                  onChange={(e) => update('topHatDiaCm', Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                  <span>Tanpa hat</span>
                  <span>
                    {result.topHatEquivM > 0 ? `+${result.topHatEquivM.toFixed(2)} m panjang listrik` : '200 cm'}
                  </span>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Ø Koker (mm)</span>
                  <input
                    type="number"
                    min={32}
                    max={114}
                    value={params.formerDiaMm}
                    onChange={(e) => update('formerDiaMm', Math.max(32, Math.min(114, Number(e.target.value) || 63)))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Ø Kawat (mm)</span>
                  <input
                    type="number"
                    min={1.2}
                    max={5.0}
                    step={0.1}
                    value={params.wireDiaMm}
                    onChange={(e) => update('wireDiaMm', Math.max(1.2, Math.min(5, Number(e.target.value) || 2.5)))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Jarak Pitch Lilitan</span>
                  <span className="font-mono text-slate-900 tabular-nums">{params.turnPitchMm.toFixed(1)} mm</span>
                </div>
                <input
                  type="range"
                  min={Math.max(2.5, params.wireDiaMm + 0.5)}
                  max={9.0}
                  step={0.1}
                  value={params.turnPitchMm}
                  onChange={(e) => update('turnPitchMm', Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </label>
            </div>

            {/* Group 3: Sistem Radial & Daya */}
            <div className="p-4 space-y-3.5">
              <h2 className="text-xs font-semibold text-slate-900">Sistem Radial &amp; Daya</h2>

              <div className="space-y-1.5">
                <span className="text-xs text-slate-600 block">Jumlah Radial</span>
                <div className="grid grid-cols-4 gap-1 p-0.5 bg-slate-100 rounded-md">
                  {[4, 8, 12, 16].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => update('radialCount', cnt)}
                      className={`py-1.5 text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${
                        params.radialCount === cnt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cnt}×
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Panjang per Radial</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {params.radialLengthCm} cm
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={450}
                  step={5}
                  value={params.radialLengthCm}
                  onChange={(e) => update('radialLengthCm', Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                  <span>60 cm</span>
                  <span>125 cm (ringkas)</span>
                  <span>450 cm</span>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Sudut Radial (°)</span>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    step={5}
                    value={params.radialAngleDeg}
                    onChange={(e) => update('radialAngleDeg', Math.max(0, Math.min(45, Number(e.target.value) || 0)))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-slate-50 focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Tinggi Mount (m)</span>
                  <input
                    type="number"
                    min={0.2}
                    max={10}
                    step={0.1}
                    value={params.mountHeightM}
                    onChange={(e) => update('mountHeightM', Math.max(0.2, Math.min(10, Number(e.target.value) || 1.5)))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-slate-50 focus:bg-white"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-slate-600 block">Kondisi Tanah</span>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-md">
                  {([
                    { id: 'kering', label: 'Kering' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'lembab', label: 'Lembap' }
                  ] as { id: SoilQuality; label: string }[]).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => update('soil', s.id)}
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                        params.soil === s.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1 pt-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Daya Pancar (TX)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {params.txPowerW} W
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={500}
                  step={25}
                  value={params.txPowerW}
                  onChange={(e) => update('txPowerW', Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-md">
                {([
                  { id: 'ssb', label: 'SSB' },
                  { id: 'cw', label: 'CW' },
                  { id: 'digital', label: 'FT8/FM' }
                ] as { id: DutyMode; label: string }[]).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => update('dutyMode', d.id)}
                    className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                      params.dutyMode === d.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Group 4: Saved Presets (localStorage) */}
            <div className="p-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-900">Simpan Konfigurasi</h2>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Nama preset..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
                <button
                  type="button"
                  onClick={handleSavePreset}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Simpan
                </button>
              </div>
              {presets.length > 0 && (
                <ul className="divide-y divide-slate-100 text-xs">
                  {presets.map((p) => (
                    <li key={p.id} className="flex items-center justify-between py-1.5 gap-2">
                      <button
                        type="button"
                        onClick={() => setParams(p.params)}
                        className="text-left text-slate-700 hover:text-blue-700 truncate flex-1"
                      >
                        {p.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPresets((prev) => prev.filter((x) => x.id !== p.id))}
                        className="text-slate-400 hover:text-rose-600 p-0.5"
                        aria-label={`Hapus preset ${p.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          {/* Right Main Stage */}
          <div className="flex-1 min-w-0 space-y-8 w-full">
            {/* Engineering Warnings & Practical Notes */}
            {(result.warnings.length > 0 || result.notes.length > 0) && (
              <div className="space-y-2 text-xs">
                {result.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3.5 py-2.5 leading-relaxed"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
                {result.notes.map((n, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3.5 py-2.5 leading-relaxed"
                  >
                    {n}
                  </div>
                ))}
              </div>
            )}

            {/* Section 1: Parametric Elevation Schematic */}
            <section id="skematik" className="scroll-mt-20">
              <AntennaSchematicSvg result={result} />
            </section>

            {/* Section 2: SWR Sweep, R/X Impedance & Elevation Pattern */}
            <section id="uji-swr" className="scroll-mt-20">
              <SwrSweepChart
                result={result}
                onTuneFreq={(freq) => update('freqMhz', freq)}
              />
            </section>

            {/* Section 3: Loading Coil 1:1 Technical Drawing */}
            <section id="kumparan" className="scroll-mt-20">
              <CoilDiagramSvg result={result} baseParams={params} />
            </section>

            {/* Section 4: UNUN & Choke Winding Diagram */}
            <section id="unun" className="scroll-mt-20">
              <UnunDiagramSvg
                unun={result.unun}
                heightM={params.heightM}
                radialCount={params.radialCount}
                radialLengthCm={params.radialLengthCm}
                autoUnun={params.autoUnun}
                onSelectRatio={(r) => setParams((p) => ({ ...p, autoUnun: false, ununRatio: r }))}
                onToggleAuto={() => update('autoUnun', !params.autoUnun)}
              />
            </section>

            {/* Section 5: Multi-Band Amateur Radio Matrix (80m - 10m) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h2 className="text-sm font-semibold text-slate-900">
                  Matriks Performa Multi-Band Amatir (80m – 10m)
                </h2>
                <span className="text-slate-500">
                  Klik baris band untuk memuat konfigurasi penuh
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                      <th className="py-2.5 px-3">Band</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Frek (MHz)</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Koil / C-Seri</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">UNUN</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">SWR</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">BW ≤1.5</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Vpk Koil</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Efisiensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bandMatrix.map((row) => {
                      const active = row.band.id === params.bandId;
                      return (
                        <tr
                          key={row.band.id}
                          onClick={() => handleSelectBand(row.band.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {row.band.label}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                            {row.band.fCenter.toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-800 tabular-nums whitespace-nowrap">
                            {row.coil.isBypassed
                              ? 'Bypass (0)'
                              : row.coil.needsSeriesCap
                                ? `C ${Math.round(row.coil.seriesCapPf)} pF`
                                : `${row.coil.requiredUh.toFixed(1)} µH (${row.coil.turns}T)`}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                            {row.unun.ratio}:1
                          </td>
                          <td className={`py-2.5 px-3 font-mono text-right font-semibold tabular-nums whitespace-nowrap ${row.meetsTargetSwr ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {row.swr.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-right text-slate-600 tabular-nums whitespace-nowrap">
                            {row.bandwidth15Khz} kHz
                          </td>
                          <td className="py-2.5 px-3 font-mono text-right text-slate-600 tabular-nums whitespace-nowrap">
                            {Math.round(row.coil.peakVoltageV > 0 ? row.coil.peakVoltageV : row.forwardVpk)} V
                          </td>
                          <td className="py-2.5 px-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                            {row.efficiencyPct.toFixed(0)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Section 6: BOM, Assembly & NanoVNA Tuning Guide */}
            <section id="konstruksi" className="scroll-mt-20 pt-2">
              <BuildGuidePanel result={result} />
            </section>
          </div>
        </div>
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>VertikalHF · Kalkulator Antena Vertikal {params.heightM.toFixed(1)} m ({params.txPowerW} W)</span>
          <span>Model monopole terbebani Wheeler / Balanis · Simpan otomatis di browser</span>
        </div>
      </footer>
    </div>
  );
}
