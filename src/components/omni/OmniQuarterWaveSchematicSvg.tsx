import { useState } from 'react';
import { OmniResult, formatDimCompact } from '../../lib/omniQuarterWavePhysics';

interface OmniQuarterWaveSchematicSvgProps {
  result: OmniResult;
}

export function OmniQuarterWaveSchematicSvg({ result }: OmniQuarterWaveSchematicSvgProps) {
  const { params } = result;
  const [showCurrent, setShowCurrent] = useState(true);
  const [showVoltage, setShowVoltage] = useState(false);

  const svgW = 580;
  const svgH = 420;
  const cx = 225;
  const feedY = 235;
  const elemPx = 170; // Clean fixed drafting scale for ¼λ radiator
  const topY = feedY - elemPx;
  const radPx = Math.min(185, elemPx * params.radialRatio);
  const radRad = (params.radialAngleDeg * Math.PI) / 180;
  const radDx = Math.cos(radRad) * radPx;
  const radDy = Math.sin(radRad) * radPx;

  // Standing wave curve along ¼λ vertical element (maximum I at base, zero I at tip; zero V at base, max V at tip)
  const buildWavePath = (kind: 'current' | 'voltage') => {
    const pts: string[] = [];
    const steps = 48;
    const maxAmp = 48;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps; // 0 = base, 1 = tip
      const y = feedY - frac * elemPx;
      const amp = kind === 'current' ? Math.cos((Math.PI / 2) * frac) : Math.sin((Math.PI / 2) * frac);
      const x = cx + (kind === 'current' ? amp * maxAmp : -amp * maxAmp);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  // Angle arc path between horizontal right axis and right radial
  const arcR = 46;
  const arcEndX = cx + arcR * Math.cos(radRad);
  const arcEndY = feedY + arcR * Math.sin(radRad);
  const showArc = params.radialAngleDeg >= 5;

  // Top-down radial view coordinates
  const tdX = 485;
  const tdY = 128;
  const tdR = 54;
  const radialAnglesDeg = Array.from({ length: params.radialCount }, (_, i) => (i * 360) / params.radialCount);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <span className="font-semibold text-slate-900">Skematik Elevasi ¼λ Ground Plane</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{params.freqMhz.toFixed(3)} MHz</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{params.radialCount} radial ({params.radialAngleDeg}°)</span>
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

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto max-h-[440px] select-none"
          role="img"
          aria-label="Skematik elevasi dan tampak atas antena omni seperempat gelombang"
        >
          <defs>
            <pattern id="draftGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#F1F5F9" strokeWidth="1" />
            </pattern>
            <marker id="dimArr" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 8 4 L 0 7 z" fill="#475569" />
            </marker>
          </defs>

          <rect width={svgW} height={svgH} fill="url(#draftGrid)" />

          {/* Subtle horizontal datum at feedpoint */}
          <line x1={35} y1={feedY} x2={410} y2={feedY} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 4" />

          {/* Supporting mast (non-radiating neutral pipe below SO-239) */}
          <rect x={cx - 7} y={feedY + 14} width={14} height={158} fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
          <text x={cx + 18} y={feedY + 150} fontSize="9.5" fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif">
            Tiang penyangga (netral)
          </text>

          {/* Optional RF Coax Choke loops */}
          <g transform={`translate(${cx}, ${feedY + 86})`}>
            {[0, 6, 12, 18].map((dy) => (
              <ellipse
                key={dy}
                cx={-22}
                cy={dy}
                rx={12}
                ry={4.5}
                fill="none"
                stroke="#334155"
                strokeWidth="1.6"
              />
            ))}
            <line x1={-10} y1={0} x2={-10} y2={-68} stroke="#334155" strokeWidth="1.6" />
            <line x1={-10} y1={18} x2={-10} y2={88} stroke="#334155" strokeWidth="1.6" />
            <text x={-110} y={8} fontSize="9.5" fill="#475569" fontFamily="Plus Jakarta Sans, sans-serif">
              RF Choke koaksial
            </text>
            <text x={-110} y={20} fontSize="8.5" fill="#64748B" fontFamily="JetBrains Mono, monospace">
              ({params.feedZ0Ohm} Ω)
            </text>
          </g>

          {/* Standing wave distributions */}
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
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeOpacity="0.9"
            />
          )}

          {/* Legend for I/V */}
          <g transform="translate(22, 24)" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            {showCurrent && (
              <g>
                <line x1={0} y1={0} x2={16} y2={0} stroke="#2563EB" strokeWidth="2.2" />
                <text x={22} y={3.5} fill="#1E40AF" fontWeight="600">
                  Arus I(z) maks di pangkal
                </text>
              </g>
            )}
            {showVoltage && (
              <g transform={`translate(0, ${showCurrent ? 16 : 0})`}>
                <line x1={0} y1={0} x2={16} y2={0} stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
                <text x={22} y={3.5} fill="#92400E" fontWeight="600">
                  Tegangan V(z) maks di ujung
                </text>
              </g>
            )}
          </g>

          {/* Vertical ¼λ Radiator Element */}
          <line x1={cx} y1={feedY} x2={cx} y2={topY} stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
          {/* Safety tip ball */}
          <circle cx={cx} cy={topY} r={4.2} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" />

          {/* Dimension line for Vertical Element (left side) */}
          <line x1={cx - 88} y1={topY} x2={cx - 88} y2={feedY} stroke="#475569" strokeWidth="1.1" markerStart="url(#dimArr)" markerEnd="url(#dimArr)" />
          <line x1={cx - 94} y1={topY} x2={cx - 10} y2={topY} stroke="#CBD5E1" strokeWidth="0.9" strokeDasharray="2 2" />
          <text
            x={cx - 96}
            y={(topY + feedY) / 2 - 4}
            textAnchor="end"
            fontSize="11"
            fontWeight="700"
            fill="#0F172A"
            fontFamily="JetBrains Mono, monospace"
          >
            {formatDimCompact(result.verticalLengthCm)}
          </text>
          <text
            x={cx - 96}
            y={(topY + feedY) / 2 + 10}
            textAnchor="end"
            fontSize="9"
            fill="#64748B"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Radiator ¼λ
          </text>
          <text
            x={cx - 96}
            y={(topY + feedY) / 2 + 22}
            textAnchor="end"
            fontSize="8.5"
            fill="#1D4ED8"
            fontFamily="JetBrains Mono, monospace"
          >
            Potong: {formatDimCompact(result.verticalLengthCutCm)}
          </text>

          {/* Left & Right Radials (Elevation side projection) */}
          <line x1={cx - 11} y1={feedY + 3} x2={cx - radDx} y2={feedY + 3 + radDy} stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
          <line x1={cx + 11} y1={feedY + 3} x2={cx + radDx} y2={feedY + 3 + radDy} stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx={cx - radDx} cy={feedY + 3 + radDy} r={2.8} fill="#475569" />
          <circle cx={cx + radDx} cy={feedY + 3 + radDy} r={2.8} fill="#475569" />

          {/* Back/front foreshortened radials when >= 4 */}
          {params.radialCount >= 4 && (
            <>
              <line x1={cx - 4} y1={feedY + 5} x2={cx - radDx * 0.28} y2={feedY + 5 + radDy * 1.02} stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 2" />
              <line x1={cx + 4} y1={feedY + 5} x2={cx + radDx * 0.28} y2={feedY + 5 + radDy * 1.02} stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 2" />
            </>
          )}

          {/* Angle arc */}
          {showArc && (
            <>
              <path
                d={`M ${cx + arcR} ${feedY} A ${arcR} ${arcR} 0 0 1 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}`}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="1.4"
              />
              <text
                x={cx + arcR + 8}
                y={feedY + Math.max(12, radDy * 0.16)}
                fontSize="10.5"
                fontWeight="700"
                fill="#1D4ED8"
                fontFamily="JetBrains Mono, monospace"
              >
                {params.radialAngleDeg}°
              </text>
            </>
          )}

          {/* Radial length label */}
          <text
            x={cx + radDx * 0.55 + 14}
            y={feedY + radDy * 0.55 - 8}
            fontSize="10.5"
            fontWeight="700"
            fill="#0F172A"
            fontFamily="JetBrains Mono, monospace"
          >
            {formatDimCompact(result.radialLengthCm)}
          </text>
          <text
            x={cx + radDx * 0.55 + 14}
            y={feedY + radDy * 0.55 + 5}
            fontSize="8.8"
            fill="#64748B"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            ×{params.radialCount} radial ({Math.round(params.radialRatio * 100)}%)
          </text>

          {/* SO-239 / N-Female flange block */}
          <rect x={cx - 14} y={feedY - 4} width={28} height={18} rx={2} fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          <rect x={cx - 4} y={feedY - 11} width={8} height={7} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
          <text x={cx + 22} y={feedY - 8} fontSize="9.2" fontWeight="600" fill="#0F172A" fontFamily="Plus Jakarta Sans, sans-serif">
            {params.freqMhz >= 300 ? 'N-Female Sasis' : 'SO-239 Sasis'}
          </text>
          <text x={cx + 22} y={feedY + 12} fontSize="8.8" fill="#64748B" fontFamily="JetBrains Mono, monospace">
            R ≈ {result.feedResistanceOhm.toFixed(1)} Ω · SWR {result.swrAtCenter.toFixed(2)}
          </text>

          {/* Top-down radial inset */}
          <g>
            <rect x={410} y={24} width={150} height={192} rx={8} fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
            <text x={tdX} y={44} textAnchor="middle" fontSize="10" fontWeight="600" fill="#334155" fontFamily="Plus Jakarta Sans, sans-serif">
              Tampak Atas (360°)
            </text>
            <circle cx={tdX} cy={tdY} r={tdR} fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
            {radialAnglesDeg.map((ang) => {
              const a = (ang * Math.PI) / 180;
              return (
                <line
                  key={ang}
                  x1={tdX}
                  y1={tdY}
                  x2={tdX + Math.cos(a) * tdR}
                  y2={tdY + Math.sin(a) * tdR}
                  stroke="#0F172A"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx={tdX} cy={tdY} r={5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x={tdX} y={198} textAnchor="middle" fontSize="9.2" fill="#475569" fontFamily="JetBrains Mono, monospace">
              Ø span {formatDimCompact(result.totalHorizontalSpanCm)}
            </text>
          </g>

          {/* Compact info block bottom-right */}
          <g transform="translate(410, 232)" fontFamily="Plus Jakarta Sans, sans-serif">
            <rect width={150} height={154} rx={8} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
            <text x={12} y={22} fontSize="10" fontWeight="700" fill="#0F172A">
              Ringkasan Ukuran ¼λ
            </text>
            <line x1={12} y1={30} x2={138} y2={30} stroke="#E2E8F0" />
            <text x={12} y={48} fontSize="9" fill="#64748B">λ penuh (udara)</text>
            <text x={12} y={61} fontSize="10.5" fontWeight="600" fill="#0F172A" fontFamily="JetBrains Mono, monospace">
              {formatDimCompact(result.wavelengthM * 100)}
            </text>
            <text x={12} y={81} fontSize="9" fill="#64748B">Faktor kecepatan (k)</text>
            <text x={12} y={94} fontSize="10.5" fontWeight="600" fill="#0F172A" fontFamily="JetBrains Mono, monospace">
              {result.velocityFactor.toFixed(3)} (L/d {Math.round(result.ldRatio)})
            </text>
            <text x={12} y={114} fontSize="9" fill="#64748B">Tinggi jatuh radial</text>
            <text x={12} y={127} fontSize="10.5" fontWeight="600" fill="#0F172A" fontFamily="JetBrains Mono, monospace">
              {formatDimCompact(result.totalVerticalDropCm)}
            </text>
            <text x={12} y={145} fontSize="8.5" fill="#15803D" fontWeight="600">
              Tanpa loading coil / UNUN
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
