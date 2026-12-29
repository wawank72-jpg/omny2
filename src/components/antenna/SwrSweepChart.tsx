import { useState } from 'react';
import { AntennaResult } from '../../lib/antennaPhysics';

interface SwrSweepChartProps {
  result: AntennaResult;
  onTuneFreq?: (freqMhz: number) => void;
}

export function SwrSweepChart({ result, onTuneFreq }: SwrSweepChartProps) {
  const { sweep, band, params, elevationPattern } = result;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [chartMode, setChartMode] = useState<'swr' | 'impedance' | 'pattern'>('swr');

  const W = 540;
  const H = 250;
  const pad = { top: 20, right: 20, bottom: 38, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const fMin = sweep[0]?.freqMhz ?? band.fStart;
  const fMax = sweep[sweep.length - 1]?.freqMhz ?? band.fEnd;
  const xForF = (f: number) => pad.left + ((f - fMin) / Math.max(0.001, fMax - fMin)) * plotW;

  // SWR y-scale (1.0 .. 4.0)
  const swrMax = 4.0;
  const yForSwr = (s: number) => pad.top + ((swrMax - Math.min(swrMax, Math.max(1.0, s))) / (swrMax - 1.0)) * plotH;

  // Impedance y-scale (-200..200 Ω or scaled)
  const rMax = Math.max(120, Math.ceil(Math.max(...sweep.map((p) => Math.max(p.rSeenOhm, Math.abs(p.xSeenOhm)))) / 50) * 50);
  const yForR = (v: number) => pad.top + ((rMax - Math.min(rMax, Math.max(0, v))) / rMax) * plotH;
  const yForX = (v: number) => pad.top + ((rMax - Math.min(rMax, Math.max(-rMax, v))) / (2 * rMax)) * plotH;

  const activePoint = hoverIdx !== null ? sweep[hoverIdx] : null;

  const handleSvgMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * W;
    if (xSvg < pad.left || xSvg > W - pad.right) {
      setHoverIdx(null);
      return;
    }
    const frac = (xSvg - pad.left) / plotW;
    const idx = Math.round(frac * (sweep.length - 1));
    setHoverIdx(Math.max(0, Math.min(sweep.length - 1, idx)));
  };

  const handleSvgClick = () => {
    if (activePoint && onTuneFreq) {
      onTuneFreq(Number(activePoint.freqMhz.toFixed(3)));
    }
  };

  const swrPath = sweep
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForF(p.freqMhz).toFixed(1)} ${yForSwr(p.swr).toFixed(1)}`)
    .join(' ');

  const rPath = sweep
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForF(p.freqMhz).toFixed(1)} ${yForR(p.rSeenOhm).toFixed(1)}`)
    .join(' ');

  const xPath = sweep
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForF(p.freqMhz).toFixed(1)} ${yForX(p.xSeenOhm).toFixed(1)}`)
    .join(' ');

  // Band highlight rectangle
  const bStartX = Math.max(pad.left, xForF(band.fStart));
  const bEndX = Math.min(W - pad.right, xForF(band.fEnd));

  // Elevation Polar Pattern coordinates (semi-circle 0..90 deg)
  const patCx = 270;
  const patCy = 212;
  const patR = 168;
  const patPoly = [
    `M ${patCx} ${patCy}`,
    ...elevationPattern.map((pt) => {
      const a = (pt.elevDeg * Math.PI) / 180;
      const r = pt.gainRel * patR;
      return `L ${(patCx + Math.cos(a) * r).toFixed(1)} ${(patCy - Math.sin(a) * r).toFixed(1)}`;
    }),
    `L ${patCx} ${patCy}`,
    'Z'
  ].join(' ');

  const patMirror = [
    `M ${patCx} ${patCy}`,
    ...elevationPattern.map((pt) => {
      const a = (pt.elevDeg * Math.PI) / 180;
      const r = pt.gainRel * patR;
      return `L ${(patCx - Math.cos(a) * r).toFixed(1)} ${(patCy - Math.sin(a) * r).toFixed(1)}`;
    }),
    `L ${patCx} ${patCy}`,
    'Z'
  ].join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-800">Analisis Respons Frekuensi &amp; Pola Radiasi</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono text-slate-500 tabular-nums">
            BW ≤1.2: {result.bandwidth12Khz} kHz · BW ≤1.5: {result.bandwidth15Khz} kHz
          </span>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
          {[
            { id: 'swr' as const, label: 'Kurva SWR' },
            { id: 'impedance' as const, label: 'Impedansi R/X' },
            { id: 'pattern' as const, label: 'Pola Elevasi' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setChartMode(t.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                chartMode === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {chartMode !== 'pattern' ? (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair select-none"
            onMouseMove={handleSvgMove}
            onMouseLeave={() => setHoverIdx(null)}
            onClick={handleSvgClick}
            role="img"
            aria-label={chartMode === 'swr' ? 'Grafik sapuan SWR terhadap frekuensi' : 'Grafik resistansi R dan reaktansi X'}
          >
            {/* Amateur band allocation tint */}
            <rect
              x={bStartX}
              y={pad.top}
              width={Math.max(2, bEndX - bStartX)}
              height={plotH}
              fill="#EFF6FF"
            />

            {chartMode === 'swr' && (
              <>
                {/* SWR <= 1.2 Target green band */}
                <rect
                  x={pad.left}
                  y={yForSwr(1.2)}
                  width={plotW}
                  height={yForSwr(1.0) - yForSwr(1.2)}
                  fill="#ECFDF5"
                  fillOpacity="0.9"
                />
                {/* Y Grid Lines */}
                {[1.0, 1.2, 1.5, 2.0, 3.0, 4.0].map((v) => {
                  const y = yForSwr(v);
                  const isTarget = v === 1.2;
                  return (
                    <g key={v}>
                      <line
                        x1={pad.left}
                        y1={y}
                        x2={W - pad.right}
                        y2={y}
                        stroke={isTarget ? '#059669' : '#E2E8F0'}
                        strokeWidth={isTarget ? '1.3' : '0.8'}
                        strokeDasharray={isTarget ? '4 3' : undefined}
                      />
                      <text
                        x={pad.left - 8}
                        y={y + 3}
                        textAnchor="end"
                        className={`text-[9.5px] font-mono tabular-nums ${isTarget ? 'fill-emerald-700 font-bold' : 'fill-slate-500'}`}
                      >
                        {v.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
                <text x={W - pad.right - 4} y={yForSwr(1.2) - 4} textAnchor="end" className="fill-emerald-700 text-[9px] font-mono font-semibold">
                  Target maks SWR 1.20
                </text>

                {/* Main SWR curve */}
                <path d={swrPath} fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinejoin="round" />

                {/* Active frequency dot */}
                <circle cx={xForF(params.freqMhz)} cy={yForSwr(result.swr)} r={4.5} fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.5" />
              </>
            )}

            {chartMode === 'impedance' && (
              <>
                {/* 50 ohm target line */}
                <line
                  x1={pad.left}
                  y1={yForR(50)}
                  x2={W - pad.right}
                  y2={yForR(50)}
                  stroke="#059669"
                  strokeWidth="1.1"
                  strokeDasharray="4 3"
                />
                {/* X=0 zero line */}
                <line
                  x1={pad.left}
                  y1={yForX(0)}
                  x2={W - pad.right}
                  y2={yForX(0)}
                  stroke="#94A3B8"
                  strokeWidth="0.9"
                  strokeDasharray="2 2"
                />
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = pad.top + t * plotH;
                  const rVal = Math.round(rMax * (1 - t));
                  return (
                    <g key={t}>
                      <line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke="#E2E8F0" strokeWidth="0.7" />
                      <text x={pad.left - 8} y={y + 3} textAnchor="end" className="fill-slate-500 text-[9.5px] font-mono tabular-nums">
                        {rVal}Ω
                      </text>
                    </g>
                  );
                })}
                <path d={rPath} fill="none" stroke="#2563EB" strokeWidth="2" />
                <path d={xPath} fill="none" stroke="#D97706" strokeWidth="1.8" strokeDasharray="5 3" />

                <text x={pad.left + 8} y={pad.top + 12} className="fill-blue-700 text-[9.5px] font-mono font-semibold">
                  — R (Resistansi Ω)
                </text>
                <text x={pad.left + 132} y={pad.top + 12} className="fill-amber-700 text-[9.5px] font-mono font-semibold">
                  -- X (Reaktansi ±jΩ)
                </text>
              </>
            )}

            {/* X-axis frequency ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const f = fMin + (fMax - fMin) * t;
              const x = xForF(f);
              return (
                <g key={t}>
                  <line x1={x} y1={pad.top + plotH} x2={x} y2={pad.top + plotH + 4} stroke="#64748B" strokeWidth="1" />
                  <text x={x} y={pad.top + plotH + 17} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono tabular-nums">
                    {f.toFixed(3)}
                  </text>
                </g>
              );
            })}
            <text x={pad.left + plotW / 2} y={H - 5} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              Frekuensi (MHz) · Klik titik grafik untuk memindahkan frekuensi
            </text>

            {/* Crosshair axis borders */}
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="none" stroke="#CBD5E1" strokeWidth="1" />

            {/* Interactive Hover Crosshair + HUD */}
            {activePoint && (
              <g>
                <line
                  x1={xForF(activePoint.freqMhz)}
                  y1={pad.top}
                  x2={xForF(activePoint.freqMhz)}
                  y2={pad.top + plotH}
                  stroke="#0F172A"
                  strokeWidth="0.9"
                  strokeDasharray="3 2"
                />
                {chartMode === 'swr' && (
                  <circle cx={xForF(activePoint.freqMhz)} cy={yForSwr(activePoint.swr)} r={4} fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
                )}
                <rect
                  x={xForF(activePoint.freqMhz) > W * 0.62 ? xForF(activePoint.freqMhz) - 168 : xForF(activePoint.freqMhz) + 10}
                  y={pad.top + 8}
                  width={158}
                  height={56}
                  rx={4}
                  fill="#0F172A"
                  fillOpacity="0.93"
                />
                <text
                  x={(xForF(activePoint.freqMhz) > W * 0.62 ? xForF(activePoint.freqMhz) - 160 : xForF(activePoint.freqMhz) + 18)}
                  y={pad.top + 23}
                  className="fill-white text-[10px] font-mono font-bold tabular-nums"
                >
                  {activePoint.freqMhz.toFixed(3)} MHz · SWR {activePoint.swr.toFixed(2)}
                </text>
                <text
                  x={(xForF(activePoint.freqMhz) > W * 0.62 ? xForF(activePoint.freqMhz) - 160 : xForF(activePoint.freqMhz) + 18)}
                  y={pad.top + 38}
                  className="fill-slate-200 text-[9.5px] font-mono tabular-nums"
                >
                  Z = {activePoint.rSeenOhm.toFixed(1)} {activePoint.xSeenOhm >= 0 ? '+' : '−'} j{Math.abs(activePoint.xSeenOhm).toFixed(1)} Ω
                </text>
                <text
                  x={(xForF(activePoint.freqMhz) > W * 0.62 ? xForF(activePoint.freqMhz) - 160 : xForF(activePoint.freqMhz) + 18)}
                  y={pad.top + 52}
                  className="fill-slate-300 text-[9px] font-mono tabular-nums"
                >
                  RL {activePoint.returnLossDb.toFixed(1)} dB · Pantul {activePoint.reflectedW.toFixed(1)} W
                </text>
              </g>
            )}
          </svg>
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto"
            role="img"
            aria-label="Pola radiasi elevasi antena vertikal 7 meter"
          >
            {/* Semi-circle concentric rings */}
            {[0.25, 0.5, 0.75, 1].map((frac) => (
              <path
                key={frac}
                d={`M ${patCx - patR * frac} ${patCy} A ${patR * frac} ${patR * frac} 0 0 1 ${patCx + patR * frac} ${patCy}`}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            ))}
            {/* Angle radial rays */}
            {[15, 30, 45, 60, 75, 90].map((deg) => {
              const a = (deg * Math.PI) / 180;
              const x2 = patCx + Math.cos(a) * patR;
              const y2 = patCy - Math.sin(a) * patR;
              const lx = patCx + Math.cos(a) * (patR + 14);
              const ly = patCy - Math.sin(a) * (patR + 14);
              return (
                <g key={deg}>
                  <line x1={patCx} y1={patCy} x2={x2} y2={y2} stroke="#E2E8F0" strokeWidth="0.9" strokeDasharray="3 3" />
                  <text x={lx} y={ly + 3} textAnchor="middle" className="fill-slate-500 text-[9.5px] font-mono">
                    {deg}°
                  </text>
                  {deg < 90 && (
                    <>
                      <line x1={patCx} y1={patCy} x2={patCx - Math.cos(a) * patR} y2={y2} stroke="#E2E8F0" strokeWidth="0.9" strokeDasharray="3 3" />
                      <text x={patCx - Math.cos(a) * (patR + 14)} y={ly + 3} textAnchor="middle" className="fill-slate-500 text-[9.5px] font-mono">
                        {deg}°
                      </text>
                    </>
                  )}
                </g>
              );
            })}

            {/* Radiation Lobes */}
            <path d={patPoly} fill="#2563EB" fillOpacity="0.18" stroke="#2563EB" strokeWidth="2" />
            <path d={patMirror} fill="#2563EB" fillOpacity="0.18" stroke="#2563EB" strokeWidth="2" />

            {/* Horizon base line */}
            <line x1={patCx - patR - 18} y1={patCy} x2={patCx + patR + 18} y2={patCy} stroke="#334155" strokeWidth="1.5" />
            <text x={patCx} y={patCy + 20} textAnchor="middle" className="fill-slate-700 text-[10px] font-mono tabular-nums">
              Sudut Takeoff Utama: {result.takeoffAngleDeg}° · Gain Puncak Est.: {result.peakGainDbi.toFixed(1)} dBi · Efisiensi: {result.efficiencyPct.toFixed(0)}%
            </text>
          </svg>
        )}
      </div>
    </div>
  );
}
