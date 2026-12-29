export interface LiveSdrNode {
  id: string;
  label: string;
  country: string;
  region: string;
  bands: string;
  url: string;
  note: string;
  supportsHashTune: boolean;
}

// Empirically verified HTTPS OpenWebRX/OpenWebRX+ stations WITH active HF bands (<= 30 MHz)
// Non-HF nodes (VHF/UHF only) removed after status.json audit.
// Source: https://www.receiverbook.de/map
export const LIVE_SDR_NODES: LiveSdrNode[] = [
  {
    id: 'au-vk4dl',
    label: 'VK4DL/SDR2',
    country: 'Australia',
    region: 'AU',
    bands: '160m–10m',
    url: 'https://sdr2.vk4dl.com/',
    note: '13 profil HF amatir lengkap (Queensland, Australia)',
    supportsHashTune: true
  },
  {
    id: 'us-w6mfb',
    label: 'W6MFB',
    country: 'Amerika',
    region: 'US',
    bands: '160m–10m',
    url: 'https://fullerton.w6mfb.com/',
    note: '16 profil HF lengkap + broadcast SW (California, AS)',
    supportsHashTune: true
  },
  {
    id: 'vn-vietanh',
    label: 'Vietanh SDR',
    country: 'Vietnam',
    region: 'VN',
    bands: '160m–10m',
    url: 'https://sdr.maytinhvietanh.id.vn/',
    note: '13 profil HF + marine (Hanoi, Vietnam)',
    supportsHashTune: true
  },
  {
    id: 'id-bandung',
    label: 'YD1GGQ',
    country: 'Indonesia',
    region: 'ID',
    bands: '1–30 MHz',
    url: 'https://yd1ggq.my.id/',
    note: '28 profil 1–30 MHz (Bandung; antena HF sedang disempurnakan)',
    supportsHashTune: true
  },
  {
    id: 'si-s52mp',
    label: 'S52MP',
    country: 'Slovenia',
    region: 'SI',
    bands: '20m & 10m',
    url: 'https://sdr.v4.si/',
    note: 'OpenWebRX+ Eropa Tengah (14 MHz & 28 MHz)',
    supportsHashTune: true
  },
  {
    id: 'ch-hb9heh',
    label: 'HB9HEH',
    country: 'Swiss',
    region: 'CH',
    bands: '10m',
    url: 'https://hasenberg01.openwebrx.ch/',
    note: 'OpenWebRX+ Hasenberg 700m (26.5–28.9 MHz)',
    supportsHashTune: true
  }
];

export const RECEIVERBOOK_MAP_URL = 'https://www.receiverbook.de/map';

export function normalizeRxMode(mode: string, freqHz: number): string {
  const m = mode.toUpperCase();
  if (m === 'CW') return 'cw';
  if (m === 'AM') return 'am';
  if (m === 'FM' || m === 'NFM') return 'nfm';
  if (m === 'LSB') return 'lsb';
  if (m === 'USB' || m === 'FT8' || m === 'FT4' || m === 'RTTY' || m === 'PSK' || m === 'DIGI') {
    return 'usb';
  }
  return freqHz < 10_000_000 ? 'lsb' : 'usb';
}

export function buildOpenWebRxUrl(baseUrl: string, freqHz: number, mode: string): string {
  const cleanHz = Math.round(freqHz);
  const mod = normalizeRxMode(mode, cleanHz);
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${cleanBase}#freq=${cleanHz},mod=${mod}`;
}

export function buildTwenteTuneUrl(freqKhz: number, mode: string): string {
  const m = mode.toUpperCase();
  const sdrMode =
    m === 'CW' ? 'cw' : m === 'AM' ? 'am' : m === 'FM' ? 'fm' : freqKhz < 10000 ? 'lsb' : 'usb';
  return `http://websdr.ewi.utwente.nl:8901/?tune=${freqKhz.toFixed(1)}${sdrMode}`;
}
