export type BudgetTierId = 'hemat' | 'rekomendasi' | 'serius';

export interface TierOption {
  id: BudgetTierId;
  label: string;
  subtitle: string;
  summary: string;
  audioMethod: string;
  uptimeTarget: string;
}

export interface GatewayPart {
  id: string;
  no: number;
  name: string;
  spec: string;
  category: 'Perangkat Utama' | 'Interface Audio' | 'Daya & Pendingin' | 'Antena & Kabel';
  qty: number;
  unitPriceMin: number;
  unitPriceMax: number;
  ownedByDefault?: boolean;
  tiers: BudgetTierId[];
  required: boolean;
  note: string;
}

export interface WorkflowStep {
  phase: string;
  title: string;
  summary: string;
  tasks: string[];
  codeRef?: string;
}

export interface FlowNode {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  detail: string;
  metricLabel: string;
  metricValue: string;
  direction: 'Internet' | 'Server' | 'Gateway' | 'RF 2m';
}

export const TIER_OPTIONS: TierOption[] = [
  {
    id: 'hemat',
    label: 'Paket Hemat',
    subtitle: 'Mulai cepat pakai VOX HP bekas',
    summary: 'Memakai kabel APRS-K1 langsung ke HP Android bekas. Cocok untuk uji coba link dan pemakaian berkala.',
    audioMethod: 'VOX (Software + HT)',
    uptimeTarget: 'Uji coba / Harian ringan'
  },
  {
    id: 'rekomendasi',
    label: 'Paket Rekomendasi',
    subtitle: 'Audio bersih & minim dengung',
    summary: 'Ditambah isolator audio, battery eliminator, kipas pendingin, dan antena luar agar bersih tanpa hum atau panas berlebih.',
    audioMethod: 'Isolator Trafo + VOX/PTT',
    uptimeTarget: 'Siaga 12–24 jam/hari'
  },
  {
    id: 'serius',
    label: 'Paket Serius 24/7',
    subtitle: 'Stabil untuk node komunitas',
    summary: 'Menggunakan interface USB PTT optocoupler (anti-delay VOX) dan antena J-Pole/Slim Jim luar ruangan permanen.',
    audioMethod: 'Hardware PTT + COS',
    uptimeTarget: 'Operasi kontinu 24/7'
  }
];

export const GATEWAY_PARTS: GatewayPart[] = [
  {
    id: 'ht-2m',
    no: 1,
    name: 'HT 2 Meter Band (VHF)',
    spec: '144–148 MHz FM, colokan Kenwood 2-pin, fitur VOX & TOT (mis. Baofeng UV-5R / UV-82)',
    category: 'Perangkat Utama',
    qty: 1,
    unitPriceMin: 220000,
    unitPriceMax: 350000,
    ownedByDefault: true,
    tiers: ['hemat', 'rekomendasi', 'serius'],
    required: true,
    note: 'Atur daya Low/Mid agar final RF tidak cepat panas saat standby lama.'
  },
  {
    id: 'hp-gateway',
    no: 2,
    name: 'HP Android Bekas (Node Gateway)',
    spec: 'Android 9+, RAM 2–3 GB, Chrome terbaru, Wi-Fi stabil, layar bisa auto-dim',
    category: 'Perangkat Utama',
    qty: 1,
    unitPriceMin: 350000,
    unitPriceMax: 550000,
    ownedByDefault: true,
    tiers: ['hemat', 'rekomendasi'],
    required: true,
    note: 'Bisa memakai HP lama yang layarnya masih responsif dan tersambung Wi-Fi.'
  },
  {
    id: 'mini-pc',
    no: 3,
    name: 'Mini PC / STB Linux Bekas',
    spec: 'STB B860H / HG680P (Armbian) atau Mini PC bekas dengan port USB stabil',
    category: 'Perangkat Utama',
    qty: 1,
    unitPriceMin: 200000,
    unitPriceMax: 450000,
    ownedByDefault: false,
    tiers: ['serius'],
    required: true,
    note: 'Lebih tahan nyala 24/7 tanpa risiko baterai kembung dibanding HP.'
  },
  {
    id: 'aprs-k1',
    no: 4,
    name: 'Kabel Interface APRS-K1',
    spec: 'Kenwood 2-pin (2.5mm + 3.5mm) ke jack 3.5mm TRRS HP (standar CTIA)',
    category: 'Interface Audio',
    qty: 1,
    unitPriceMin: 75000,
    unitPriceMax: 120000,
    tiers: ['hemat', 'rekomendasi'],
    required: true,
    note: 'Opsi DIY solder sendiri dari 2 jack bekas hanya sekitar Rp25.000.'
  },
  {
    id: 'otg-dac',
    no: 5,
    name: 'Adapter USB-C ke 3.5mm TRRS',
    spec: 'Support Mic + Headphone (DAC bawaan, bukan audio output saja)',
    category: 'Interface Audio',
    qty: 1,
    unitPriceMin: 35000,
    unitPriceMax: 85000,
    tiers: ['hemat', 'rekomendasi'],
    required: false,
    note: 'Wajib hanya bila HP gateway tidak memiliki lubang jack audio 3.5mm.'
  },
  {
    id: 'ground-isolator',
    no: 6,
    name: 'Ground Loop Isolator Audio 3.5mm',
    spec: 'Trafo isolasi audio 1:1 (600Ω) penghilang dengung/hum & proteksi arus',
    category: 'Interface Audio',
    qty: 1,
    unitPriceMin: 35000,
    unitPriceMax: 65000,
    tiers: ['rekomendasi'],
    required: true,
    note: 'Sangat disarankan agar tidak muncul dengung ketika HT dan HP sama-sama dicas.'
  },
  {
    id: 'usb-ptt',
    no: 7,
    name: 'Modul Interface USB Audio + PTT',
    spec: 'USB soundcard + optocoupler PC817 / rangkaian transistor RTS-DTR / AIOC',
    category: 'Interface Audio',
    qty: 1,
    unitPriceMin: 160000,
    unitPriceMax: 290000,
    tiers: ['serius'],
    required: true,
    note: 'Menggantikan VOX dengan PTT hardware sehingga huruf pertama suara tidak terpotong.'
  },
  {
    id: 'batt-elim',
    no: 8,
    name: 'Battery Eliminator HT',
    spec: 'DC coupler pengganti baterai HT (input 12V atau adaptor colok langsung)',
    category: 'Daya & Pendingin',
    qty: 1,
    unitPriceMin: 55000,
    unitPriceMax: 95000,
    tiers: ['rekomendasi', 'serius'],
    required: true,
    note: 'Mencegah baterai HT cepat drop atau menggelembung karena nyala terus.'
  },
  {
    id: 'psu-12v',
    no: 9,
    name: 'Adaptor / PSU 12V 2A–3A Stabil',
    spec: 'Adaptor switching teregulasi rendah ripple (atau pakai charger bawaan)',
    category: 'Daya & Pendingin',
    qty: 1,
    unitPriceMin: 45000,
    unitPriceMax: 85000,
    tiers: ['rekomendasi', 'serius'],
    required: true,
    note: 'Pasok daya untuk battery eliminator HT dan kipas kecil.'
  },
  {
    id: 'fan-5v',
    no: 10,
    name: 'Kipas Pendingin Mini 5V USB',
    spec: 'Ukuran 6×6 cm atau 8×8 cm, taruh di belakang bodi HT',
    category: 'Daya & Pendingin',
    qty: 1,
    unitPriceMin: 15000,
    unitPriceMax: 30000,
    tiers: ['rekomendasi', 'serius'],
    required: false,
    note: 'Menjaga suhu final RF HT tetap aman saat sering memancar.'
  },
  {
    id: 'antenna-vhf',
    no: 11,
    name: 'Antena Luar VHF 2m Band',
    spec: 'J-Pole / Slim Jim / Ground Plane 144–148 MHz (rakitan lokal atau pabrik)',
    category: 'Antena & Kabel',
    qty: 1,
    unitPriceMin: 60000,
    unitPriceMax: 180000,
    tiers: ['rekomendasi', 'serius'],
    required: true,
    note: 'Jauh lebih efektif dibanding antena standar bawaan HT (rubber duck).'
  },
  {
    id: 'coax-rg58',
    no: 12,
    name: 'Kabel Koaksial RG-58 + Konektor',
    spec: 'Panjang 5–10 m + konektor SMA Female/Male sesuai bodi HT ke antena luar',
    category: 'Antena & Kabel',
    qty: 1,
    unitPriceMin: 55000,
    unitPriceMax: 110000,
    tiers: ['rekomendasi', 'serius'],
    required: true,
    note: 'Tambahkan pigtail fleksibel pendek agar konektor HT tidak cepat aus.'
  },
  {
    id: 'cable-clip',
    no: 13,
    name: 'Stand HP, Kabel Ties & Stopkontak',
    spec: 'Aksesori perapian instalasi meja/dinding dan proteksi colokan listrik',
    category: 'Daya & Pendingin',
    qty: 1,
    unitPriceMin: 25000,
    unitPriceMax: 50000,
    tiers: ['hemat', 'rekomendasi', 'serius'],
    required: false,
    note: 'Opsional; sebagian besar biasanya sudah tersedia di rumah.'
  }
];

export const FLOW_NODES: FlowNode[] = [
  {
    id: 'user-hp',
    step: '01',
    title: 'HP Pengguna',
    subtitle: 'Browser qso.my.id',
    detail: 'Anda membuka qso.my.id dari HP di mana saja (4G/Wi-Fi), memilih kanal 2m (mis. 145.500 MHz FM), lalu menekan tombol PTT.',
    metricLabel: 'Audio Codec',
    metricValue: '16 kHz μ-law',
    direction: 'Internet'
  },
  {
    id: 'wss-server',
    step: '02',
    title: 'Server qso.my.id',
    subtitle: 'WebSocket + Durable Object',
    detail: 'Meneruskan perintah kontrol (ptt, release, granted, busy, timeout 60s) dan paket audio biner 20 ms secara dua arah dengan latensi rendah.',
    metricLabel: 'Ukuran Paket',
    metricValue: '320 byte / 20 ms',
    direction: 'Server'
  },
  {
    id: 'node-gw',
    step: '03',
    title: 'HP / STB Gateway',
    subtitle: 'Mode Gateway Otomatis',
    detail: 'Perangkat rumah yang login memakai token khusus GATEWAY. Saat ada TX dari HP pengguna, audio langsung diputar ke interface HT; saat HT menerima suara, audio dikirim balik ke server.',
    metricLabel: 'Hemat Kuota',
    metricValue: '~16 KB/dtk aktif',
    direction: 'Gateway'
  },
  {
    id: 'interface',
    step: '04',
    title: 'Interface Audio & PTT',
    subtitle: 'APRS-K1 / Isolator / USB PTT',
    detail: 'Menyesuaikan level speaker HT agar tidak memekakkan mic HP, memutus dengung ground loop, dan memicu tombol TX HT lewat VOX atau optocoupler PTT.',
    metricLabel: 'Isolasi Hum',
    metricValue: 'Trafo 1:1 600Ω',
    direction: 'Gateway'
  },
  {
    id: 'ht-radio',
    step: '05',
    title: 'HT 2m Band + Antena',
    subtitle: '144–148 MHz FM',
    detail: 'Memancarkan suara dari internet ke udara (TX) dan menangkap sinyal radio lokal (RX) melalui antena luar untuk dikirim balik ke HP Anda.',
    metricLabel: 'Batas Aman',
    metricValue: 'TOT 60 detik',
    direction: 'RF 2m'
  }
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    phase: 'Tahap 1',
    title: 'Ubah Konfigurasi Kanal qso.my.id ke 2m Band',
    summary: 'Saat ini server.ts dan bands.ts di qso.my.id masih dibatasi rentang HF (1–30 MHz). Tambahkan dukungan VHF 144–148 MHz FM.',
    codeRef: 'server.ts · src/lib/bands.ts',
    tasks: [
      'Tambahkan rentang 144.000–148.000 MHz dengan mode FM di fungsi inferBand() pada server.ts.',
      'Naikkan batas atas formatMhz() di src/lib/bands.ts dari 30.000.000 Hz menjadi 148.000.000 Hz.',
      'Tambahkan preset kanal 2m FM lokal (mis. 145.500, 145.000, 144.800) agar HP pengguna bisa langsung pilih.'
    ]
  },
  {
    phase: 'Tahap 2',
    title: 'Tambahkan Mode Gateway pada Klien Web',
    summary: 'Sediakan akses khusus node rumah (mis. akun/kode akses GATEWAY) yang berjalan setengah-dupleks otomatis dua arah.',
    codeRef: 'src/lib/audioEngine.ts · src/App.tsx',
    tasks: [
      'Saat menerima audio dari HP pengguna: putar otomatis ke output jack menuju input Mic HT (matikan suara roger beep ke udara).',
      'Saat ada audio masuk dari speaker HT melewati ambang Squelch/VOX: kirim otomatis perintah { t: "ptt" } lalu stream audio ke kanal.',
      'Pasang mekanisme hang-time 0,6–1,0 detik dan tetap aktifkan batas TOT 60 detik di server maupun di HT.'
    ]
  },
  {
    phase: 'Tahap 3',
    title: 'Rakit & Pasang Hardware Interface di Rumah',
    summary: 'Hubungkan HP Android bekas (atau STB Linux) ke HT 2m band dan antena luar dengan jalur catu daya terpisah yang rapi.',
    tasks: [
      'Pasang battery eliminator pada HT dan matikan penghemat daya/tidur layar pada HP gateway (pakai kecerahan minimum).',
      'Sambungkan kabel APRS-K1 (Kenwood 2-pin ke 3.5mm TRRS) melewati Ground Loop Isolator bila muncul suara dengung.',
      'Naikkan antena luar VHF (J-Pole / Slim Jim / Ground Plane) sejauh mungkin dari HP gateway dan router Wi-Fi agar bebas interferensi RF.'
    ]
  },
  {
    phase: 'Tahap 4',
    title: 'Kalibrasi Audio, Squelch, VOX & Pengaman Legal',
    summary: 'Kunci keberhasilan link HP ke HT ada pada keseimbangan volume, sensivitas VOX, dan pengaman agar tidak mengunci frekuensi.',
    tasks: [
      'Mulai volume HP gateway dan volume HT dari 20–30%, lalu uji TX/RX bergantian sambil memantau agar suara tidak pecah (over-deviated).',
      'Atur Squelch HT sedikit di atas lantai noise (level 3–5) agar bunyi desis tidak memicu pengiriman audio kosong ke internet.',
      'Wajib aktifkan TOT 60 detik di menu HT, atur daya Low/Mid, serta pastikan frekuensi 2m yang dipakai sesuai izin resmi (ORARI/ketentuan lokal).'
    ]
  }
];

export function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}
