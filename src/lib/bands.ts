export interface BandPreset {
  id: string;
  short: string;
  band: string;
  mode: string;
  ch: string;
  label: string;
  note: string;
}

export const BAND_PRESETS: BandPreset[] = [
  { id: '160m', short: '1.8', band: '160m', mode: 'LSB', ch: '1.850.000', label: '160m LSB', note: 'Top band malam' },
  { id: '80m', short: '3.5', band: '80m', mode: 'LSB', ch: '3.860.000', label: '80m LSB', note: 'Nusantara malam' },
  { id: '40m', short: '7', band: '40m', mode: 'LSB', ch: '7.070.000', label: '40m LSB', note: 'Utama lokal/DX' },
  { id: '30m', short: '10', band: '30m', mode: 'CW', ch: '10.120.000', label: '30m CW', note: 'WARC CW' },
  { id: '20m', short: '14', band: '20m', mode: 'USB', ch: '14.195.000', label: '20m USB', note: 'DX Watch' },
  { id: '17m', short: '18', band: '17m', mode: 'USB', ch: '18.140.000', label: '17m USB', note: 'WARC tenang' },
  { id: '15m', short: '21', band: '15m', mode: 'USB', ch: '21.300.000', label: '15m USB', note: 'Siang / DX' },
  { id: '12m', short: '24', band: '12m', mode: 'USB', ch: '24.950.000', label: '12m USB', note: 'WARC tinggi' },
  { id: '10m', short: '28', band: '10m', mode: 'USB', ch: '28.500.000', label: '10m USB', note: 'Bukaan solar' }
];

export const MODES = ['LSB', 'USB', 'CW', 'AM'] as const;
export const FILTERS = ['FIL1 3.0k', 'FIL2 2.4k', 'FIL3 1.8k', 'FIL4 0.5k'] as const;
export const STEPS_HZ = [100, 1000, 5000, 10000] as const;
export const SPANS_KHZ = [25, 50, 100, 250] as const;

export function formatStepLabel(stepHz: number): string {
  return stepHz >= 1000 ? `${stepHz / 1000}kHz` : `${stepHz}Hz`;
}

export function inferBandLabel(ch: string): string {
  const f = parseFloat(ch);
  if (!Number.isFinite(f)) return 'HF SSB';
  if (f >= 1.8 && f < 2.0) return '160m LSB';
  if (f >= 3.5 && f < 4.0) return '80m LSB';
  if (f >= 7.0 && f < 7.3) return '40m LSB';
  if (f >= 10.1 && f < 10.15) return '30m CW';
  if (f >= 14.0 && f < 14.35) return '20m USB';
  if (f >= 18.068 && f < 18.168) return '17m USB';
  if (f >= 21.0 && f < 21.45) return '15m USB';
  if (f >= 24.89 && f < 24.99) return '12m USB';
  if (f >= 28.0 && f < 29.7) return '10m USB';
  return 'HF SSB';
}

export function inferBandName(ch: string): string {
  return inferBandLabel(ch).split(' ')[0] || 'HF';
}

export function formatMhz(hz: number): string {
  const clamped = Math.max(1000000, Math.min(30000000, Math.round(hz)));
  const mhz = Math.floor(clamped / 1000000);
  const khz = Math.floor((clamped % 1000000) / 1000);
  const rem = clamped % 1000;
  return `${mhz}.${String(khz).padStart(3, '0')}.${String(rem).padStart(3, '0')}`;
}

export function parseMhzToHz(ch: string): number {
  const parts = ch.replace(/,/g, '.').replace(/[^0-9.]/g, '').split('.');
  const mhz = Number(parts[0] || 0);
  const khz = Number((parts[1] || '0').padEnd(3, '0').slice(0, 3));
  const hz = Number((parts[2] || '0').padEnd(3, '0').slice(0, 3));
  if (!Number.isFinite(mhz)) return 7070000;
  return mhz * 1000000 + khz * 1000 + hz;
}

export function formatEdgeMhz(hz: number): string {
  return (hz / 1000000).toFixed(3);
}
