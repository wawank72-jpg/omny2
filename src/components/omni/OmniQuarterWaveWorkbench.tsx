import { useEffect, useMemo, useState } from 'react';
import { Printer, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  DEFAULT_OMNI_PARAMS,
  OMNI_BAND_PRESETS,
  OmniParams,
  analyzeOmniQuarterWave,
  formatCmOrM,
  formatDimCompact
} from '../../lib/omniQuarterWavePhysics';
import { OmniQuarterWaveSchematicSvg } from './OmniQuarterWaveSchematicSvg';
import { OmniRadiationPatterns, OmniSwrChart } from './OmniRadiationAndSwr';

const STORAGE_KEY = 'omni_quarter_wave_params_v1';

function loadParams(): OmniParams {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object' && typeof raw.freqMhz === 'number') {
      return { ...DEFAULT_OMNI_PARAMS, ...raw };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_OMNI_PARAMS;
}

export function OmniQuarterWaveWorkbench() {
  const [params, setParams] = useState<OmniParams>(loadParams);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
    } catch {
      // Ignore storage errors
    }
  }, [params]);

  const result = useMemo(() => analyzeOmniQuarterWave(params), [params]);

  const update = <K extends keyof OmniParams>(key: K, value: OmniParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const selectPreset = (bandId: string) => {
    const p = OMNI_BAND_PRESETS.find((b) => b.id === bandId);
    if (!p) return;
    setParams((prev) => ({
      ...prev,
      bandId: p.id,
      freqMhz: p.freqMhz,
      elementDiaMm: p.defaultDiaMm
    }));
  };

  const swrGood = result.swrAtCenter <= 1.25;
  const swrOk = result.swrAtCenter <= 1.5;

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900">
      {/* Top Bar Contract: 3 single-line zones */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#skematik"
            className="text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Omni ¼λ
          </a>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-slate-600">
            <a href="#skematik" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Skematik
            </a>
            <a href="#kurva-swr" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Kurva SWR
            </a>
            <a href="#pola-radiasi" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Pola Radiasi
            </a>
            <a href="#panduan-rakit" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Panduan Rakit
            </a>
          </nav>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-[12px] font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Blueprint
          </button>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Hero Title & Band Selector */}
        <section className="space-y-4 border-b border-slate-200 pb-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div className="max-w-2xl">
              <h1 className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                Antena Omni ¼λ (Quarter-Wave Ground Plane)
              </h1>
              <p className="mt-1.5 text-[14px] text-slate-600 leading-relaxed">
                Desain ringkas ¼ lambda (bukan full size ½λ/1λ, tanpa loading coil dan tanpa UNUN). Atur frekuensi target dan sudut kemiringan radial untuk mendapatkan impedansi 50 Ω dan SWR mendekati 1.0.
              </p>
            </div>
            <div className="text-[12px] flex items-center gap-2 shrink-0">
              {swrGood ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  SWR optimal {result.swrAtCenter.toFixed(2)}:1
                </span>
              ) : swrOk ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                  <CheckCircle2 className="w-4 h-4" />
                  SWR aman {result.swrAtCenter.toFixed(2)}:1
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  SWR {result.swrAtCenter.toFixed(2)}:1 (miringkan radial ke 45°)
                </span>
              )}
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {OMNI_BAND_PRESETS.map((band) => {
                const active = params.bandId === band.id;
                return (
                  <button
                    key={band.id}
                    type="button"
                    onClick={() => selectPreset(band.id)}
                    className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

            <button
              type="button"
              onClick={() => setParams(DEFAULT_OMNI_PARAMS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default (2m)
            </button>
          </div>
        </section>

        {/* Primary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-4 bg-white border border-slate-200 rounded-lg p-5">
          <div>
            <div className="text-[11.5px] text-slate-500">Panjang Radiator (¼λ)</div>
            <div className="text-[20px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {formatDimCompact(result.verticalLengthCm)}
            </div>
            <div className="text-[11px] text-blue-700 font-mono tabular-nums mt-0.5">
              Potong awal: {formatDimCompact(result.verticalLengthCutCm)}
            </div>
          </div>

          <div>
            <div className="text-[11.5px] text-slate-500">Panjang Radial (×{params.radialCount})</div>
            <div className="text-[20px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {formatDimCompact(result.radialLengthCm)}
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              Sudut {params.radialAngleDeg}° ({Math.round(params.radialRatio * 100)}%)
            </div>
          </div>

          <div>
            <div className="text-[11.5px] text-slate-500">Impedansi Feedpoint</div>
            <div className="text-[20px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {result.feedResistanceOhm.toFixed(1)} Ω
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              Target koaksial {params.feedZ0Ohm} Ω
            </div>
          </div>

          <div>
            <div className="text-[11.5px] text-slate-500">SWR &amp; Return Loss</div>
            <div className="text-[20px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {result.swrAtCenter.toFixed(2)}:1
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              RL {result.returnLossDb.toFixed(1)} dB · Pantul {result.reflectedPowerW.toFixed(1)} W
            </div>
          </div>

          <div>
            <div className="text-[11.5px] text-slate-500">Gain &amp; Take-Off</div>
            <div className="text-[20px] font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {result.estimatedGainDbi.toFixed(1)} dBi
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              Sudut elevasi ≈ {result.takeoffAngleDeg}°
            </div>
          </div>
        </section>

        {/* Main Split: Parameter Controls + Schematic Blueprint */}
        <section id="skematik" className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5 items-start">
          {/* Controls Panel */}
          <div className="no-print bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-[14px] font-semibold text-slate-900 pb-2 border-b border-slate-100">
              Parameter Antena Omni ¼λ
            </h2>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">
                Frekuensi Kerja (MHz)
              </label>
              <input
                type="number"
                min={1.8}
                max={1300}
                step={0.05}
                value={params.freqMhz}
                onChange={(e) => {
                  const val = Math.max(1.8, Math.min(1300, Number(e.target.value) || 145));
                  update('freqMhz', val);
                }}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13px] font-mono tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              <p className="text-[11px] text-slate-500 mt-1">{result.preset.desc} · Rentang bebas 1.8–1300 MHz</p>
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label className="font-medium text-slate-700">Sudut Kemiringan Radial</label>
                <span className="font-mono tabular-nums font-semibold text-blue-700">
                  {params.radialAngleDeg}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={1}
                value={params.radialAngleDeg}
                onChange={(e) => update('radialAngleDeg', Number(e.target.value))}
                className="w-full accent-blue-700"
              />
              <div className="flex justify-between text-[10.5px] text-slate-500 mt-0.5">
                <span>0° (36 Ω datar)</span>
                <span>45° (50 Ω ideal)</span>
                <span>60° (60 Ω)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Jumlah Radial
                </label>
                <select
                  value={params.radialCount}
                  onChange={(e) => update('radialCount', Number(e.target.value) as 3 | 4 | 6 | 8)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] focus:border-blue-600 focus:outline-none"
                >
                  <option value={3}>3 radial (120°)</option>
                  <option value={4}>4 radial (90°)</option>
                  <option value={6}>6 radial (60°)</option>
                  <option value={8}>8 radial (45°)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Diameter Elemen (mm)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  step={0.1}
                  value={params.elementDiaMm}
                  onChange={(e) => update('elementDiaMm', Math.max(0.8, Number(e.target.value) || 3))}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Rasio Panjang Radial
                </label>
                <select
                  value={params.radialRatio}
                  onChange={(e) => update('radialRatio', Number(e.target.value))}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] font-mono focus:border-blue-600 focus:outline-none"
                >
                  <option value={1.0}>100% (sama ¼λ)</option>
                  <option value={1.05}>105% (+5% standar)</option>
                  <option value={1.08}>108% (+8%)</option>
                  <option value={1.1}>110% (+10%)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Margin Potong Tuning
                </label>
                <select
                  value={params.trimMarginPct}
                  onChange={(e) => update('trimMarginPct', Number(e.target.value))}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] font-mono focus:border-blue-600 focus:outline-none"
                >
                  <option value={0}>0% (ukuran pas)</option>
                  <option value={2}>+2%</option>
                  <option value={3}>+3% (disarankan)</option>
                  <option value={5}>+5%</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Kabel Koaksial
                </label>
                <select
                  value={params.feedZ0Ohm}
                  onChange={(e) => update('feedZ0Ohm', Number(e.target.value) as 50 | 75)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] focus:border-blue-600 focus:outline-none"
                >
                  <option value={50}>50 Ω (Standar TX)</option>
                  <option value={75}>75 Ω (RG-6 / RX)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Daya TX (Watt)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={params.txPowerW}
                  onChange={(e) => update('txPowerW', Math.max(1, Number(e.target.value) || 50))}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">
                  Tinggi Pasang (m)
                </label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  step={0.5}
                  value={params.mountHeightM}
                  onChange={(e) => update('mountHeightM', Math.max(1, Number(e.target.value) || 6))}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-[12px] font-medium text-slate-700 mb-1">
                  <input
                    type="checkbox"
                    checked={!params.autoVelocityFactor}
                    onChange={(e) => update('autoVelocityFactor', !e.target.checked)}
                    className="accent-blue-700"
                  />
                  VF Manual (k)
                </label>
                <input
                  type="number"
                  min={0.88}
                  max={0.99}
                  step={0.005}
                  disabled={params.autoVelocityFactor}
                  value={params.autoVelocityFactor ? Number(result.velocityFactor.toFixed(3)) : params.customVf}
                  onChange={(e) => update('customVf', Number(e.target.value) || 0.95)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-[12.5px] font-mono tabular-nums disabled:bg-slate-100 disabled:text-slate-500 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-[11.5px] text-slate-600">
              <div className="font-semibold text-slate-800">Perbandingan Ukuran (Bukan Full Size)</div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-blue-700 font-semibold">¼λ (desain ini)</span>
                <span className="text-blue-700 font-semibold">{formatDimCompact(result.verticalLengthCm)}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span>½λ (setengah gelombang)</span>
                <span>{formatDimCompact(result.halfWaveLengthM * 100)}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span>1λ (full size)</span>
                <span>{formatDimCompact(result.fullWaveLengthM * 100)}</span>
              </div>
            </div>
          </div>

          {/* Technical SVG Blueprint */}
          <OmniQuarterWaveSchematicSvg result={result} />
        </section>

        {/* SWR Curve & Radiation Patterns */}
        <section id="kurva-swr" className="space-y-4">
          <OmniSwrChart result={result} />
          <div id="pola-radiasi">
            <OmniRadiationPatterns result={result} />
          </div>
        </section>

        {/* BOM & Tuning Guide */}
        <section id="panduan-rakit" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-slate-900">
              Daftar Bahan &amp; Ukuran Potong
            </h2>
            <table className="w-full text-[12.5px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 font-medium">Komponen</th>
                  <th className="py-2 font-medium text-right">Ukuran / Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">Elemen Radiator Vertikal (¼λ)</div>
                    <div className="text-[11.5px] text-slate-500">Ø {params.elementDiaMm} mm · target akhir {formatCmOrM(result.verticalLengthCm)}</div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                    {formatDimCompact(result.verticalLengthCutCm)} × 1
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">Elemen Radial Ground Plane</div>
                    <div className="text-[11.5px] text-slate-500">Tekuk miring {params.radialAngleDeg}° ke bawah · target {formatCmOrM(result.radialLengthCm)}</div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                    {formatDimCompact(result.radialLengthCutCm)} × {params.radialCount}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">Konektor Feedpoint</div>
                    <div className="text-[11.5px] text-slate-500">{result.connectorNote}</div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    1 set
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">RF Choke Koaksial</div>
                    <div className="text-[11.5px] text-slate-500">{result.chokeTurnsHint}</div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    Wajib
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">Kabel Koaksial</div>
                    <div className="text-[11.5px] text-slate-500">{result.coaxNote}</div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {params.feedZ0Ohm} Ω
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-slate-900">
              Langkah Perakitan &amp; Tuning SWR
            </h2>
            <ol className="list-decimal pl-5 space-y-2 text-[13px] text-slate-700 leading-relaxed">
              <li>
                <strong>Potong dengan margin (+{params.trimMarginPct}%):</strong> Mulai dari ukuran potong awal ({formatDimCompact(result.verticalLengthCutCm)} vertikal dan {formatDimCompact(result.radialLengthCutCm)} radial) agar tidak terlanjur kependekan.
              </li>
              <li>
                <strong>Pasang radial miring {params.radialAngleDeg}°:</strong> Pasang {params.radialCount} radial simetris pada bodi/baut konektor. Pada sudut 45°, impedansi otomatis mendekati 50 Ω sehingga SWR bisa turun hingga ~1.05 tanpa balun/UNUN.
              </li>
              <li>
                <strong>Pasang RF choke di bawah konektor:</strong> Agar arus RF tidak merambat turun melalui pelindung (shield) koaksial dan menggeser frekuensi resonansi.
              </li>
              <li>
                <strong>Uji &amp; potong bertahap:</strong> Ukur dengan NanoVNA / SWR meter di lokasi pemasangan asli. Bila frekuensi resonansi masih <em>lebih rendah</em> dari {params.freqMhz.toFixed(2)} MHz, potong ujung radiator sedikit demi sedikit (2–5 mm untuk VHF/UHF, 2–5 cm untuk HF).
              </li>
              <li>
                <strong>Catatan bahan:</strong> {result.preset.defaultMountNote}
              </li>
            </ol>
          </div>
        </section>
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px] text-slate-500">
          <span>Omni ¼λ Ground Plane · Rumus L = (299.79 / 4f) × k</span>
          <span>Semua pengaturan tersimpan otomatis di peramban Anda.</span>
        </div>
      </footer>
    </div>
  );
}
