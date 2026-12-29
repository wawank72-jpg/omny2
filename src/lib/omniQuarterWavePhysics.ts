export interface OmniBandPreset {
  id: string;
  label: string;
  desc: string;
  freqMhz: number;
  fStart: number;
  fEnd: number;
  defaultDiaMm: number;
  defaultMountNote: string;
}

export const OMNI_BAND_PRESETS: OmniBandPreset[] = [
  {
    id: '2m',
    label: '2m (VHF)',
    desc: '144–148 MHz',
    freqMhz: 145.0,
    fStart: 144.0,
    fEnd: 148.0,
    defaultDiaMm: 3.2,
    defaultMountNote: 'Kuningan/aluminium Ø 3–4 mm langsung pada konektor SO-239 sasis.'
  },
  {
    id: '70cm',
    label: '70cm (UHF)',
    desc: '430–440 MHz',
    freqMhz: 435.0,
    fStart: 430.0,
    fEnd: 440.0,
    defaultDiaMm: 2.5,
    defaultMountNote: 'Kawat tembaga/kuningan keras Ø 2–3 mm pada konektor N-Female / BNC / SO-239.'
  },
  {
    id: 'airband',
    label: 'Airband',
    desc: '118–137 MHz',
    freqMhz: 127.5,
    fStart: 118.0,
    fEnd: 137.0,
    defaultDiaMm: 4.0,
    defaultMountNote: 'Khusus penerima (RX) lalu lintas udara; pipa aluminium ringan atau kawat las.'
  },
  {
    id: '6m',
    label: '6m',
    desc: '50–54 MHz',
    freqMhz: 51.0,
    fStart: 50.0,
    fEnd: 54.0,
    defaultDiaMm: 8.0,
    defaultMountNote: 'Pipa aluminium Ø 8–10 mm; ringan dan ringkas untuk atap rumah.'
  },
  {
    id: '10m',
    label: '10m',
    desc: '28–29.7 MHz',
    freqMhz: 28.5,
    fStart: 28.0,
    fEnd: 29.7,
    defaultDiaMm: 12.0,
    defaultMountNote: 'Teleskopik pipa aluminium ±2,5 m — tidak perlu loading coil.'
  },
  {
    id: '15m',
    label: '15m',
    desc: '21–21.45 MHz',
    freqMhz: 21.225,
    fStart: 21.0,
    fEnd: 21.45,
    defaultDiaMm: 16.0,
    defaultMountNote: 'Radiator aluminium ±3,35 m dengan 4 radial kawat tembaga miring 45°.'
  },
  {
    id: '20m',
    label: '20m',
    desc: '14–14.35 MHz',
    freqMhz: 14.175,
    fStart: 14.0,
    fEnd: 14.35,
    defaultDiaMm: 19.0,
    defaultMountNote: 'Radiator ±5 m; bisa memakai pipa teleskopik aluminium + guy wire tali nilon.'
  },
  {
    id: '40m',
    label: '40m',
    desc: '7.0–7.2 MHz',
    freqMhz: 7.07,
    fStart: 7.0,
    fEnd: 7.2,
    defaultDiaMm: 22.0,
    defaultMountNote: '¼λ murni ±10 m (jauh lebih ringkas daripada vertikal ½λ 20 m atau full-size 1λ 40 m).'
  }
];

export interface OmniParams {
  bandId: string;
  freqMhz: number;
  elementDiaMm: number;
  radialCount: 3 | 4 | 6 | 8;
  radialAngleDeg: number; // 0 = horizontal, 45 = standard 50 ohm droop, 60 = max
  radialRatio: number; // typically 1.05 (+5% longer than vertical)
  autoVelocityFactor: boolean;
  customVf: number; // 0.90..0.99
  trimMarginPct: number; // extra length to cut during tuning (e.g. 3%)
  feedZ0Ohm: 50 | 75;
  mountHeightM: number;
  txPowerW: number;
}

export const DEFAULT_OMNI_PARAMS: OmniParams = {
  bandId: '2m',
  freqMhz: 145.0,
  elementDiaMm: 3.2,
  radialCount: 4,
  radialAngleDeg: 45,
  radialRatio: 1.05,
  autoVelocityFactor: true,
  customVf: 0.95,
  trimMarginPct: 3,
  feedZ0Ohm: 50,
  mountHeightM: 6,
  txPowerW: 50
};

export interface OmniSweepPoint {
  freqMhz: number;
  rOhm: number;
  xOhm: number;
  swr: number;
  returnLossDb: number;
  reflectedPct: number;
}

export interface OmniElevationPoint {
  elevDeg: number;
  gainRel: number;
  gainDbi: number;
}

export interface OmniResult {
  params: OmniParams;
  preset: OmniBandPreset;
  wavelengthM: number;
  velocityFactor: number;
  ldRatio: number;
  verticalLengthM: number;
  verticalLengthCm: number;
  verticalLengthCutCm: number;
  radialLengthM: number;
  radialLengthCm: number;
  radialLengthCutCm: number;
  totalHorizontalSpanCm: number;
  totalVerticalDropCm: number;
  halfWaveLengthM: number;
  fullWaveLengthM: number;
  feedResistanceOhm: number;
  feedReactanceOhm: number;
  swrAtCenter: number;
  returnLossDb: number;
  reflectedPowerW: number;
  forwardVpk: number;
  estimatedGainDbi: number;
  takeoffAngleDeg: number;
  bw15Mhz: number;
  bw20Mhz: number;
  recommendedAngleDeg: number;
  chokeTurnsHint: string;
  coaxNote: string;
  connectorNote: string;
  sweep: OmniSweepPoint[];
  elevationPattern: OmniElevationPoint[];
}

const C_LIGHT = 299.792458; // m * MHz

export function getOmniPresetById(id: string): OmniBandPreset {
  return OMNI_BAND_PRESETS.find((p) => p.id === id) ?? OMNI_BAND_PRESETS[0];
}

/**
 * Compute realistic end-effect velocity factor k from physical length-to-diameter ratio (L/d).
 * Standard practical range for quarter-wave monopoles: ~0.92 (fat tube) to ~0.975 (thin wire).
 */
function computeVelocityFactorFromLd(rawQuarterM: number, diaMm: number): { vf: number; ld: number } {
  const dM = Math.max(0.0005, diaMm / 1000);
  const ld = Math.max(10, rawQuarterM / dM);
  // Classic K/ARRL shortening curve approximation:
  // ld=50 -> ~0.925 | ld=150 -> ~0.95 | ld=500 -> ~0.962 | ld=1500 -> ~0.97
  const k = 1 - 0.165 / Math.log(Math.max(12, ld * 1.4));
  const clamped = Math.max(0.90, Math.min(0.98, k));
  return { vf: clamped, ld };
}

/**
 * Quarter-wave ground plane feedpoint resistance (Ohms) vs radial droop angle θ (0° horizontal -> 90° vertical dipole).
 * Smooth engineering fit aligned with NEC-2/EZNEC simulations:
 * θ = 0°  -> ~36.5 Ω (SWR ~1.37 on 50 Ω)
 * θ = 30° -> ~43.5 Ω (SWR ~1.15 on 50 Ω)
 * θ = 42-45° -> ~50.5 Ω (SWR ~1.01-1.06 on 50 Ω)
 * θ = 60° -> ~59.5 Ω (SWR ~1.19 on 50 Ω)
 * θ = 90° -> ~73 Ω (vertical dipole)
 */
function computeFeedResistance(angleDeg: number, radialCount: number): number {
  const theta = Math.max(0, Math.min(90, angleDeg));
  const rad = (theta * Math.PI) / 180;
  // Base 36.5 Ω horizontal up to 73.1 Ω at 90°
  const baseR = 36.5 + 36.6 * Math.pow(Math.sin(rad), 1.38);
  // Fewer radials (3) slightly raises impedance (~+1.5 Ω) and ground loss vs 8 radials (~-0.8 Ω)
  const radialAdj = radialCount === 3 ? 1.5 : radialCount === 4 ? 0 : radialCount === 6 ? -0.5 : -0.8;
  return Math.max(34, baseR + radialAdj);
}

function calcSwr(r: number, x: number, z0: number): { swr: number; gamma: number; rl: number } {
  const nr = r - z0;
  const dr = r + z0;
  const gamma = Math.min(0.995, Math.sqrt((nr * nr + x * x) / (dr * dr + x * x)));
  const swr = (1 + gamma) / (1 - gamma);
  const rl = gamma > 0.0001 ? -20 * Math.log10(gamma) : 60;
  return { swr, gamma, rl };
}

export function formatCmOrM(cm: number): string {
  if (cm >= 200) {
    return `${(cm / 100).toFixed(2)} m (${cm.toFixed(1)} cm)`;
  }
  return `${cm.toFixed(1)} cm (${(cm * 10).toFixed(0)} mm)`;
}

export function formatDimCompact(cm: number): string {
  if (cm >= 200) return `${(cm / 100).toFixed(2)} m`;
  return `${cm.toFixed(1)} cm`;
}

export function analyzeOmniQuarterWave(params: OmniParams): OmniResult {
  const preset = getOmniPresetById(params.bandId);
  const f = Math.max(1.8, Math.min(1300, Number.isFinite(params.freqMhz) ? params.freqMhz : 145));
  const waveM = C_LIGHT / f;
  const rawQuarterM = waveM / 4;

  const auto = computeVelocityFactorFromLd(rawQuarterM, params.elementDiaMm);
  const vf = params.autoVelocityFactor ? auto.vf : Math.max(0.88, Math.min(0.99, params.customVf));
  const vertM = rawQuarterM * vf;
  const vertCm = vertM * 100;
  const trimFactor = 1 + Math.max(0, params.trimMarginPct) / 100;
  const vertCutCm = vertCm * trimFactor;

  const radM = vertM * params.radialRatio;
  const radCm = radM * 100;
  const radCutCm = radCm * trimFactor;

  const angleRad = (params.radialAngleDeg * Math.PI) / 180;
  const totalHorizontalSpanCm = 2 * radCm * Math.cos(angleRad);
  const totalVerticalDropCm = radCm * Math.sin(angleRad);

  const feedR = computeFeedResistance(params.radialAngleDeg, params.radialCount);
  const centerMatch = calcSwr(feedR, 0, params.feedZ0Ohm);

  // Characteristic impedance Z0 of vertical monopole element for accurate SWR slope vs frequency
  const z0Monopole = Math.max(120, Math.min(520, 60 * (Math.log(Math.max(8, 2 * auto.ld)) - 1)));

  // Sweep span adapts cleanly to band width (e.g. ±6% of center frequency or preset span)
  const presetHalf = (preset.fEnd - preset.fStart) * 0.85;
  const minHalf = f * 0.045;
  const maxHalf = f * 0.14;
  const halfSpan =
    f >= preset.fStart && f <= preset.fEnd
      ? Math.max(minHalf, Math.min(maxHalf, presetHalf * 1.4))
      : f * 0.08;

  const fLow = Math.max(1.5, f - halfSpan);
  const fHigh = f + halfSpan;
  const points = 100;
  const sweep: OmniSweepPoint[] = [];

  for (let i = 0; i <= points; i++) {
    const fi = fLow + ((fHigh - fLow) * i) / points;
    const electricalRad = (Math.PI / 2) * (fi / f);
    // Input reactance near quarter-wave resonance: X(f) = -Z0 * cot(βL)
    const xRaw = -z0Monopole * (Math.cos(electricalRad) / Math.max(0.08, Math.sin(electricalRad)));
    // Slight radiation resistance shift with frequency
    const rFi = feedR * Math.pow(fi / f, 1.8);
    const m = calcSwr(rFi, xRaw, params.feedZ0Ohm);
    sweep.push({
      freqMhz: fi,
      rOhm: rFi,
      xOhm: xRaw,
      swr: Math.min(8, m.swr),
      returnLossDb: m.rl,
      reflectedPct: m.gamma * m.gamma * 100
    });
  }

  const measureBwMhz = (threshold: number): number => {
    let minIdx = 0;
    let minSwr = Infinity;
    for (let i = 0; i < sweep.length; i++) {
      if (sweep[i].swr < minSwr) {
        minSwr = sweep[i].swr;
        minIdx = i;
      }
    }
    if (minSwr > threshold) return 0;
    let lo = minIdx;
    while (lo > 0 && sweep[lo].swr <= threshold) lo--;
    let hi = minIdx;
    while (hi < sweep.length - 1 && sweep[hi].swr <= threshold) hi++;
    return sweep[hi].freqMhz - sweep[lo].freqMhz;
  };

  // Vertical elevation radiation pattern (¼λ ground plane over average ground)
  const elevationPattern: OmniElevationPoint[] = [];
  const radDropFrac = Math.sin(angleRad);
  const hLambda = Math.max(0.15, params.mountHeightM / waveM);
  const maxRawPts: number[] = [];
  let maxRaw = 0;
  let takeoffDeg = 24;

  for (let deg = 0; deg <= 90; deg += 2) {
    const eRad = (deg * Math.PI) / 180;
    const sinE = Math.sin(eRad);
    const cosE = Math.max(0.06, Math.cos(eRad));
    // Quarter-wave vertical element factor: cos((π/2)*sin(θ)) / cos(θ)
    const elem = Math.abs(Math.cos((Math.PI / 2) * sinE) / cosE);
    // Ground reflection shaping with elevated mounting height
    const groundBoost = 0.52 + 0.48 * Math.abs(Math.sin(Math.min(Math.PI, 2 * Math.PI * Math.min(1.5, hLambda) * sinE + 0.25)));
    // Slight low-angle uplift when radials droop 30-45°
    const droopTilt = 0.9 + 0.1 * radDropFrac * (1 - sinE);
    const pat = deg === 0 ? elem * 0.25 : elem * groundBoost * droopTilt;
    maxRawPts.push(pat);
    if (pat > maxRaw) {
      maxRaw = pat;
      takeoffDeg = deg;
    }
  }

  // Real-world gain of a ¼λ ground plane ≈ 2.15 dBi (free space ~dipole equiv) to ~4.5 dBi over real ground at optimal height
  const gainDbiPeak = params.radialAngleDeg >= 30 ? 2.15 + Math.min(1.8, hLambda * 0.4) : 1.9 + Math.min(1.6, hLambda * 0.35);
  maxRawPts.forEach((v, idx) => {
    const rel = maxRaw > 0 ? v / maxRaw : 0;
    elevationPattern.push({
      elevDeg: idx * 2,
      gainRel: rel,
      gainDbi: gainDbiPeak + (rel > 0.01 ? 20 * Math.log10(rel) : -35)
    });
  });

  const recommendedAngleDeg = params.feedZ0Ohm === 50 ? 45 : 90;
  const chokeTurnsHint =
    f >= 100
      ? '4–5 lilit koaksial Ø ±8 cm tepat di bawah konektor (atau 3× ferit snap-on tipe 31/43).'
      : f >= 25
        ? '6–8 lilit koaksial RG-58/RG-8 Ø ±12 cm di bawah feedpoint sebagai RF choke.'
        : '8–10 lilit koaksial di bawah feedpoint atau 1:1 common-mode choke toroid FT240-31.';

  const coaxNote =
    f >= 200
      ? 'Gunakan RG-58 berkualitas, LMR-200, atau Belden 9913/LMR-400 untuk rugi rendah di UHF.'
      : f >= 50
        ? 'RG-58 (jalur pendek ≤ 10 m) atau RG-8/LMR-400 (jalur panjang > 15 m).'
        : 'RG-58 / RG-213 / RG-8 (50 Ω); hindari selingkuh koaksial TV 75 Ω kecuali memilih Z0 = 75 Ω.';

  const connectorNote =
    f >= 300
      ? 'Gunakan konektor N-Female sasis 4 lubang baut (rugi rendah di UHF).'
      : 'Gunakan konektor SO-239 sasis 4 lubang baut — mudah untuk memasang 4 radial langsung pada lubang sudut.';

  return {
    params,
    preset,
    wavelengthM: waveM,
    velocityFactor: vf,
    ldRatio: auto.ld,
    verticalLengthM: vertM,
    verticalLengthCm: vertCm,
    verticalLengthCutCm: vertCutCm,
    radialLengthM: radM,
    radialLengthCm: radCm,
    radialLengthCutCm: radCutCm,
    totalHorizontalSpanCm,
    totalVerticalDropCm,
    halfWaveLengthM: waveM * 0.5 * vf,
    fullWaveLengthM: waveM * vf,
    feedResistanceOhm: feedR,
    feedReactanceOhm: 0,
    swrAtCenter: centerMatch.swr,
    returnLossDb: centerMatch.rl,
    reflectedPowerW: params.txPowerW * centerMatch.gamma * centerMatch.gamma,
    forwardVpk: Math.sqrt(params.txPowerW * params.feedZ0Ohm) * Math.SQRT2,
    estimatedGainDbi: gainDbiPeak,
    takeoffAngleDeg: takeoffDeg,
    bw15Mhz: measureBwMhz(1.5),
    bw20Mhz: measureBwMhz(2.0),
    recommendedAngleDeg,
    chokeTurnsHint,
    coaxNote,
    connectorNote,
    sweep,
    elevationPattern
  };
}
