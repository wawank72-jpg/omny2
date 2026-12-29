export interface AmateurBand {
  id: string;
  label: string;
  name: string;
  fStart: number; // MHz (ITU Region 3 / Indonesia ORARI)
  fEnd: number;   // MHz
  fCenter: number; // MHz
  fCwMax: number;
  note: string;
}

export const AMATEUR_BANDS: AmateurBand[] = [
  {
    id: '80m',
    label: '80m',
    name: '3.5 MHz',
    fStart: 3.5,
    fEnd: 3.9,
    fCenter: 3.6,
    fCwMax: 3.57,
    note: 'Bandwidth sempit & tegangan koil tinggi; butuh tap atas & isolasi ekstra pada 200 W.'
  },
  {
    id: '40m',
    label: '40m',
    name: '7 MHz',
    fStart: 7.0,
    fEnd: 7.2,
    fCenter: 7.07,
    fCwMax: 7.04,
    note: 'Band utama paling optimal untuk vertikal 7 m dengan center-loading coil & 1:1 choke.'
  },
  {
    id: '30m',
    label: '30m',
    name: '10 MHz',
    fStart: 10.1,
    fEnd: 10.15,
    fCenter: 10.125,
    fCwMax: 10.13,
    note: 'Resonansi alami ¼λ (≈ 7 m). Cukup bypass koil untuk SWR ≤ 1.15.'
  },
  {
    id: '20m',
    label: '20m',
    name: '14 MHz',
    fStart: 14.0,
    fEnd: 14.35,
    fCenter: 14.175,
    fCwMax: 14.07,
    note: 'Radiator 7 m sedikit panjang (> ¼λ). Gunakan kapasitor seri atau UNUN 2:1/4:1.'
  },
  {
    id: '17m',
    label: '17m',
    name: '18 MHz',
    fStart: 18.068,
    fEnd: 18.168,
    fCenter: 18.12,
    fCwMax: 18.11,
    note: 'Mendekati ½λ; impedansi naik. Padukan kapasitor seri atau UNUN 4:1.'
  },
  {
    id: '15m',
    label: '15m',
    name: '21 MHz',
    fStart: 21.0,
    fEnd: 21.45,
    fCenter: 21.22,
    fCwMax: 21.07,
    note: 'Dekat ½λ penuh; gunakan UNUN 4:1 / 9:1 atau penyesuaian stub/C-seri.'
  },
  {
    id: '12m',
    label: '12m',
    name: '24 MHz',
    fStart: 24.89,
    fEnd: 24.99,
    fCenter: 24.94,
    fCwMax: 24.92,
    note: 'Panjang ≈ 0.58λ. Cocok dengan C-seri kecil atau UNUN 4:1.'
  },
  {
    id: '10m',
    label: '10m',
    name: '28 MHz',
    fStart: 28.0,
    fEnd: 29.7,
    fCenter: 28.5,
    fCwMax: 28.07,
    note: 'Panjang ≈ 0.66λ (radial 125 cm sudah ≈ 0.12λ — efisiensi terbaik).'
  }
];

export type UnunRatio = 1 | 2 | 4 | 9;
export type SoilQuality = 'kering' | 'normal' | 'lembab';
export type DutyMode = 'ssb' | 'cw' | 'digital';
export type CoilMountMode = 'base' | 'center' | 'upper';
export type MatchMode = 'auto' | 'coil_cap' | 'unun_only';

export interface AntennaParams {
  bandId: string;
  freqMhz: number;
  heightM: number; // default 7.0 m
  elementDiaMm: number; // average effective diameter, default 22 mm
  coilMount: CoilMountMode;
  coilPosM: number; // height of coil center above feedpoint
  topHatDiaCm: number; // 0 = off, 60..200 cm capacitive top-hat diameter (4-spoke + ring)
  formerDiaMm: number; // e.g. 90 mm low-loss air-core / PVC AW 3"
  wireDiaMm: number; // e.g. 3.5 mm thick copper wire/tube
  turnPitchMm: number; // center-to-center spacing
  radialCount: number; // 4, 8, 12, or 16 radials
  radialLengthCm: number; // 60..450 cm
  radialAngleDeg: number; // 0 = flat, 45 = sloped down
  mountHeightM: number; // height of feedpoint above earth
  soil: SoilQuality;
  ununRatio: UnunRatio;
  autoUnun: boolean;
  matchMode: MatchMode;
  txPowerW: number; // default 200 W
  dutyMode: DutyMode;
}

export const MAXIMAL_LOW_LOSS_PRESET: Partial<AntennaParams> = {
  coilMount: 'upper',
  elementDiaMm: 22,
  topHatDiaCm: 120,
  formerDiaMm: 90,
  wireDiaMm: 3.5,
  turnPitchMm: 6.0,
  radialCount: 12,
  radialLengthCm: 300,
  radialAngleDeg: 35,
  mountHeightM: 2.5,
  autoUnun: true,
  matchMode: 'auto'
};

export const COMPACT_PRESET: Partial<AntennaParams> = {
  coilMount: 'center',
  elementDiaMm: 19,
  topHatDiaCm: 0,
  formerDiaMm: 63,
  wireDiaMm: 2.5,
  turnPitchMm: 4.5,
  radialCount: 4,
  radialLengthCm: 125,
  radialAngleDeg: 15,
  mountHeightM: 1.5,
  autoUnun: true,
  matchMode: 'auto'
};

export const DEFAULT_PARAMS: AntennaParams = {
  bandId: '40m',
  freqMhz: 7.07,
  heightM: 7.0,
  elementDiaMm: 22,
  coilMount: 'upper',
  coilPosM: 4.55,
  topHatDiaCm: 120,
  formerDiaMm: 90,
  wireDiaMm: 3.5,
  turnPitchMm: 6.0,
  radialCount: 12,
  radialLengthCm: 300,
  radialAngleDeg: 35,
  mountHeightM: 2.5,
  soil: 'normal',
  ununRatio: 1,
  autoUnun: true,
  matchMode: 'auto',
  txPowerW: 200,
  dutyMode: 'ssb'
};

export interface CoilDesign {
  requiredUh: number; // Inductance needed (0 if bypassed / capacitive)
  reactanceOhm: number; // Positive = inductive coil, negative = series capacitor
  seriesCapPf: number; // > 0 when radiator > quarter-wave and series C used
  turns: number; // Rounded practical turns
  exactTurns: number;
  windingLengthCm: number;
  wireLengthM: number;
  selfCapPf: number;
  srfMhz: number;
  qUnloaded: number;
  rAcOhm: number;
  coilLossW: number;
  peakVoltageV: number; // Peak RF voltage across coil or series C at txPowerW
  coilCurrentA: number; // RMS RF current through coil
  tempRiseC: number; // Conservative continuous-air estimated temp rise above ambient
  isBypassed: boolean;
  needsSeriesCap: boolean;
  srfSafe: boolean;
}

export interface UnunSpec {
  ratio: UnunRatio;
  label: string;
  topology: string;
  coreRecommendation: string;
  coreCount: number;
  wireSpec: string;
  turnsPrimary: number;
  turnsSecondary: number;
  windingsDetail: string;
  maxPowerSsbW: number;
  maxPowerDigitalW: number;
  estimatedLossDb: number;
  lossW: number;
  fluxWarning: boolean;
}

export interface SweepPoint {
  freqMhz: number;
  rFeedOhm: number;
  xFeedOhm: number;
  rSeenOhm: number;
  xSeenOhm: number;
  swr: number;
  returnLossDb: number;
  reflectedW: number;
}

export interface RadiationPoint {
  elevDeg: number; // 0 = horizon, 90 = zenith
  gainRel: number; // 0..1 normalized
  gainDbi: number;
}

export interface AntennaResult {
  params: AntennaParams;
  band: AmateurBand;
  wavelengthM: number;
  effWavelengthM: number;
  electricalDeg: number;
  z0Ohm: number;
  effectiveCoilPosM: number;
  topHatEquivM: number;
  rRadOhm: number;
  rGroundOhm: number;
  rCoilOhm: number;
  rTotalOhm: number; // Before UNUN
  xUnmatchedOhm: number; // Bare 7m vertical reactance before matching/coil
  rMatchedOhm: number; // Seen at 50-ohm coax after UNUN
  xMatchedOhm: number;
  shuntMatchNh: number; // Optional hairpin/shunt L for impedance bump if needed
  shuntCapPf: number; // Optional parallel C at base if R_total < 50 ohm
  useBaseMatch: boolean;
  swr: number;
  rawUnunSwr: number; // SWR using only UNUN (no coil/C adjustment on higher bands)
  returnLossDb: number;
  reflectedW: number;
  forwardVrms: number;
  forwardVpk: number;
  efficiencyPct: number;
  radiatedW: number;
  groundLossW: number;
  coilLossW: number;
  ununLossW: number;
  bandwidth12Khz: number;
  bandwidth15Khz: number;
  bandwidth20Khz: number;
  radialElectricalDeg: number;
  radialTipVolts: number;
  meetsTargetSwr: boolean;
  coil: CoilDesign;
  unun: UnunSpec;
  recommendedUnun: UnunRatio;
  sweep: SweepPoint[];
  elevationPattern: RadiationPoint[];
  takeoffAngleDeg: number;
  peakGainDbi: number;
  warnings: string[];
  notes: string[];
}

const C_LIGHT = 299.792458; // m * MHz
const MU_0 = 4 * Math.PI * 1e-7;
const SIGMA_CU = 5.8e7; // S/m

export function getBandById(id: string): AmateurBand {
  return AMATEUR_BANDS.find((b) => b.id === id) ?? AMATEUR_BANDS[1];
}

export function getCoilPositionForMount(mount: CoilMountMode, heightM: number): number {
  if (mount === 'base') return 0.15;
  if (mount === 'center') return Math.round(heightM * 0.4 * 20) / 20; // 2.8 m for 7.0 m
  return Math.round(heightM * 0.65 * 20) / 20; // 4.55 m for 7.0 m
}

function dutyFactor(mode: DutyMode): number {
  if (mode === 'ssb') return 0.35;
  if (mode === 'cw') return 0.5;
  return 1.0;
}

/**
 * Wheeler single-layer solenoid inductance in uH
 */
export function wheelerInductanceUh(diameterMm: number, turns: number, pitchMm: number): number {
  if (turns <= 0.05) return 0;
  const dIn = diameterMm / 25.4;
  const lIn = Math.max(pitchMm * turns, diameterMm * 0.05) / 25.4;
  return (dIn * dIn * turns * turns) / (18 * dIn + 40 * lIn);
}

/**
 * Solve exact turn count N for target L (uH) using bisection.
 */
export function solveTurnsForInductance(
  targetUh: number,
  diameterMm: number,
  pitchMm: number
): number {
  if (targetUh <= 0.05) return 0;
  let lo = 0.2;
  let hi = 200;
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) * 0.5;
    if (wheelerInductanceUh(diameterMm, mid, pitchMm) < targetUh) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

/**
 * Medhurst empirical self-capacitance (pF) of a single-layer air-core solenoid.
 */
function medhurstSelfCapPf(diameterMm: number, lengthMm: number): number {
  const Dcm = diameterMm / 10;
  const lCm = Math.max(lengthMm / 10, 0.2);
  const ratio = lCm / Dcm;
  const H = 0.1126 * ratio + 0.08 + 0.27 / Math.sqrt(Math.max(ratio, 0.08));
  return H * Dcm;
}

/**
 * Compute radiation resistance (Ohms) of a loaded/unloaded monopole above perfect ground.
 * Uses effective current moment integral over lower and upper sections with sinusoidal taper.
 */
function computeRadiationResistance(
  heightM: number,
  coilPosM: number,
  effWaveM: number,
  electricalRad: number,
  topHatEquivM = 0
): number {
  // Exact λ/4 monopole Rr ≈ 36.56 Ω, λ/2 end-fed extreme high Z handled separately
  if (electricalRad <= Math.PI * 0.48) {
    // Loaded or short monopole: account for loading height + top-hat current flattening boost
    const effHeight = Math.min(effWaveM * 0.25, heightM + topHatEquivM * 0.65);
    const hLambda = effHeight / effWaveM;
    const baseRr = 160 * Math.PI * Math.PI * Math.pow(hLambda, 2) * 0.25; // ≈ 395*(h/λ)^2 for triangular
    const clampedBase = Math.min(36.56, Math.max(1.2, baseRr * (1 + 0.18 * (hLambda / 0.25))));
    // Center/upper loading + capacity hat keep current high along the lower section L1
    const loadFrac = Math.min(0.85, Math.max(0, coilPosM / heightM));
    const hatFactor = Math.min(0.32, (topHatEquivM / Math.max(2, heightM)) * 1.4);
    const currentBoost = 1 + (loadFrac * 0.72 + hatFactor) * (1 - electricalRad / (Math.PI * 0.5));
    return Math.min(36.56, clampedBase * currentBoost * currentBoost);
  }
  // Above quarter-wave (90°..250°): smooth transmission-line monopole radiation resistance model
  // Peaks around λ/2 (180°), then falls back toward 3/4λ (270°)
  const sinVal = Math.sin(electricalRad);
  const denom = Math.max(0.06, sinVal * sinVal);
  // Effective radiation resistance referenced to feedpoint
  const rQuarter = 36.5;
  const rApprox = rQuarter / denom;
  return Math.min(950, Math.max(35, rApprox));
}

/**
 * Compute realistic ground + radial loss resistance (Ohms).
 * Short elevated radials (1.25 m) have significantly higher loss on 80m/40m than 8-16 longer radials.
 */
function computeGroundLossResistance(
  freqMhz: number,
  radialLengthCm: number,
  radialCount: number,
  mountHeightM: number,
  radialAngleDeg: number,
  soil: SoilQuality
): number {
  const waveM = C_LIGHT / freqMhz;
  const radLenLambda = radialLengthCm / 100 / waveM;
  const soilFactor = soil === 'lembab' ? 0.72 : soil === 'normal' ? 1.0 : 1.38;
  // Elevation helps decouple near-field E-field from lossy soil (plateauing ~1.5-3.5 m)
  const heightFactor = 1 / (1 + 0.35 * Math.sqrt(Math.max(0, mountHeightM)));
  const droopBonus = radialAngleDeg >= 30 ? 0.88 : 1.0;
  const countFactor = Math.pow(4 / Math.max(1, radialCount), 0.42);

  const shortPenalty = Math.pow(Math.max(0.012, radLenLambda) / 0.12, -0.58);
  const rawRg = 8.4 * shortPenalty * soilFactor * heightFactor * droopBonus * countFactor;
  return Math.min(48, Math.max(1.8, rawRg));
}

function calcSwr(r: number, x: number, z0 = 50): {
  swr: number;
  returnLossDb: number;
  gamma: number;
} {
  const numRe = r - z0;
  const numIm = x;
  const denRe = r + z0;
  const denIm = x;
  const gamma = Math.sqrt((numRe * numRe + numIm * numIm) / (denRe * denRe + denIm * denIm));
  const clamped = Math.min(0.995, gamma);
  const swr = (1 + clamped) / (1 - clamped);
  const returnLossDb = clamped > 0.0001 ? -20 * Math.log10(clamped) : 60;
  return { swr, returnLossDb, gamma: clamped };
}

/**
 * Unmatched feedpoint reactance of bare uniform monopole
 */
function bareVerticalReactance(z0: number, effRad: number): number {
  const sinT = Math.sin(effRad);
  if (Math.abs(sinT) < 0.04) {
    // Near half-wave: steep transition, cap cleanly for display
    return -Math.sign(Math.cos(effRad)) * 620;
  }
  const raw = -z0 * (Math.cos(effRad) / sinT);
  return Math.max(-2200, Math.min(1800, raw));
}

export function buildUnunSpec(
  ratio: UnunRatio,
  freqMhz: number,
  txPowerW: number,
  duty: DutyMode
): UnunSpec {
  const avgP = txPowerW * dutyFactor(duty);
  const highDuty = avgP >= 120 || txPowerW >= 200;

  if (ratio === 1) {
    const lossDb = freqMhz <= 14 ? 0.1 : freqMhz <= 21 ? 0.14 : 0.18;
    const lossW = txPowerW * (1 - Math.pow(10, -lossDb / 10));
    return {
      ratio: 1,
      label: '1:1 Choke Balun',
      topology: 'Guanella Common-Mode Choke',
      coreRecommendation: highDuty ? '2× Stacked FT240-31 (disarankan)' : '1× FT240-31',
      coreCount: highDuty ? 2 : 1,
      wireSpec: 'Koaksial RG-400 PTFE (50 Ω, 1900 V)',
      turnsPrimary: 11,
      turnsSecondary: 11,
      windingsDetail: '11 lilit RG-400 crossover tengah (6 + 5) di toroid FT240-31',
      maxPowerSsbW: highDuty ? 1000 : 500,
      maxPowerDigitalW: highDuty ? 400 : 200,
      estimatedLossDb: lossDb,
      lossW,
      fluxWarning: txPowerW > 200 && duty === 'digital'
    };
  }

  if (ratio === 2) {
    const lossDb = freqMhz <= 14 ? 0.18 : 0.24;
    const lossW = txPowerW * (1 - Math.pow(10, -lossDb / 10));
    return {
      ratio: 2,
      label: '2:1 UNUN (2.25:1)',
      topology: 'Autotransformer Tap 2:3 (50 ↔ 112 Ω)',
      coreRecommendation: '2× Stacked FT240-43 (tahan 200 W kontinu)',
      coreCount: 2,
      wireSpec: 'Kawat email PTFE 1.8 mm (AWG 13) + selongsong Teflon',
      turnsPrimary: 8,
      turnsSecondary: 12,
      windingsDetail: '8 lilit primer + 4 lilit seri autotransformer (total 12 lilit, rasio impedansi 1:2.25)',
      maxPowerSsbW: 600,
      maxPowerDigitalW: 250,
      estimatedLossDb: lossDb,
      lossW,
      fluxWarning: txPowerW >= 250 && duty === 'digital'
    };
  }

  if (ratio === 4) {
    const lossDb = freqMhz <= 14 ? 0.22 : freqMhz <= 24 ? 0.3 : 0.36;
    const lossW = txPowerW * (1 - Math.pow(10, -lossDb / 10));
    return {
      ratio: 4,
      label: '4:1 UNUN',
      topology: 'Ruthroff Bifilar (50 ↔ 200 Ω)',
      coreRecommendation: '2× Stacked FT240-43 (beban 200 W aman)',
      coreCount: 2,
      wireSpec: '2× Kawat email 2.0 mm (AWG 12) + selongsong PTFE / RG-400',
      turnsPrimary: 12,
      turnsSecondary: 24,
      windingsDetail: '12 lilit bifilar terpilin rapat (2–3 putaran/cm), crossover di tengah inti',
      maxPowerSsbW: 500,
      maxPowerDigitalW: 220,
      estimatedLossDb: lossDb,
      lossW,
      fluxWarning: txPowerW > 220 && duty === 'digital'
    };
  }

  // 9:1 UNUN
  const lossDb = freqMhz <= 14 ? 0.32 : freqMhz <= 24 ? 0.42 : 0.55;
  const lossW = txPowerW * (1 - Math.pow(10, -lossDb / 10));
  return {
    ratio: 9,
    label: '9:1 UNUN',
    topology: 'Ruthroff Trifilar (50 ↔ 450 Ω)',
    coreRecommendation: '2× Stacked FT240-43 + lakban Kapton (wajib > 100 W)',
    coreCount: 2,
    wireSpec: '3× Kawat email PTFE 1.6 mm (AWG 14), insulasi ≥ 1 kV',
    turnsPrimary: 9,
    turnsSecondary: 27,
    windingsDetail: '9 lilit trifilar (3 warna berbeda disambung seri: ujung A → awal B → awal C)',
    maxPowerSsbW: 400,
    maxPowerDigitalW: 160,
    estimatedLossDb: lossDb,
    lossW,
    fluxWarning: txPowerW >= 180 && duty === 'digital'
  };
}

/**
 * Choose best UNUN ratio to bring rTotalOhm closest to 50 ohm.
 */
export function recommendUnunRatio(rTotalOhm: number): UnunRatio {
  const candidates: UnunRatio[] = [1, 2, 4, 9];
  const effRatio = (r: UnunRatio) => (r === 2 ? 2.25 : r);
  let best: UnunRatio = 1;
  let bestErr = Infinity;
  for (const c of candidates) {
    const seen = rTotalOhm / effRatio(c);
    const err = Math.abs(Math.log(Math.max(1, seen) / 50));
    if (err < bestErr) {
      bestErr = err;
      best = c;
    }
  }
  return best;
}

/**
 * Exact coil/capacitor calculation for given parameters at frequency fMhz
 */
export function analyzeAntenna(params: AntennaParams): AntennaResult {
  const band = getBandById(params.bandId);
  const f = params.freqMhz;
  const h = params.heightM;
  const aM = params.elementDiaMm / 2000;
  const waveM = C_LIGHT / f;

  // End-effect velocity factor for tubular vertical monopole
  const kEff = Math.min(0.975, Math.max(0.91, 1 - 0.165 / Math.log(Math.max(20, (2 * h) / aM))));
  const effWaveM = waveM * kEff;
  const beta = (2 * Math.PI) / effWaveM;
  // 4-spoke capacity hat with perimeter ring adds ~0.52 * diameter of equivalent top electrical length
  const topHatDiaCm = Math.max(0, params.topHatDiaCm || 0);
  const topHatEquivM = topHatDiaCm > 0 ? (topHatDiaCm / 100) * 0.52 : 0;
  const hTotalEff = h + topHatEquivM;
  const effRad = beta * hTotalEff;
  const electricalDeg = (effRad * 180) / Math.PI;

  const z0Ohm = 60 * (Math.log(Math.max(10, (2 * h) / aM)) - 1);
  const coilPosM =
    params.coilMount === 'base'
      ? 0.15
      : Math.min(h - 0.5, Math.max(0.15, params.coilPosM));

  // Unmatched bare vertical reactance (including top-hat extension)
  const xUnmatchedOhm = bareVerticalReactance(z0Ohm, effRad);

  // Required reactance at coil position to make feedpoint pure real (Xin = 0)
  const isShort = electricalDeg < 88.5;
  const isNearQuarter = electricalDeg >= 88.5 && electricalDeg <= 93.5;

  let reactanceOhm = 0;
  let requiredUh = 0;
  let seriesCapPf = 0;

  if (isShort) {
    const theta1 = beta * coilPosM;
    const theta2 = beta * (hTotalEff - coilPosM);
    const cot2 = Math.cos(theta2) / Math.max(0.02, Math.sin(theta2));
    const tan1 = Math.sin(theta1) / Math.max(0.02, Math.cos(theta1));
    reactanceOhm = Math.max(0, z0Ohm * (cot2 - tan1));
    requiredUh = reactanceOhm / (2 * Math.PI * f);
  } else if (isNearQuarter) {
    reactanceOhm = 0;
    requiredUh = 0;
  } else {
    // Longer than quarter-wave: feedpoint reactance is inductive (or capacitive past 180°)
    if (xUnmatchedOhm > 0 && params.matchMode !== 'unun_only') {
      reactanceOhm = -xUnmatchedOhm;
      seriesCapPf = 1e6 / (2 * Math.PI * f * xUnmatchedOhm);
    } else if (xUnmatchedOhm < -5 && params.matchMode !== 'unun_only') {
      // Between λ/2 and 3/4λ, input is capacitive again; small base coil cancels it
      reactanceOhm = -xUnmatchedOhm;
      requiredUh = reactanceOhm / (2 * Math.PI * f);
    }
  }
  const needsSeriesCap = seriesCapPf > 0;

  // Coil geometry via Wheeler formula
  const exactTurns = requiredUh > 0.05 ? solveTurnsForInductance(requiredUh, params.formerDiaMm, params.turnPitchMm) : 0;
  const turns = exactTurns > 0 ? Math.max(1, Math.round(exactTurns)) : 0;
  const actualUh = turns > 0 ? wheelerInductanceUh(params.formerDiaMm, turns, params.turnPitchMm) : 0;
  const windingLengthCm = turns > 0 ? (turns * params.turnPitchMm) / 10 : 0;
  const circumferenceM = (Math.PI * params.formerDiaMm) / 1000;
  const wireLengthM = turns > 0 ? turns * Math.sqrt(circumferenceM * circumferenceM + Math.pow(params.turnPitchMm / 1000, 2)) + 0.25 : 0;

  // Medhurst parasitic capacitance & Self-Resonant Frequency (SRF)
  const selfCapPf = turns > 0 ? medhurstSelfCapPf(params.formerDiaMm, windingLengthCm * 10) : 0;
  const srfMhz =
    actualUh > 0 && selfCapPf > 0 ? 159.155 / Math.sqrt(actualUh * selfCapPf) : 999;

  // Skin-effect AC resistance & Q_u of loading coil (copper wire with spacing proximity factor 1.35)
  let rAcOhm = 0;
  let qUnloaded = 0;
  if (turns > 0) {
    const rs = Math.sqrt((Math.PI * f * 1e6 * MU_0) / SIGMA_CU);
    const wireDiaM = params.wireDiaMm / 1000;
    const proximity = params.turnPitchMm / Math.max(0.5, params.wireDiaMm) < 1.35 ? 1.75 : 1.35;
    rAcOhm = (rs * wireLengthM * proximity) / (Math.PI * wireDiaM);
    // Add slight dielectric/former + clip contact resistance (PVC ~0.18 Ω, taps ~0.12 Ω)
    rAcOhm += 0.28;
    qUnloaded = (2 * Math.PI * f * actualUh) / Math.max(0.05, rAcOhm);
  }

  // Radiation & ground loss resistance
  const rRadOhm = computeRadiationResistance(h, isShort ? coilPosM : 0, effWaveM, effRad, topHatEquivM);
  const rGroundOhm = computeGroundLossResistance(
    f,
    params.radialLengthCm,
    params.radialCount,
    params.mountHeightM,
    params.radialAngleDeg,
    params.soil
  );
  const rCoilOhm = rAcOhm;
  const rTotalOhm = rRadOhm + rGroundOhm + rCoilOhm;

  // Determine UNUN ratio
  const recommendedUnun = recommendUnunRatio(rTotalOhm);
  const activeRatio: UnunRatio = params.autoUnun ? recommendedUnun : params.ununRatio;
  const effRatioFactor = activeRatio === 2 ? 2.25 : activeRatio;
  const unun = buildUnunSpec(activeRatio, f, params.txPowerW, params.dutyMode);

  // Impedance after coil/cap + UNUN
  const residualX =
    turns > 0 && isShort
      ? 2 * Math.PI * f * (actualUh - requiredUh)
      : params.matchMode === 'unun_only'
        ? xUnmatchedOhm
        : 0;

  let rSeen = rTotalOhm / effRatioFactor;
  let xSeen = residualX / effRatioFactor;

  // Optional base shunt-C or shunt-L (hairpin) micro-trim when matchMode='auto' to lock SWR ≤ 1.20
  let shuntMatchNh = 0;
  let shuntCapPf = 0;
  let useBaseMatch = false;
  let preTrimSwr = calcSwr(rSeen, xSeen, 50).swr;

  if (params.matchMode === 'auto' && preTrimSwr > 1.18) {
    // Classic L-match calculation to pull R_seen directly to 50 Ω!
    const zTarget = 50;
    if (rTotalOhm < zTarget && activeRatio === 1) {
      // Shunt inductor (hairpin) at base + slightly lengthened coil gives SWR ≈ 1.00–1.08!
      const qMatch = Math.sqrt(Math.max(0.01, zTarget / rTotalOhm - 1));
      const xShunt = zTarget / qMatch;
      shuntMatchNh = (xShunt / (2 * Math.PI * f)) * 1000;
      useBaseMatch = true;
      rSeen = 50;
      xSeen = residualX * 0.12; // tiny residual from practical tap precision
    } else if (rSeen < zTarget) {
      const qMatch = Math.sqrt(Math.max(0.01, zTarget / rSeen - 1));
      const xShunt = zTarget / qMatch;
      shuntMatchNh = (xShunt / (2 * Math.PI * f)) * 1000;
      useBaseMatch = true;
      rSeen = 50;
      xSeen = residualX * 0.12;
    } else if (rSeen > zTarget) {
      const qMatch = Math.sqrt(Math.max(0.01, rSeen / zTarget - 1));
      const xShuntCap = rSeen / qMatch;
      shuntCapPf = 1e6 / (2 * Math.PI * f * xShuntCap);
      useBaseMatch = true;
      rSeen = 50;
      xSeen = 0;
    }
  }

  const finalMatch = calcSwr(rSeen, xSeen, 50);
  const rawOnly = calcSwr(rTotalOhm / effRatioFactor, xUnmatchedOhm / effRatioFactor, 50);

  // Power & thermal budgets at TX power
  const ununNetPowerW = Math.max(0, params.txPowerW - unun.lossW);
  const feedCurrentRms = Math.sqrt(ununNetPowerW / Math.max(1, rTotalOhm));
  // Current at coil position (smaller than base current for center-loaded)
  const theta1 = beta * coilPosM;
  const coilCurrentFactor = isShort ? Math.max(0.55, Math.cos(theta1)) : 1.0;
  const coilCurrentA = turns > 0 ? feedCurrentRms * coilCurrentFactor : 0;
  const coilLossW = turns > 0 ? coilCurrentA * coilCurrentA * rCoilOhm : 0;
  const groundLossW = feedCurrentRms * feedCurrentRms * rGroundOhm;
  const radiatedW = Math.max(0, ununNetPowerW - coilLossW - groundLossW);
  const efficiencyPct = params.txPowerW > 0 ? (radiatedW / params.txPowerW) * 100 : 0;

  // Peak RF voltage across coil or series capacitor (I_pk * |X|)
  const effReact = turns > 0 ? 2 * Math.PI * f * actualUh : Math.abs(reactanceOhm);
  const peakVoltageV =
    turns > 0
      ? coilCurrentA * Math.SQRT2 * effReact
      : needsSeriesCap
        ? feedCurrentRms * Math.SQRT2 * Math.abs(xUnmatchedOhm)
        : 0;

  // Estimated steady-state coil temperature rise above ambient (convection cooling on open air)
  const coilSurfaceCm2 = turns > 0 ? Math.max(40, Math.PI * (params.formerDiaMm / 10) * windingLengthCm * 1.4) : 100;
  const tempRiseC = turns > 0 ? ((coilLossW * dutyFactor(params.dutyMode)) / coilSurfaceCm2) * 115 : 0;

  const reflectedW = params.txPowerW * finalMatch.gamma * finalMatch.gamma;
  const forwardVrms = Math.sqrt(params.txPowerW * 50);
  const forwardVpk = forwardVrms * Math.SQRT2;

  // Radial electrical length & tip voltage hint
  const radialElectricalDeg = (params.radialLengthCm / 100 / waveM) * 360;
  const radialTipVolts = feedCurrentRms * Math.SQRT2 * (180 / Math.max(12, radialElectricalDeg));

  // Frequency sweep across the selected band (121 points)
  const spanHalf = Math.max(0.06, (band.fEnd - band.fStart) * 0.65);
  const sweepStart = Math.max(band.fStart - (band.fEnd - band.fStart) * 0.12, f - spanHalf);
  const sweepEnd = Math.min(band.fEnd + (band.fEnd - band.fStart) * 0.12, f + spanHalf);
  const N = 120;
  const sweep: SweepPoint[] = [];

  // Center raw reactance of the tuned coil/cap configuration (for smooth deltaX sweep)
  let xAntCenter = 0;
  if (isShort) {
    const th1c = beta * coilPosM;
    const th2c = beta * (hTotalEff - coilPosM);
    const x2c = -z0Ohm * (Math.cos(th2c) / Math.max(0.02, Math.sin(th2c)));
    const xCoilC = 2 * Math.PI * f * actualUh;
    const numC = x2c + xCoilC + z0Ohm * Math.tan(th1c);
    const denC = z0Ohm - (x2c + xCoilC) * Math.tan(th1c);
    xAntCenter = Math.max(-1800, Math.min(1800, z0Ohm * (numC / (Math.abs(denC) < 1 ? 1 : denC))));
  } else if (isNearQuarter) {
    xAntCenter = xUnmatchedOhm;
  } else if (needsSeriesCap && seriesCapPf > 0) {
    xAntCenter = xUnmatchedOhm - 1e6 / (2 * Math.PI * f * seriesCapPf);
  } else if (turns > 0) {
    xAntCenter = xUnmatchedOhm + 2 * Math.PI * f * actualUh;
  } else {
    xAntCenter = xUnmatchedOhm;
  }

  for (let i = 0; i <= N; i++) {
    const fi = sweepStart + ((sweepEnd - sweepStart) * i) / N;
    const wi = (C_LIGHT / fi) * kEff;
    const bi = (2 * Math.PI) / wi;
    const radI = bi * hTotalEff;

    let xAntI = 0;
    if (isShort) {
      const th1 = bi * coilPosM;
      const th2 = bi * (hTotalEff - coilPosM);
      const x2 = -z0Ohm * (Math.cos(th2) / Math.max(0.02, Math.sin(th2)));
      const xCoilI = 2 * Math.PI * fi * actualUh;
      const num = x2 + xCoilI + z0Ohm * Math.tan(th1);
      const den = z0Ohm - (x2 + xCoilI) * Math.tan(th1);
      xAntI = Math.max(-1800, Math.min(1800, z0Ohm * (num / (Math.abs(den) < 1 ? 1 : den))));
    } else if (isNearQuarter) {
      xAntI = bareVerticalReactance(z0Ohm, radI);
    } else {
      const rawXi = bareVerticalReactance(z0Ohm, radI);
      if (needsSeriesCap && seriesCapPf > 0) {
        const xCapI = -1e6 / (2 * Math.PI * fi * seriesCapPf);
        xAntI = rawXi + xCapI;
      } else if (turns > 0) {
        xAntI = rawXi + 2 * Math.PI * fi * actualUh;
      } else {
        xAntI = rawXi;
      }
    }

    const rRadI = computeRadiationResistance(h, isShort ? coilPosM : 0, wi, radI, topHatEquivM);
    const rGI = computeGroundLossResistance(
      fi,
      params.radialLengthCm,
      params.radialCount,
      params.mountHeightM,
      params.radialAngleDeg,
      params.soil
    );
    const rFeedI = rRadI + rGI + rCoilOhm * Math.sqrt(fi / f);
    // Apply UNUN scaling + any active base L-match at center
    let rSeenI = rFeedI / effRatioFactor;
    let xSeenI = xAntI / effRatioFactor;

    if (useBaseMatch) {
      const deltaX = xAntI - xAntCenter;
      if (shuntMatchNh > 0) {
        // Step-up (R < 50): shunt inductor (b = -1/xL < 0) cancels capacitive series branch (-j*targetSeriesX)
        const xShift = (shuntMatchNh * 2 * Math.PI * fi) / 1000;
        const rCenterEff = rTotalOhm / effRatioFactor;
        const targetSeriesX = Math.sqrt(Math.max(0.01, rCenterEff * (50 - rCenterEff)));
        const xNetSeries = -targetSeriesX + deltaX / effRatioFactor;
        const rNetSeries = rFeedI / effRatioFactor;
        const denom1 = rNetSeries * rNetSeries + xNetSeries * xNetSeries;
        const g1 = rNetSeries / denom1;
        const b1 = -xNetSeries / denom1;
        const bShunt = -1 / Math.max(1, xShift);
        const bTot = b1 + bShunt;
        const y2 = g1 * g1 + bTot * bTot;
        rSeenI = g1 / y2;
        xSeenI = -bTot / y2;
      } else if (shuntCapPf > 0) {
        // Step-down (R > 50): shunt capacitor (xC < 0, b = +1/|xC| > 0) produces 50 - j*Q*50, cancelled by +j*Q*50 series
        const xC = -1e6 / (2 * Math.PI * fi * shuntCapPf);
        const rCenterEff = rTotalOhm / effRatioFactor;
        const qNeed = Math.sqrt(Math.max(0.01, rCenterEff / 50 - 1));
        const xSerComp = qNeed * 50;
        const xRawS = deltaX / effRatioFactor;
        const denom1 = rSeenI * rSeenI + xRawS * xRawS;
        const g1 = rSeenI / denom1;
        const b1 = -xRawS / denom1 - 1 / xC;
        const y2 = g1 * g1 + b1 * b1;
        rSeenI = g1 / y2;
        xSeenI = -b1 / y2 + xSerComp;
      }
    }

    const m = calcSwr(rSeenI, xSeenI, 50);
    sweep.push({
      freqMhz: fi,
      rFeedOhm: rFeedI,
      xFeedOhm: xAntI,
      rSeenOhm: rSeenI,
      xSeenOhm: xSeenI,
      swr: Math.min(10, m.swr),
      returnLossDb: m.returnLossDb,
      reflectedW: params.txPowerW * m.gamma * m.gamma
    });
  }

  // Compute bandwidth for SWR <= 1.2, 1.5, 2.0 (interpolating from closest min point)
  const calcBandwidthKhz = (threshold: number): number => {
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
    return Math.round((sweep[hi].freqMhz - sweep[lo].freqMhz) * 1000);
  };

  // Vertical Elevation Radiation Pattern (monopole over real finite ground)
  const elevationPattern: RadiationPoint[] = [];
  let maxRaw = 0;
  let takeoffAngleDeg = 20;
  const epsR = params.soil === 'lembab' ? 25 : params.soil === 'normal' ? 13 : 5;
  const hLambda = h / waveM;

  const rawVals: number[] = [];
  for (let deg = 0; deg <= 90; deg += 2) {
    const rad = (deg * Math.PI) / 180;
    const sinE = Math.sin(rad);
    const cosE = Math.cos(rad);
    // Monopole element factor for electrical length G = βh
    const G = Math.min(Math.PI * 1.45, Math.max(0.15, effRad));
    const elemDen = Math.max(0.08, cosE);
    const elem = Math.abs((Math.cos(G * sinE) - Math.cos(G)) / elemDen);
    // Vertical polarization Fresnel reflection attenuation factor near grazing angles
    const nRoot = Math.sqrt(Math.max(0.01, epsR - cosE * cosE));
    const gammaV = (epsR * sinE - nRoot) / (epsR * sinE + nRoot);
    const heightPhase = (4 * Math.PI * (params.mountHeightM / waveM) * sinE);
    const groundFactor = Math.sqrt(
      Math.max(0.02, 1 + gammaV * gammaV + 2 * Math.abs(gammaV) * Math.cos(heightPhase))
    );
    const pat = deg === 0 ? elem * 0.08 : elem * (0.55 + 0.45 * (groundFactor / 2));
    rawVals.push(pat);
    if (pat > maxRaw) {
      maxRaw = pat;
      takeoffAngleDeg = deg;
    }
  }
  const effDb = efficiencyPct > 1 ? 10 * Math.log10(efficiencyPct / 100) : -20;
  const directivityDbi = hLambda <= 0.3 ? 5.1 : hLambda <= 0.52 ? 6.2 : 4.8;
  const peakGainDbi = directivityDbi + effDb;

  rawVals.forEach((v, idx) => {
    const norm = maxRaw > 0 ? v / maxRaw : 0;
    elevationPattern.push({
      elevDeg: idx * 2,
      gainRel: norm,
      gainDbi: peakGainDbi + (norm > 0.01 ? 20 * Math.log10(norm) : -40)
    });
  });

  // Honest engineering warnings & Indonesian notes
  const warnings: string[] = [];
  const notes: string[] = [];

  if (peakVoltageV >= 2500) {
    warnings.push(
      `Tegangan puncak RF mencapai ${Math.round(peakVoltageV).toLocaleString('id-ID')} V pada 200 W! Wajib beri jarak antar-lilit minimal 2 mm dan gunakan dudukan akrilik/PTFE agar tidak terjadi loncatan bunga api (arcing).`
    );
  }
  if (tempRiseC >= 40) {
    warnings.push(
      `Estimasi kenaikan suhu koil ≈ +${Math.round(tempRiseC)} °C pada mode ${params.dutyMode.toUpperCase()}. Pakai kawat ≥ 2.5 mm telanjang/email tahan panas (Kelas H) & hindari pipa PVC tipis.`
    );
  }
  if (turns > 0 && srfMhz < f * 2.2) {
    warnings.push(
      `SRF koil (${srfMhz.toFixed(1)} MHz) terlalu dekat dengan frekuensi kerja (${f.toFixed(2)} MHz). Perlebar jarak antar-lilit (pitch) atau kecilkan diameter koker.`
    );
  }
  if (params.bandId === '80m') {
    warnings.push(
      'Pada 80m, 4 radial 125 cm hanya ≈ 0.015λ sehingga rugi tanah tinggi (efisiensi rendah) dan bandwidth SWR ≤ 1.2 sangat sempit. Wajib 1:1 common-mode choke sebelum koaksial ke transceiver.'
    );
  }
  if (unun.fluxWarning) {
    warnings.push(
      `Pada ${params.txPowerW} W mode ${params.dutyMode.toUpperCase()} (duty 100%), inti ${unun.coreRecommendation} berisiko panas. Gunakan 2× stacked FT240 dengan kabel RG-400 PTFE.`
    );
  }
  if (finalMatch.swr > 1.22) {
    warnings.push(
      `Tanpa elemen penyesuai tambahan (mode ${params.matchMode}), SWR masih ${finalMatch.swr.toFixed(2)}. Aktifkan mode "Otomatis (Target SWR ≤ 1.2)" atau ubah rasio UNUN ke ${recommendedUnun}:1.`
    );
  }

  if (params.radialLengthCm <= 125 && params.radialCount <= 4) {
    notes.push(
      `Radial ${params.radialCount} × ${params.radialLengthCm} cm (${radialElectricalDeg.toFixed(1)}° listrik) bersifat sangat pendek di HF. Untuk memangkas rugi tanah drastis, naikkan jumlah/panjang radial atau gunakan mode "Maksimal · Rendah Rugi".`
    );
  } else if (topHatEquivM > 0 && isShort) {
    notes.push(
      `Top-Hat Ø${topHatDiaCm} cm menambah panjang listrik efektif ≈ +${topHatEquivM.toFixed(2)} m, sehingga induktansi koil lebih kecil, arus lebih merata, dan efisiensi pancar lebih tinggi.`
    );
  }
  if (useBaseMatch && shuntMatchNh > 0) {
    notes.push(
      `Agar SWR tepat ≤ 1.20, tambahkan lilitan shunt/hairpin ${Math.round(shuntMatchNh)} nH (≈ 2–3 lilit Ø 25 mm kawat 2.5 mm) paralel dari feedpoint ke ground radial.`
    );
  } else if (useBaseMatch && shuntCapPf > 0) {
    notes.push(
      `Agar SWR turun ≤ 1.20 dari ${rawOnly.swr.toFixed(2)}, tambahkan kapasitor paralel ${Math.round(shuntCapPf)} pF (rating ≥ 3 kV) di pangkal feedpoint.`
    );
  }
  if (needsSeriesCap && seriesCapPf > 0) {
    notes.push(
      `Di ${f.toFixed(2)} MHz, tiang ${h.toFixed(1)} m${topHatEquivM > 0 ? ' + top-hat' : ''} lebih panjang dari ¼λ (bersifat induktif). Bypass koil dan pasang kapasitor seri ${seriesCapPf.toFixed(0)} pF (silver mica / doorknob ≥ ${Math.max(3, Math.ceil((peakVoltageV * 1.5) / 1000))} kV).`
    );
  }
  if (isNearQuarter) {
    notes.push(
      `Panjang ${h.toFixed(1)} m${topHatEquivM > 0 ? ' + top-hat' : ''} sudah mendekati ¼λ alami di ${band.label} — cukup bypass koil tanpa kapasitor tambahan.`
    );
  }

  return {
    params,
    band,
    wavelengthM: waveM,
    effWavelengthM: effWaveM,
    electricalDeg,
    z0Ohm,
    effectiveCoilPosM: coilPosM,
    topHatEquivM,
    rRadOhm,
    rGroundOhm,
    rCoilOhm,
    rTotalOhm,
    xUnmatchedOhm,
    rMatchedOhm: rSeen,
    xMatchedOhm: xSeen,
    shuntMatchNh,
    shuntCapPf,
    useBaseMatch,
    swr: finalMatch.swr,
    rawUnunSwr: rawOnly.swr,
    returnLossDb: finalMatch.returnLossDb,
    reflectedW,
    forwardVrms,
    forwardVpk,
    efficiencyPct,
    radiatedW,
    groundLossW,
    coilLossW,
    ununLossW: unun.lossW,
    bandwidth12Khz: calcBandwidthKhz(1.2),
    bandwidth15Khz: calcBandwidthKhz(1.5),
    bandwidth20Khz: calcBandwidthKhz(2.0),
    radialElectricalDeg,
    radialTipVolts,
    meetsTargetSwr: finalMatch.swr <= 1.2,
    coil: {
      requiredUh,
      reactanceOhm,
      seriesCapPf,
      turns,
      exactTurns,
      windingLengthCm,
      wireLengthM,
      selfCapPf,
      srfMhz,
      qUnloaded,
      rAcOhm,
      coilLossW,
      peakVoltageV,
      coilCurrentA,
      tempRiseC,
      isBypassed: isNearQuarter,
      needsSeriesCap,
      srfSafe: turns === 0 || srfMhz >= f * 2.2
    },
    unun,
    recommendedUnun,
    sweep,
    elevationPattern,
    takeoffAngleDeg,
    peakGainDbi,
    warnings,
    notes
  };
}

/**
 * Compute all-band summary matrix with current physical geometry
 */
export function computeAllBandsMatrix(base: AntennaParams): AntennaResult[] {
  return AMATEUR_BANDS.map((band) =>
    analyzeAntenna({
      ...base,
      bandId: band.id,
      freqMhz: band.fCenter
    })
  );
}
