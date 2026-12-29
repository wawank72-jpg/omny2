import { useState } from 'react';
import { OmniResult } from '../../lib/omniQuarterWavePhysics';

interface OmniRadiationAndSwrProps {
  result: OmniResult;
}

export function OmniSwrChart({ result }: OmniRadiationAndSwrProps) {
  const { sweep, params, preset } = result;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const w = 640;
  const h = 230;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const fMin = sweep[0].freqMhz;
  const fMax = sweep[sweep.length - 1].freqMhz;
  const swrMin = 1.0;
  const swrMax = 4.0;

  const xOf = (f: number) => padL + ((f - fMin) / Math.max(0.001, fMax - fMin)) * plotW;
  const yOf = (swr: number) => {
    const clamped = Math.min(swrMax, Math.max(swrMin, swr));
    return padT + plotH - ((clamped - swrMin) / (swrMax - swrMin)) * plotH;
  };

  const pathD = sweep
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(pt.freqMhz).toFixed(1)} ${yOf(pt.swr).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${xOf(fMax).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xOf(fMin).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  // Shaded amateur band region if inside sweep
  const bandLo = Math.max(fMin, preset.fStart);
  const bandHi = Math.min(fMax, preset.fEnd);
  const showBandShade = params.freqMhz >= preset.fStart && params.freqMhz <= preset.fEnd && bandHi > bandLo;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * w;
    if (xSvg < padL || xSvg > padL + plotW) {
      setHoverIdx(null);
      return;
    }
    const frac = (xSvg - padL) / plotW;
    const idx = Math.round(frac * (sweep.length - 1));
    setHoverIdx(Math.max(0, Math.min(sweep.length - 1, idx)));
  };

  const hovered = hoverIdx !== null ? sweep[hoverIdx] : null;
  const decimals = params.freqMhz >= 100 ? 2 : 3;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-semibold text-slate-900">Kurva SWR vs Frekuensi</div>
        <div className="flex items-center gap-3 text-slate-600 font-mono tabular-nums">
          <span>BW ≤1.5: {result.bw15Mhz >= 1 ? `${result.bw15Mhz.toFixed(2)} MHz` : `${Math.round(result.bw15Mhz * 1000)} kHz`}</span>
          <span aria-hidden="true">·</span>
          <span>BW ≤2.0: {result.bw20Mhz >= 1 ? `${result.bw20Mhz.toFixed(2)} MHz` : `${Math.round(result.bw20Mhz * 1000)} kHz`}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto cursor-crosshair select-none"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Grafik SWR terhadap frekuensi untuk antena omni seperempat gelombang"
      >
        {/* Band allocation shading */}
        {showBandShade && (
          <rect
            x={xOf(bandLo)}
            y={padT}
            width={Math.max(2, xOf(bandHi) - xOf(bandLo))}
            height={plotH}
            fill="#EFF6FF"
          />
        )}

        {/* Horizontal SWR grid */}
        {[1.0, 1.5, 2.0, 3.0, 4.0].map((val) => {
          const y = yOf(val);
          const isRef = val === 1.5 || val === 2.0;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke={val === 1.5 ? '#16A34A' : val === 2.0 ? '#D97706' : '#E2E8F0'}
                strokeWidth={isRef ? 1.1 : 1}
                strokeDasharray={isRef ? '4 4' : undefined}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#64748B"
                fontFamily="JetBrains Mono, monospace"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Vertical freq grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const f = fMin + (fMax - fMin) * t;
          const x = xOf(f);
          return (
            <g key={t}>
              <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#F1F5F9" strokeWidth="1" />
              <text
                x={x}
                y={h - 10}
                textAnchor="middle"
                fontSize="9.5"
                fill="#64748B"
                fontFamily="JetBrains Mono, monospace"
              >
                {f.toFixed(decimals)}
              </text>
            </g>
          );
        })}

        {/* SWR curve fill + line */}
        <path d={areaD} fill="#1D4ED8" fillOpacity="0.06" />
        <path d={pathD} fill="none" stroke="#1D4ED8" strokeWidth="2.2" strokeLinejoin="round" />

        {/* Center target marker */}
        <line
          x1={xOf(params.freqMhz)}
          y1={padT}
          x2={xOf(params.freqMhz)}
          y2={padT + plotH}
          stroke="#94A3B8"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <circle
          cx={xOf(params.freqMhz)}
          cy={yOf(result.swrAtCenter)}
          r={4.5}
          fill="#15803D"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />

        {/* Hover readout */}
        {hovered && (
          <g>
            <line
              x1={xOf(hovered.freqMhz)}
              y1={padT}
              x2={xOf(hovered.freqMhz)}
              y2={padT + plotH}
              stroke="#0F172A"
              strokeWidth="1"
              strokeOpacity="0.4"
            />
            <circle
              cx={xOf(hovered.freqMhz)}
              cy={yOf(hovered.swr)}
              r={4}
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
            <rect
              x={Math.min(w - 178, Math.max(padL + 4, xOf(hovered.freqMhz) + 10))}
              y={padT + 6}
              width={162}
              height={46}
              rx={5}
              fill="#0F172A"
              fillOpacity="0.93"
            />
            <text
              x={Math.min(w - 178, Math.max(padL + 4, xOf(hovered.freqMhz) + 10)) + 10}
              y={padT + 24}
              fontSize="10"
              fill="#FFFFFF"
              fontFamily="JetBrains Mono, monospace"
            >
              {hovered.freqMhz.toFixed(decimals)} MHz · SWR {hovered.swr.toFixed(2)}
            </text>
            <text
              x={Math.min(w - 178, Math.max(padL + 4, xOf(hovered.freqMhz) + 10)) + 10}
              y={padT + 40}
              fontSize="9.2"
              fill="#CBD5E1"
              fontFamily="JetBrains Mono, monospace"
            >
              Z: {hovered.rOhm.toFixed(0)} {hovered.xOhm >= 0 ? '+' : '−'} j{Math.abs(hovered.xOhm).toFixed(0)} Ω
            </text>
          </g>
        )}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>Garis hijau = SWR 1.5 (aman TX) · Garis kuning = SWR 2.0 (batas umum)</span>
        <span className="font-mono tabular-nums">Frekuensi tengah: {params.freqMhz.toFixed(decimals)} MHz</span>
      </div>
    </div>
  );
}

export function OmniRadiationPatterns({ result }: OmniRadiationAndSwrProps) {
  // Left: Vertical Elevation Pattern (0°..90° hemisphere mirrored)
  const elevW = 300;
  const elevH = 195;
  const ex = elevW / 2;
  const ey = elevH - 28;
  const eR = 135;

  const rightLobe = result.elevationPattern.map((p) => {
    const a = (p.elevDeg * Math.PI) / 180;
    const r = p.gainRel * eR;
    return `${(ex + Math.cos(a) * r).toFixed(1)},${(ey - Math.sin(a) * r).toFixed(1)}`;
  });
  const leftLobe = [...result.elevationPattern].reverse().map((p) => {
    const a = (p.elevDeg * Math.PI) / 180;
    const r = p.gainRel * eR;
    return `${(ex - Math.cos(a) * r).toFixed(1)},${(ey - Math.sin(a) * r).toFixed(1)}`;
  });
  const elevPath = `M ${rightLobe.join(' L ')} L ${leftLobe.join(' L ')} Z`;

  // Right: 360° Omnidirectional Azimuth Pattern
  const azSize = 195;
  const ax = azSize / 2;
  const ay = azSize / 2 + 4;
  const aR = 72;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">Pola Elevasi (Samping)</span>
          <span className="font-mono tabular-nums text-slate-500">
            Take-off ≈ {result.takeoffAngleDeg}°
          </span>
        </div>
        <svg viewBox={`0 0 ${elevW} ${elevH}`} className="w-full h-auto max-h-[205px]">
          {[0.33, 0.66, 1.0].map((s) => (
            <path
              key={s}
              d={`M ${ex - eR * s} ${ey} A ${eR * s} ${eR * s} 0 0 1 ${ex + eR * s} ${ey}`}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          ))}
          <line x1={ex - eR - 10} y1={ey} x2={ex + eR + 10} y2={ey} stroke="#94A3B8" strokeWidth="1.1" />
          <line x1={ex} y1={ey} x2={ex} y2={ey - eR - 6} stroke="#CBD5E1" strokeDasharray="3 3" />
          {[30, 60].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <g key={deg}>
                <line x1={ex} y1={ey} x2={ex + Math.cos(rad) * eR} y2={ey - Math.sin(rad) * eR} stroke="#F1F5F9" />
                <line x1={ex} y1={ey} x2={ex - Math.cos(rad) * eR} y2={ey - Math.sin(rad) * eR} stroke="#F1F5F9" />
              </g>
            );
          })}
          <path d={elevPath} fill="#1D4ED8" fillOpacity="0.16" stroke="#1D4ED8" strokeWidth="2" />
          <text x={ex} y={ey + 16} textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">
            Gain puncak ≈ {result.estimatedGainDbi.toFixed(1)} dBi (tinggi {result.params.mountHeightM} m)
          </text>
        </svg>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">Pola Azimut 360° (Omni)</span>
          <span className="font-mono tabular-nums text-emerald-700 font-medium">
            Merata ke segala arah
          </span>
        </div>
        <svg viewBox={`0 0 ${azSize} ${azSize}`} className="w-full h-auto max-h-[205px] mx-auto">
          {[0.33, 0.66, 1.0].map((s) => (
            <circle key={s} cx={ax} cy={ay} r={aR * s} fill="none" stroke="#E2E8F0" strokeWidth="1" />
          ))}
          <line x1={ax - aR - 8} y1={ay} x2={ax + aR + 8} y2={ay} stroke="#CBD5E1" strokeDasharray="3 3" />
          <line x1={ax} y1={ay - aR - 8} x2={ax} y2={ay + aR + 8} stroke="#CBD5E1" strokeDasharray="3 3" />
          <circle cx={ax} cy={ay} r={aR * 0.94} fill="#1D4ED8" fillOpacity="0.14" stroke="#1D4ED8" strokeWidth="2.1" />
          <circle cx={ax} cy={ay} r={3} fill="#0F172A" />
          <text x={ax} y={ay - aR - 11} textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">0° (U)</text>
          <text x={ax + aR + 12} y={ay + 3.5} textAnchor="start" fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">90°</text>
          <text x={ax} y={ay + aR + 17} textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">180°</text>
          <text x={ax - aR - 12} y={ay + 3.5} textAnchor="end" fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">270°</text>
        </svg>
      </div>
    </div>
  );
}
