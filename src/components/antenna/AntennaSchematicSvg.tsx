import { useState } from 'react';
import { AntennaResult } from '../../lib/antennaPhysics';

interface AntennaSchematicSvgProps {
  result: AntennaResult;
}

export function AntennaSchematicSvg({ result }: AntennaSchematicSvgProps) {
  const { params, coil, unun } = result;
  const [showCurrent, setShowCurrent] = useState(true);
  const [showVoltage, setShowVoltage] = useState(true);
  const [probeZ, setProbeZ] = useState<number | null>(null);

  // Spacious 700×452 blueprint SVG coordinate system (prevents any label collision)
  const svgW = 700;
  const svgH = 452;
  const mastX = 252;
  const groundY = 406;
  const maxMastPx = 292;
  const pxPerM = maxMastPx / Math.max(4, params.heightM);
  const mountLiftPx = Math.min(48, Math.max(20, params.mountHeightM * 14));
  const feedY = groundY - mountLiftPx;
  const topY = feedY - params.heightM * pxPerM;
  const coilCenterY = feedY - result.effectiveCoilPosM * pxPerM;
  const coilHalfH = coil.turns > 0 ? Math.min(28, Math.max(15, coil.windingLengthCm * 0.9)) : 8;
  const coilTopY = Math.max(topY + 10, coilCenterY - coilHalfH);
  const coilBotY = Math.min(feedY - 12, coilCenterY + coilHalfH);

  // 4 Radials side projection
  const radScalePx = Math.max(54, Math.min(82, (params.radialLengthCm / 100) * pxPerM * 1.35));
  const radAngleRad = (params.radialAngleDeg * Math.PI) / 180;
  const radDx = Math.cos(radAngleRad) * radScalePx;
  const radDy = Math.sin(radAngleRad) * radScalePx;

  // Standing wave current I(z) and voltage V(z) curves along radiator (reflects top-hat current lift!)
  const hatRatio = Math.min(0.42, (result.topHatEquivM || 0) / Math.max(2, params.heightM + (result.topHatEquivM || 0)));
  const buildWavePath = (kind: 'current' | 'voltage') => {
    const pts: string[] = [];
    const steps = 64;
    const maxAmp = 50;
    const effRad = (result.electricalDeg * Math.PI) / 180;
    const isShort = result.electricalDeg < 88.5;
    for (let i = 0; i <= steps; i++) {
      const z = (i / steps) * params.heightM;
      const frac = z / params.heightM;
      const y = feedY - z * pxPerM;
      let amp = 0;
      if (kind === 'current') {
        if (isShort) {
          if (z <= result.effectiveCoilPosM) {
            amp = 1 - (0.24 - hatRatio * 0.25) * (z / Math.max(0.2, result.effectiveCoilPosM));
          } else {
            const upperFrac = (z - result.effectiveCoilPosM) / Math.max(0.2, params.heightM - result.effectiveCoilPosM);
            const tipFloor = hatRatio * 0.85;
            amp = (0.76 + hatRatio * 0.14) * (1 - upperFrac * (1 - tipFloor));
          }
        } else {
          amp = Math.abs(Math.sin(effRad * (1 - frac * (1 - hatRatio * 0.35))));
        }
      } else {
        if (isShort) {
          if (z <= result.effectiveCoilPosM) {
            amp = 0.12 + 0.16 * (z / Math.max(0.2, result.effectiveCoilPosM));
          } else {
            const upperFrac = (z - result.effectiveCoilPosM) / Math.max(0.2, params.heightM - result.effectiveCoilPosM);
            amp = 0.52 + 0.48 * upperFrac;
          }
        } else {
          amp = Math.abs(Math.cos(effRad * (1 - frac * (1 - hatRatio * 0.35))));
        }
      }
      const x = mastX + (kind === 'current' ? amp * maxAmp : -amp * maxAmp);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const drawTurns = coil.turns > 0 ? Math.min(18, Math.max(5, Math.round(coil.turns * 0.65))) : 0;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * svgW;
    const ySvg = ((e.clientY - rect.top) / rect.height) * svgH;
    if (xSvg <= 480 && ySvg >= topY && ySvg <= feedY) {
      const z = (feedY - ySvg) / pxPerM;
      setProbeZ(Math.max(0, Math.min(params.heightM, z)));
    } else {
      setProbeZ(null);
    }
  };

  const getProbeValues = (z: number) => {
    const frac = z / params.heightM;
    const effRad = (result.electricalDeg * Math.PI) / 180;
    const isShort = result.electricalDeg < 88.5;
    let iRel = 0;
    let vRel = 0;
    if (isShort) {
      if (z <= result.effectiveCoilPosM) {
        iRel = 1 - (0.24 - hatRatio * 0.25) * (z / Math.max(0.2, result.effectiveCoilPosM));
        vRel = 0.12 + 0.16 * (z / Math.max(0.2, result.effectiveCoilPosM));
      } else {
        const uf = (z - result.effectiveCoilPosM) / Math.max(0.2, params.heightM - result.effectiveCoilPosM);
        const tipFloor = hatRatio * 0.85;
        iRel = (0.76 + hatRatio * 0.14) * (1 - uf * (1 - tipFloor));
        vRel = 0.52 + 0.48 * uf;
      }
    } else {
      iRel = Math.abs(Math.sin(effRad * (1 - frac * (1 - hatRatio * 0.35))));
      vRel = Math.abs(Math.cos(effRad * (1 - frac * (1 - hatRatio * 0.35))));
    }
    return { iRel, vRel };
  };

  const probe = probeZ !== null ? getProbeValues(probeZ) : null;

  // Right inset column (x: 496..682, width: 186)
  const insetX = 496;
  const insetW = 186;
  const insetCx = insetX + insetW / 2; // 589
  const radCenterY = 128;
  const radOuterR = 54;

  // Safe non-overlapping callout box X position to the right of the mast
  const calloutX = mastX + 62;
  const calloutW = 172;
  const calloutCy = Math.max(66, Math.min(feedY - 46, (coilTopY + coilBotY) / 2));

  // Safe positions for L1 and L2 labels
  const l1MidY = (coilBotY + feedY) / 2 + 3;
  const l2MidY = (topY + coilTopY) / 2 + 3;
  const showL1Label = feedY - coilBotY >= 24;
  const showL2Label = coilTopY - topY >= 24;

  // Safe hover tooltip placement (never covers coil callout)
  const probeY = probeZ !== null ? feedY - probeZ * pxPerM : 0;
  const probeBoxY =
    Math.abs(probeY - calloutCy) < 48
      ? Math.max(40, Math.min(feedY - 96, calloutCy - 68))
      : Math.max(40, Math.min(feedY - 46, probeY - 42));

  return (
    <div className="space-y-3">
      {/* Toolbar inside viewport */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 text-slate-500">
          <span className="font-medium text-slate-800">
            Skematik Elevasi {params.heightM.toFixed(1)} m &amp; Distribusi Arus RF
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {result.band.label} ({params.freqMhz.toFixed(3)} MHz)
          </span>
        </div>
        <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md no-print">
          <button
            type="button"
            onClick={() => setShowCurrent((v) => !v)}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showCurrent ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Arus I(z)
          </button>
          <button
            type="button"
            onClick={() => setShowVoltage((v) => !v)}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showVoltage ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tegangan V(z)
          </button>
        </div>
      </div>

      <div className="relative bg-white border border-slate-200 rounded-lg overflow-hidden">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto max-h-[480px] cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbeZ(null)}
          role="img"
          aria-label={`Skematik elevasi antena vertikal ${params.heightM.toFixed(1)} meter dengan loading coil, UNUN, dan ${params.radialCount} radial ${params.radialLengthCm} cm`}
        >
          <defs>
            <pattern id="bp-grid-sm" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#F1F5F9" strokeWidth="0.7" />
            </pattern>
            <pattern id="bp-grid-lg" width="80" height="80" patternUnits="userSpaceOnUse">
              <rect width="80" height="80" fill="url(#bp-grid-sm)" />
              <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#E2E8F0" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width={svgW} height={svgH} fill="url(#bp-grid-lg)" />

          {/* Top-left Legend */}
          <line x1={22} y1={24} x2={42} y2={24} stroke="#2563EB" strokeWidth="2.2" />
          <text x={48} y={27.5} className="fill-slate-700 text-[10.5px] font-medium">
            Distribusi Arus I(z)
          </text>
          <line x1={164} y1={24} x2={184} y2={24} stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
          <text x={190} y={27.5} className="fill-slate-700 text-[10.5px] font-medium">
            Tegangan V(z)
          </text>

          {/* Ground plane hatching */}
          <line x1={18} y1={groundY} x2={474} y2={groundY} stroke="#334155" strokeWidth="1.6" />
          {Array.from({ length: 24 }).map((_, i) => {
            const gx = 24 + i * 19;
            return (
              <line
                key={i}
                x1={gx}
                y1={groundY}
                x2={gx - 9}
                y2={groundY + 11}
                stroke="#94A3B8"
                strokeWidth="1"
              />
            );
          })}
          <text x={22} y={groundY + 28} className="fill-slate-500 text-[10px] font-mono">
            TANAH / ATAP ({params.soil.toUpperCase()}) · MOUNT +{params.mountHeightM.toFixed(1)} m
          </text>

          {/* Mounting mast pipe below feedpoint */}
          <rect
            x={mastX - 4}
            y={feedY + 8}
            width={8}
            height={Math.max(4, groundY - feedY - 8)}
            fill="#CBD5E1"
            stroke="#64748B"
            strokeWidth="1"
          />

          {/* Outer Dimension Line: Total Height H (well separated on far left at x=42) */}
          <line x1={42} y1={topY} x2={42} y2={feedY} stroke="#334155" strokeWidth="1.1" />
          <line x1={36} y1={topY} x2={48} y2={topY} stroke="#334155" strokeWidth="1.1" />
          <line x1={36} y1={feedY} x2={48} y2={feedY} stroke="#334155" strokeWidth="1.1" />
          <line x1={48} y1={topY} x2={mastX - 10} y2={topY} stroke="#CBD5E1" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={48} y1={feedY} x2={mastX - 24} y2={feedY} stroke="#CBD5E1" strokeWidth="0.8" strokeDasharray="3 3" />
          <text
            x={26}
            y={(topY + feedY) / 2}
            textAnchor="middle"
            transform={`rotate(-90 26 ${(topY + feedY) / 2})`}
            className="fill-slate-800 text-[10.5px] font-mono font-semibold"
          >
            H = {params.heightM.toFixed(1)} m ({result.electricalDeg.toFixed(0)}° listrik)
          </text>

          {/* Inner Dimension Line: L1 (lower section) at x=128 — zero collision with H */}
          <line x1={128} y1={coilBotY} x2={128} y2={feedY} stroke="#2563EB" strokeWidth="1" />
          <line x1={123} y1={coilBotY} x2={133} y2={coilBotY} stroke="#2563EB" strokeWidth="1" />
          <line x1={123} y1={feedY} x2={133} y2={feedY} stroke="#2563EB" strokeWidth="1" />
          {showL1Label && (
            <text
              x={118}
              y={l1MidY}
              textAnchor="end"
              className="fill-blue-700 text-[10px] font-mono font-semibold tabular-nums"
            >
              L1 {result.effectiveCoilPosM.toFixed(2)} m
            </text>
          )}

          {/* Inner Dimension Line: L2 (upper section) at x=128 — zero collision with H */}
          <line x1={128} y1={topY} x2={128} y2={coilTopY} stroke="#2563EB" strokeWidth="1" />
          <line x1={123} y1={topY} x2={133} y2={topY} stroke="#2563EB" strokeWidth="1" />
          <line x1={123} y1={coilTopY} x2={133} y2={coilTopY} stroke="#2563EB" strokeWidth="1" />
          {showL2Label && (
            <text
              x={118}
              y={l2MidY}
              textAnchor="end"
              className="fill-blue-700 text-[10px] font-mono font-semibold tabular-nums"
            >
              L2 {(params.heightM - result.effectiveCoilPosM).toFixed(2)} m
            </text>
          )}

          {/* Standing Wave Curves */}
          {showCurrent && (
            <path
              d={buildWavePath('current')}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
          )}
          {showVoltage && (
            <path
              d={buildWavePath('voltage')}
              fill="none"
              stroke="#D97706"
              strokeWidth="1.9"
              strokeDasharray="4 3"
              strokeOpacity="0.9"
            />
          )}

          {/* Tapered Vertical Aluminum Radiator */}
          <rect
            x={mastX - 4.5}
            y={coilBotY}
            width={9}
            height={Math.max(4, feedY - coilBotY)}
            fill="#E2E8F0"
            stroke="#334155"
            strokeWidth="1.2"
          />
          <polygon
            points={`${mastX - 3.6},${coilTopY} ${mastX + 3.6},${coilTopY} ${mastX + 1.6},${topY} ${mastX - 1.6},${topY}`}
            fill="#E2E8F0"
            stroke="#334155"
            strokeWidth="1.2"
          />
          <circle cx={mastX} cy={topY} r={3.5} fill="#475569" />

          {/* Optional Capacitive Top-Hat (4-Spoke + Perimeter Ring) */}
          {params.topHatDiaCm > 0 && (() => {
            const hatHalfW = Math.min(54, Math.max(26, (params.topHatDiaCm / 160) * 46));
            return (
              <g>
                <line x1={mastX - hatHalfW} y1={topY} x2={mastX + hatHalfW} y2={topY} stroke="#0F172A" strokeWidth="2.2" />
                <ellipse
                  cx={mastX}
                  cy={topY}
                  rx={hatHalfW}
                  ry={6.5}
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                />
                <circle cx={mastX - hatHalfW} cy={topY} r={2.6} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
                <circle cx={mastX + hatHalfW} cy={topY} r={2.6} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
                <line x1={mastX + hatHalfW + 3} y1={topY} x2={calloutX} y2={Math.max(46, topY - 4)} stroke="#1D4ED8" strokeWidth="0.9" strokeDasharray="2 2" />
                <text
                  x={calloutX + 4}
                  y={Math.max(49, topY - 1)}
                  className="fill-blue-800 text-[9.5px] font-mono font-semibold tabular-nums"
                >
                  Top-Hat Ø{params.topHatDiaCm} cm (+{result.topHatEquivM.toFixed(2)} m)
                </text>
              </g>
            );
          })()}

          {/* Loading Coil / Series Cap / Bypass Assembly */}
          {coil.turns > 0 ? (
            <g>
              <rect
                x={mastX - 13}
                y={coilTopY}
                width={26}
                height={Math.max(18, coilBotY - coilTopY)}
                rx={2}
                fill="#F8FAFC"
                stroke="#475569"
                strokeWidth="1.2"
              />
              {Array.from({ length: drawTurns }).map((_, i) => {
                const bodyH = Math.max(18, coilBotY - coilTopY);
                const y = coilTopY + 3 + ((bodyH - 6) * i) / Math.max(1, drawTurns - 1);
                return (
                  <line
                    key={i}
                    x1={mastX - 15}
                    y1={y}
                    x2={mastX + 15}
                    y2={y + 1.8}
                    stroke="#B45309"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Non-overlapping bordered callout card inside corridor */}
              <line
                x1={mastX + 16}
                y1={(coilTopY + coilBotY) / 2}
                x2={calloutX}
                y2={calloutCy}
                stroke="#B45309"
                strokeWidth="1.1"
              />
              <rect
                x={calloutX}
                y={calloutCy - 26}
                width={calloutW}
                height={52}
                rx={5}
                fill="#FFFBEB"
                stroke="#F59E0B"
                strokeWidth="1"
              />
              <text x={calloutX + 9} y={calloutCy - 10} className="fill-slate-900 text-[10px] font-semibold">
                Loading Coil · {coil.turns} lilit
              </text>
              <text x={calloutX + 9} y={calloutCy + 4} className="fill-amber-900 text-[9.5px] font-mono tabular-nums">
                {coil.requiredUh.toFixed(2)} µH · Ø{params.formerDiaMm} mm · Q≈{Math.round(coil.qUnloaded)}
              </text>
              <text x={calloutX + 9} y={calloutCy + 17} className="fill-slate-600 text-[9px] font-mono tabular-nums">
                Vpk≈{Math.round(coil.peakVoltageV)} V · I={coil.coilCurrentA.toFixed(2)} A
              </text>
            </g>
          ) : coil.seriesCapPf > 0 ? (
            <g>
              <line x1={mastX} y1={coilTopY} x2={mastX} y2={coilBotY} stroke="#334155" strokeWidth="2.4" />
              <rect x={mastX - 10} y={feedY - 30} width={20} height={18} fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.2" rx={2} />
              <line x1={mastX - 6} y1={feedY - 23} x2={mastX + 6} y2={feedY - 23} stroke="#2563EB" strokeWidth="1.8" />
              <line x1={mastX - 6} y1={feedY - 19} x2={mastX + 6} y2={feedY - 19} stroke="#2563EB" strokeWidth="1.8" />
              <line x1={mastX + 12} y1={feedY - 21} x2={calloutX} y2={feedY - 36} stroke="#2563EB" strokeWidth="1.1" />
              <rect
                x={calloutX}
                y={feedY - 56}
                width={calloutW}
                height={40}
                rx={5}
                fill="#EFF6FF"
                stroke="#60A5FA"
                strokeWidth="1"
              />
              <text x={calloutX + 9} y={feedY - 39} className="fill-slate-900 text-[10px] font-semibold">
                Kapasitor Seri (Bypass Koil)
              </text>
              <text x={calloutX + 9} y={feedY - 25} className="fill-blue-800 text-[9.5px] font-mono tabular-nums">
                C = {Math.round(coil.seriesCapPf)} pF · ≥ {Math.max(3, Math.ceil((coil.peakVoltageV * 1.5) / 1000))} kV
              </text>
            </g>
          ) : (
            <g>
              <line x1={mastX} y1={coilTopY} x2={mastX} y2={coilBotY} stroke="#059669" strokeWidth="3" />
              <line x1={mastX + 12} y1={calloutCy} x2={calloutX} y2={calloutCy} stroke="#059669" strokeWidth="1.1" />
              <rect
                x={calloutX}
                y={calloutCy - 20}
                width={calloutW}
                height={40}
                rx={5}
                fill="#ECFDF5"
                stroke="#34D399"
                strokeWidth="1"
              />
              <text x={calloutX + 9} y={calloutCy - 4} className="fill-slate-900 text-[10px] font-semibold">
                Koil Bypass (¼λ Alami)
              </text>
              <text x={calloutX + 9} y={calloutCy + 10} className="fill-emerald-800 text-[9.5px] font-mono">
                Klip pendek aktif pada {result.band.label}
              </text>
            </g>
          )}

          {/* 4 Radials (Max 125 cm each) */}
          <line x1={mastX} y1={feedY + 3} x2={mastX - radDx} y2={feedY + 3 + radDy} stroke="#475569" strokeWidth="2.2" />
          <line x1={mastX} y1={feedY + 3} x2={mastX + radDx} y2={feedY + 3 + radDy} stroke="#475569" strokeWidth="2.2" />
          <line x1={mastX} y1={feedY + 3} x2={mastX - radDx * 0.4} y2={feedY + 10 + radDy * 0.72} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 2" />
          <line x1={mastX} y1={feedY + 3} x2={mastX + radDx * 0.4} y2={feedY + 10 + radDy * 0.72} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 2" />
          <circle cx={mastX - radDx} cy={feedY + 3 + radDy} r={3} fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
          <circle cx={mastX + radDx} cy={feedY + 3 + radDy} r={3} fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />

          {/* Radial length callout placed cleanly above right radial tip */}
          <text
            x={mastX + radDx + 8}
            y={feedY + radDy - 4}
            className="fill-slate-700 text-[9.5px] font-mono font-medium tabular-nums"
          >
            {params.radialCount}× {params.radialLengthCm} cm ({params.radialAngleDeg}°)
          </text>

          {/* Feedpoint UNUN Box */}
          <rect x={mastX - 18} y={feedY - 6} width={36} height={20} rx={3} fill="#0F172A" />
          <text x={mastX} y={feedY + 7} textAnchor="middle" className="fill-white text-[9px] font-mono font-bold">
            {unun.ratio}:1
          </text>

          {/* Feedline Coax + 1:1 Choke Balun (well spaced above ground hatching) */}
          <path
            d={`M ${mastX + 18} ${feedY + 10} C ${mastX + 34} ${feedY + 26}, ${mastX + 42} ${groundY - 12}, ${mastX + 86} ${groundY - 12}`}
            fill="none"
            stroke="#1E293B"
            strokeWidth="2.4"
          />
          <rect
            x={mastX + 62}
            y={groundY - 21}
            width={44}
            height={17}
            rx={3}
            fill="#FFFFFF"
            stroke="#2563EB"
            strokeWidth="1.3"
          />
          <text
            x={mastX + 84}
            y={groundY - 9.5}
            textAnchor="middle"
            className="fill-blue-700 text-[8.5px] font-mono font-bold"
          >
            CHOKE
          </text>
          <text x={mastX + 114} y={groundY - 9} className="fill-slate-700 text-[9.5px] font-mono">
            50 Ω → TRX {params.txPowerW} W
          </text>

          {/* Shunt Match / Hairpin indicator if active */}
          {result.useBaseMatch && (
            <g>
              <rect
                x={mastX - 118}
                y={feedY - 26}
                width={94}
                height={18}
                rx={3}
                fill="#EFF6FF"
                stroke="#BFDBFE"
                strokeWidth="0.9"
              />
              <text
                x={mastX - 71}
                y={feedY - 14}
                textAnchor="middle"
                className="fill-blue-800 text-[9px] font-mono font-medium"
              >
                {result.shuntMatchNh > 0
                  ? `+ Shunt L ${Math.round(result.shuntMatchNh)} nH`
                  : `+ Shunt C ${Math.round(result.shuntCapPf)} pF`}
              </text>
            </g>
          )}

          {/* Hover height probe */}
          {probeZ !== null && probe && (
            <g pointerEvents="none">
              <line x1={128} y1={probeY} x2={474} y2={probeY} stroke="#0F172A" strokeWidth="0.9" strokeDasharray="3 2" />
              <rect x={calloutX} y={probeBoxY} width={132} height={38} rx={4} fill="#0F172A" fillOpacity="0.93" />
              <text x={calloutX + 9} y={probeBoxY + 15} className="fill-white text-[10px] font-mono font-semibold tabular-nums">
                Tinggi z = {probeZ.toFixed(2)} m
              </text>
              <text x={calloutX + 9} y={probeBoxY + 29} className="fill-slate-200 text-[9.2px] font-mono tabular-nums">
                I={Math.round(probe.iRel * 100)}% · V={Math.round(probe.vRel * 100)}%
              </text>
            </g>
          )}

          {/* Right Inset Box 1: Top-down Dynamic Radial Polar Layout (wider 186px) */}
          <rect x={insetX} y={18} width={insetW} height={214} rx={8} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <text x={insetCx} y={38} textAnchor="middle" className="fill-slate-900 text-[10.5px] font-semibold">
            Tampak Atas {params.radialCount} Radial
          </text>
          <text x={insetCx} y={52} textAnchor="middle" className="fill-slate-500 text-[9px] font-mono tabular-nums">
            Sudut {(360 / Math.max(1, params.radialCount)).toFixed(0)}° · R {params.radialLengthCm} cm
          </text>

          <circle cx={insetCx} cy={radCenterY} r={radOuterR} fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 3" />
          <circle cx={insetCx} cy={radCenterY} r={radOuterR * 0.5} fill="none" stroke="#E2E8F0" strokeWidth="0.8" />
          {Array.from({ length: Math.max(4, params.radialCount) }).map((_, idx) => {
            const deg = (360 / Math.max(4, params.radialCount)) * idx;
            const scaleMax = Math.max(125, params.radialLengthCm);
            const len = Math.max(18, (params.radialLengthCm / scaleMax) * radOuterR);
            const r = (deg * Math.PI) / 180;
            const x2 = insetCx + Math.cos(r) * len;
            const y2 = radCenterY + Math.sin(r) * len;
            return (
              <g key={idx}>
                <line x1={insetCx} y1={radCenterY} x2={x2} y2={y2} stroke="#1D4ED8" strokeWidth={params.radialCount > 8 ? 1.5 : 2.2} strokeLinecap="round" />
                <circle cx={x2} cy={y2} r={params.radialCount > 8 ? 1.9 : 2.6} fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.1" />
              </g>
            );
          })}
          <circle cx={insetCx} cy={radCenterY} r={6} fill="#0F172A" />
          <text x={insetCx} y={radCenterY - radOuterR - 5} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
            U (0°)
          </text>
          <text x={insetCx + radOuterR + 5} y={radCenterY + 3} textAnchor="start" className="fill-slate-500 text-[8.5px] font-mono">
            T
          </text>
          <text x={insetCx} y={radCenterY + radOuterR + 12} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
            S (180°)
          </text>
          <text x={insetCx - radOuterR - 5} y={radCenterY + 3} textAnchor="end" className="fill-slate-500 text-[8.5px] font-mono">
            B
          </text>
          <text x={insetCx} y={216} textAnchor="middle" className="fill-slate-700 text-[9.5px] font-mono tabular-nums">
            {params.radialLengthCm} cm = {result.radialElectricalDeg.toFixed(1)}° listrik
          </text>

          {/* Right Inset Box 2: Power Budget Breakdown (wider 186px) */}
          <rect x={insetX} y={248} width={insetW} height={152} rx={8} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <text x={insetCx} y={268} textAnchor="middle" className="fill-slate-900 text-[10.5px] font-semibold">
            Neraca Daya {params.txPowerW} W
          </text>
          {[
            { label: 'Terpancar (RF)', val: result.radiatedW, color: '#2563EB' },
            { label: 'Rugi Tanah/Radial', val: result.groundLossW, color: '#D97706' },
            { label: 'Rugi Loading Coil', val: result.coilLossW, color: '#B45309' },
            { label: 'Rugi UNUN & Choke', val: result.ununLossW, color: '#64748B' },
            { label: 'Daya Pantul (SWR)', val: result.reflectedW, color: '#DC2626' }
          ].map((row, idx) => {
            const pct = Math.min(100, (row.val / Math.max(1, params.txPowerW)) * 100);
            const y = 290 + idx * 21;
            const barW = insetW - 26;
            return (
              <g key={row.label}>
                <text x={insetX + 13} y={y} className="fill-slate-600 text-[9.2px]">
                  {row.label}
                </text>
                <text
                  x={insetX + insetW - 13}
                  y={y}
                  textAnchor="end"
                  className="fill-slate-900 text-[9.5px] font-mono tabular-nums font-semibold"
                >
                  {row.val.toFixed(1)} W
                </text>
                <rect x={insetX + 13} y={y + 3.5} width={barW} height={4} rx={1.5} fill="#E2E8F0" />
                <rect
                  x={insetX + 13}
                  y={y + 3.5}
                  width={Math.max(1, (pct / 100) * barW)}
                  height={4}
                  rx={1.5}
                  fill={row.color}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
