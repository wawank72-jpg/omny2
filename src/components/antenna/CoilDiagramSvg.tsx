import { AntennaParams, AntennaResult, analyzeAntenna } from '../../lib/antennaPhysics';

interface CoilDiagramSvgProps {
  result: AntennaResult;
  baseParams: AntennaParams;
}

export function CoilDiagramSvg({ result, baseParams }: CoilDiagramSvgProps) {
  const { params, coil } = result;

  // Compute exact reference taps on the same physical coil former for 80m, 40m, and 30m
  const tap80 = analyzeAntenna({ ...baseParams, bandId: '80m', freqMhz: 3.6 });
  const tap40 = analyzeAntenna({ ...baseParams, bandId: '40m', freqMhz: 7.07 });

  const displayTurns = coil.turns > 0 ? coil.turns : tap40.coil.turns;
  const maxTurnsForScale = Math.max(tap80.coil.turns, displayTurns, 16);
  const shownTurns = Math.min(28, Math.max(10, Math.round(displayTurns)));

  const svgW = 540;
  const svgH = 260;
  const bodyX = 95;
  const bodyW = 330;
  const bodyY = 82;
  const bodyH = 92;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-800">
          Gambar Kerja Loading Coil (Kawat Tembaga Ø{params.wireDiaMm} mm · Koker Ø{params.formerDiaMm} mm)
        </span>
        <span className="font-mono text-slate-500 tabular-nums">
          {coil.isBypassed
            ? 'Mode Bypass (30m ¼λ)'
            : coil.needsSeriesCap
              ? `Kapasitor Seri ${Math.round(coil.seriesCapPf)} pF`
              : `${coil.requiredUh.toFixed(2)} µH · ${coil.turns} Lilit`}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto"
          role="img"
          aria-label="Detail konstruksi lilitan loading coil dan posisi tap multi-band"
        >
          <defs>
            <linearGradient id="coil-former-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="28%" stopColor="#F8FAFC" />
              <stop offset="72%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <linearGradient id="copper-wire-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>

          {/* Left flange / mount stud */}
          <rect x={bodyX - 18} y={bodyY - 12} width={18} height={bodyH + 24} rx={3} fill="#334155" />
          <rect x={bodyX - 42} y={bodyY + bodyH / 2 - 7} width={24} height={14} fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <text x={bodyX - 50} y={bodyY + bodyH / 2 - 12} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">
            Dari Bawah
          </text>
          <text x={bodyX - 50} y={bodyY + bodyH / 2 + 2} textAnchor="end" className="fill-slate-900 text-[9.5px] font-mono font-semibold">
            L1 ({result.effectiveCoilPosM.toFixed(2)} m)
          </text>

          {/* Right flange / upper whip stud */}
          <rect x={bodyX + bodyW} y={bodyY - 12} width={18} height={bodyH + 24} rx={3} fill="#334155" />
          <rect x={bodyX + bodyW + 18} y={bodyY + bodyH / 2 - 7} width={24} height={14} fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <text x={bodyX + bodyW + 50} y={bodyY + bodyH / 2 - 12} textAnchor="start" className="fill-slate-600 text-[9.5px] font-mono">
            Ke Atas
          </text>
          <text x={bodyX + bodyW + 50} y={bodyY + bodyH / 2 + 2} textAnchor="start" className="fill-slate-900 text-[9.5px] font-mono font-semibold">
            L2 ({(params.heightM - result.effectiveCoilPosM).toFixed(2)} m)
          </text>

          {/* PVC / Acrylic / PTFE Former Cylinder */}
          <rect x={bodyX} y={bodyY} width={bodyW} height={bodyH} fill="url(#coil-former-grad)" stroke="#64748B" strokeWidth="1.2" />

          {/* Copper Turns */}
          {Array.from({ length: shownTurns }).map((_, i) => {
            const x = bodyX + 18 + ((bodyW - 36) * i) / Math.max(1, shownTurns - 1);
            const active = coil.turns > 0 && !coil.isBypassed;
            return (
              <path
                key={i}
                d={`M ${x} ${bodyY - 4} C ${x + 5} ${bodyY + 22}, ${x + 5} ${bodyY + bodyH - 22}, ${x + 8} ${bodyY + bodyH + 4}`}
                fill="none"
                stroke={active ? 'url(#copper-wire-grad)' : '#94A3B8'}
                strokeWidth={Math.max(3, Math.min(6, params.wireDiaMm * 1.9))}
                strokeLinecap="round"
                opacity={active ? 1 : 0.45}
              />
            );
          })}

          {/* Bypass jumper bar shown when 30m or >quarter-wave */}
          {(coil.isBypassed || coil.needsSeriesCap) && (
            <g>
              <path
                d={`M ${bodyX - 8} ${bodyY - 16} L ${bodyX - 8} ${bodyY - 30} L ${bodyX + bodyW + 8} ${bodyY - 30} L ${bodyX + bodyW + 8} ${bodyY - 16}`}
                fill="none"
                stroke="#059669"
                strokeWidth="3"
              />
              <text x={bodyX + bodyW / 2} y={bodyY - 36} textAnchor="middle" className="fill-emerald-700 text-[10px] font-mono font-semibold">
                JUMPER BYPASS AKTIF (Koil Di-short)
              </text>
            </g>
          )}

          {/* Top Dimension Line: Winding Length */}
          {!coil.isBypassed && !coil.needsSeriesCap && (
            <g>
              <line x1={bodyX + 16} y1={42} x2={bodyX + bodyW - 16} y2={42} stroke="#334155" strokeWidth="1" />
              <line x1={bodyX + 16} y1={36} x2={bodyX + 16} y2={48} stroke="#334155" strokeWidth="1" />
              <line x1={bodyX + bodyW - 16} y1={36} x2={bodyX + bodyW - 16} y2={48} stroke="#334155" strokeWidth="1" />
              <text x={bodyX + bodyW / 2} y={32} textAnchor="middle" className="fill-slate-900 text-[9.8px] font-mono font-semibold tabular-nums">
                Gulungan {(coil.turns > 0 ? coil.windingLengthCm : tap40.coil.windingLengthCm).toFixed(1)} cm · Pitch {params.turnPitchMm.toFixed(1)} mm (celah {Math.max(0, params.turnPitchMm - params.wireDiaMm).toFixed(1)} mm)
              </text>
            </g>
          )}

          {/* Diameter callout */}
          <line x1={bodyX + 6} y1={bodyY + 8} x2={bodyX + 6} y2={bodyY + bodyH - 8} stroke="#2563EB" strokeWidth="0.9" strokeDasharray="3 2" />
          <text x={bodyX + 12} y={bodyY + 22} className="fill-blue-700 text-[9.5px] font-mono font-semibold tabular-nums">
            Ø {params.formerDiaMm} mm
          </text>

          {/* Reference Tap Callouts below cylinder (strictly separated left/right) */}
          <g>
            {/* 40m tap pin */}
            <circle cx={bodyX + bodyW * 0.24} cy={bodyY + bodyH + 14} r={4.5} fill="#2563EB" />
            <line x1={bodyX + bodyW * 0.24} y1={bodyY + bodyH + 4} x2={bodyX + bodyW * 0.24} y2={bodyY + bodyH + 14} stroke="#2563EB" strokeWidth="1.4" />
            <text x={bodyX + bodyW * 0.24} y={bodyY + bodyH + 31} textAnchor="start" dx={-18} className="fill-blue-700 text-[9.5px] font-mono font-semibold tabular-nums">
              TAP 40m: {tap40.coil.turns}T ({tap40.coil.requiredUh.toFixed(1)} µH)
            </text>

            {/* 80m full coil pin */}
            <circle cx={bodyX + bodyW - 18} cy={bodyY + bodyH + 14} r={4.5} fill="#B45309" />
            <line x1={bodyX + bodyW - 18} y1={bodyY + bodyH + 4} x2={bodyX + bodyW - 18} y2={bodyY + bodyH + 14} stroke="#B45309" strokeWidth="1.4" />
            <text x={bodyX + bodyW - 18} y={bodyY + bodyH + 31} textAnchor="end" dx={16} className="fill-amber-800 text-[9.5px] font-mono font-semibold tabular-nums">
              TAP 80m: {tap80.coil.turns}T ({tap80.coil.requiredUh.toFixed(1)} µH)
            </text>
          </g>

          {/* Bottom Summary Bar */}
          <line x1={28} y1={224} x2={512} y2={224} stroke="#E2E8F0" strokeWidth="1" />
          <text x={svgW / 2} y={242} textAnchor="middle" className="fill-slate-600 text-[9.8px] font-mono tabular-nums">
            Kawat potong: <tspan className="fill-slate-900 font-semibold">{Math.max(tap40.coil.wireLengthM, coil.wireLengthM).toFixed(2)} m</tspan>
            {'  ·  '}SRF aktif: <tspan className={coil.srfSafe ? 'fill-emerald-700 font-semibold' : 'fill-rose-700 font-semibold'}>{coil.turns > 0 ? `${coil.srfMhz.toFixed(1)} MHz` : '—'}</tspan>
            {'  ·  '}Suhu +{Math.round(coil.tempRiseC)}°C @{params.txPowerW}W {params.dutyMode.toUpperCase()}
          </text>
        </svg>
      </div>

      {/* Multi-tap reference strip */}
      <div className="grid grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
        <div>
          <div className="text-slate-500">Tap 80m (3.60 MHz)</div>
          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
            {tap80.coil.turns} lilit · {tap80.coil.requiredUh.toFixed(1)} µH
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
            Gulungan {tap80.coil.windingLengthCm.toFixed(1)} cm · {tap80.coil.wireLengthM.toFixed(1)} m kawat
          </div>
        </div>
        <div>
          <div className="text-slate-500">Tap 40m (7.07 MHz)</div>
          <div className="font-mono font-semibold text-blue-700 tabular-nums mt-0.5">
            {tap40.coil.turns} lilit · {tap40.coil.requiredUh.toFixed(2)} µH
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
            Gulungan {tap40.coil.windingLengthCm.toFixed(1)} cm · Q ≈ {Math.round(tap40.coil.qUnloaded)}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Skala Aktif ({result.band.label})</div>
          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
            {coil.isBypassed
              ? '0 lilit (Bypass)'
              : coil.needsSeriesCap
                ? `Seri ${Math.round(coil.seriesCapPf)} pF`
                : `${coil.turns} / ${maxTurnsForScale} lilit`}
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
            Rugi AC: {coil.coilLossW.toFixed(1)} W · {Math.round(coil.peakVoltageV)} Vpk
          </div>
        </div>
      </div>
    </div>
  );
}
