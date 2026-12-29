export type UnarLevel = 'siaga' | 'penggalang' | 'penegak';
export type UnarSubject =
  | 'Pancasila'
  | 'Peraturan Radio'
  | 'Teknik Radio'
  | 'Bahasa Inggris';

export interface UnarQuestion {
  id: string;
  level: UnarLevel;
  subject: UnarSubject;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface UnarArticle {
  id: string;
  category: UnarSubject | 'Panduan Ujian';
  title: string;
  readTime: string;
  updatedAt: string;
  excerpt: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
}

export interface TierSummary {
  level: UnarLevel;
  name: string;
  intlName: string;
  prefixes: string;
  vhfMaxPower: string;
  hfMaxPower: string;
  examSubjects: string;
  description: string;
}

export interface QCodeEntry {
  code: string;
  question: string;
  answer: string;
}

export interface PhoneticEntry {
  letter: string;
  word: string;
  pronunciation: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

export const TIER_SUMMARIES: TierSummary[] = [
  {
    level: 'siaga',
    name: 'Tingkat Siaga',
    intlName: 'General',
    prefixes: 'YD / YG',
    vhfMaxPower: '75 W',
    hfMaxPower: '100 W',
    examSubjects: 'Pancasila · Peraturan Radio · Teknik Radio Dasar',
    description: 'Pintu masuk pemula amatir radio. Diizinkan beroperasi pada sebagian band HF, VHF 2m, dan UHF 70cm.'
  },
  {
    level: 'penggalang',
    name: 'Tingkat Penggalang',
    intlName: 'Advanced',
    prefixes: 'YC / YF',
    vhfMaxPower: '200 W',
    hfMaxPower: '500 W',
    examSubjects: 'Pancasila · Peraturan · Teknik Menengah · Bahasa Inggris',
    description: 'Tingkat menengah dengan akses band dan daya pancar lebih luas untuk komunikasi lokal maupun DX internasional.'
  },
  {
    level: 'penegak',
    name: 'Tingkat Penegak',
    intlName: 'Extra Class',
    prefixes: 'YB / YE',
    vhfMaxPower: '500 W',
    hfMaxPower: '1000 W',
    examSubjects: 'Seluruh Materi Lanjut · Bahasa Inggris · Uji Kode Morse (CW)',
    description: 'Tingkat tertinggi dengan hak penuh di seluruh band amatir radio dan seluruh moda komunikasi termasuk eksperimen.'
  }
];

export const UNAR_QUESTIONS: UnarQuestion[] = [
  // SIAGA (10)
  {
    id: 's-1',
    level: 'siaga',
    subject: 'Peraturan Radio',
    question: 'Prefiks tanda panggilan (callsign) resmi untuk pemegang IAR Tingkat Siaga di Indonesia adalah...',
    options: ['YB atau YE', 'YC atau YF', 'YD atau YG', 'YH atau YI'],
    correctIndex: 2,
    explanation: 'Prefiks YD dan YG digunakan untuk Izin Amatir Radio (IAR) Tingkat Siaga. YC/YF untuk Penggalang, dan YB/YE untuk Penegak.'
  },
  {
    id: 's-2',
    level: 'siaga',
    subject: 'Peraturan Radio',
    question: 'Undang-undang Republik Indonesia yang menjadi dasar hukum penyelenggaraan telekomunikasi adalah...',
    options: ['UU No. 32 Tahun 2002', 'UU No. 36 Tahun 1999', 'UU No. 11 Tahun 2008', 'UU No. 24 Tahun 2009'],
    correctIndex: 1,
    explanation: 'UU No. 36 Tahun 1999 tentang Telekomunikasi mengatur penggunaan spektrum frekuensi radio, termasuk kegiatan amatir radio.'
  },
  {
    id: 's-3',
    level: 'siaga',
    subject: 'Peraturan Radio',
    question: 'Apa arti kode Q "QTH" dalam komunikasi amatir radio?',
    options: ['Frekuensi kerja Anda', 'Lokasi atau posisi stasiun', 'Kekuatan sinyal penerima', 'Gangguan petir/atmosfer'],
    correctIndex: 1,
    explanation: 'QTH berarti lokasi/alamat stasiun ("Di mana lokasi Anda?" atau "Lokasi saya di...").'
  },
  {
    id: 's-4',
    level: 'siaga',
    subject: 'Peraturan Radio',
    question: 'Dalam alfabet fonetik internasional, huruf "Q", "S", dan "O" dieja sebagai...',
    options: ['Queen, Sugar, Ocean', 'Quebec, Sierra, Oscar', 'Quito, Sigma, Omega', 'Quick, Bravo, Oscar'],
    correctIndex: 1,
    explanation: 'Standar ITU/NATO fonetik internasional untuk QSO adalah Quebec – Sierra – Oscar.'
  },
  {
    id: 's-5',
    level: 'siaga',
    subject: 'Teknik Radio',
    question: 'Jika sebuah lampu dialiri arus 2 Ampere dengan hambatan 6 Ohm, berapa tegangan (Volt) menurut Hukum Ohm?',
    options: ['3 Volt', '8 Volt', '12 Volt', '0,33 Volt'],
    correctIndex: 2,
    explanation: 'Berdasarkan Hukum Ohm: V = I × R = 2 A × 6 Ω = 12 Volt.'
  },
  {
    id: 's-6',
    level: 'siaga',
    subject: 'Teknik Radio',
    question: 'Komponen elektronika yang berfungsi menyearahkan arus bolak-balik (AC) menjadi arus searah (DC) adalah...',
    options: ['Resistor', 'Kapasitor', 'Dioda', 'Induktor'],
    correctIndex: 2,
    explanation: 'Dioda hanya mengalirkan arus listrik ke satu arah sehingga dipakai sebagai penyearah pada catu daya.'
  },
  {
    id: 's-7',
    level: 'siaga',
    subject: 'Teknik Radio',
    question: 'Rentang frekuensi resmi amatir radio Indonesia pada pita VHF 2 meter band adalah...',
    options: ['136–174 MHz', '144–148 MHz', '140–144 MHz', '148–152 MHz'],
    correctIndex: 1,
    explanation: 'Alokasi resmi amatir radio pada 2 meter band (VHF) di Indonesia berada di 144,000–148,000 MHz.'
  },
  {
    id: 's-8',
    level: 'siaga',
    subject: 'Teknik Radio',
    question: 'Nilai SWR (Standing Wave Ratio) yang paling ideal pada sistem antena dan kabel koaksial adalah...',
    options: ['1 : 1', '1 : 3', '1 : 5', '3 : 1'],
    correctIndex: 0,
    explanation: 'SWR 1:1 menunjukkan pencocokan impedansi sempurna antara pemancar, kabel, dan antena sehingga hampir seluruh daya terpancar.'
  },
  {
    id: 's-9',
    level: 'siaga',
    subject: 'Pancasila',
    question: 'Sila ketiga Pancasila yang menekankan persatuan di atas perbedaan suku, agama, dan daerah adalah...',
    options: ['Ketuhanan Yang Maha Esa', 'Kemanusiaan yang Adil dan Beradab', 'Persatuan Indonesia', 'Keadilan Sosial bagi Seluruh Rakyat Indonesia'],
    correctIndex: 2,
    explanation: 'Persatuan Indonesia adalah sila ketiga Pancasila, sangat relevan dengan semangat persaudaraan amatir radio lintas daerah.'
  },
  {
    id: 's-10',
    level: 'siaga',
    subject: 'Pancasila',
    question: 'Amandemen UUD 1945 dilakukan oleh lembaga negara yang berwenang, yaitu...',
    options: ['DPR bersama Presiden', 'Mahkamah Konstitusi', 'Majelis Permusyawaratan Rakyat (MPR)', 'Dewan Pertimbangan Agung'],
    correctIndex: 2,
    explanation: 'Berdasarkan Pasal 37 UUD 1945, kewenangan mengubah dan menetapkan Undang-Undang Dasar berada pada MPR.'
  },

  // PENGGALANG (10)
  {
    id: 'p-1',
    level: 'penggalang',
    subject: 'Peraturan Radio',
    question: 'Prefiks callsign untuk pemegang Izin Amatir Radio Tingkat Penggalang adalah...',
    options: ['YD / YG', 'YC / YF', 'YB / YE', 'JZ / YD'],
    correctIndex: 1,
    explanation: 'Tingkat Penggalang menggunakan prefiks YC atau YF, sedangkan Siaga menggunakan YD/YG dan Penegak YB/YE.'
  },
  {
    id: 'p-2',
    level: 'penggalang',
    subject: 'Peraturan Radio',
    question: 'Kode Q yang menyatakan bahwa sinyal mengalami gangguan dari stasiun pemancar lain (buatan manusia) adalah...',
    options: ['QRN', 'QRM', 'QSB', 'QRT'],
    correctIndex: 1,
    explanation: 'QRM adalah interferensi dari stasiun/sinyal radio lain. QRN adalah gangguan statis/alam seperti petir, sedangkan QSB adalah fading.'
  },
  {
    id: 'p-3',
    level: 'penggalang',
    subject: 'Peraturan Radio',
    question: 'Dalam komunikasi radio amatir, kegiatan berikut DILARANG keras dilakukan di udara, kecuali...',
    options: ['Menyiarkan lagu hiburan/musik', 'Melakukan iklan jual beli komersial', 'Menyampaikan berita darurat kebencanaan', 'Menggunakan bahasa sandi rahasia pribadi'],
    correctIndex: 2,
    explanation: 'Amatir radio dilarang menyiarkan musik, iklan komersial, atau pesan bersandi rahasia, tetapi berperan aktif mendukung komunikasi darurat kebencanaan.'
  },
  {
    id: 'p-4',
    level: 'penggalang',
    subject: 'Teknik Radio',
    question: 'Jika sebuah pemancar bekerja pada tegangan suplai 12 V DC dan menarik arus 10 A dengan efisiensi 50%, perkiraan daya RF keluaran adalah...',
    options: ['120 Watt', '60 Watt', '24 Watt', '100 Watt'],
    correctIndex: 1,
    explanation: 'Daya input DC = V × I = 12 × 10 = 120 W. Dengan efisiensi 50%, daya RF keluar = 0,5 × 120 W = 60 Watt.'
  },
  {
    id: 'p-5',
    level: 'penggalang',
    subject: 'Teknik Radio',
    question: 'Impedansi karakteristik kabel koaksial standar yang umum digunakan pada perangkat transceiver amatir radio adalah...',
    options: ['25 Ohm', '50 Ohm', '120 Ohm', '300 Ohm'],
    correctIndex: 1,
    explanation: 'Hampir seluruh transceiver amatir radio dan kabel seperti RG-58/RG-8/LMR-400 memakai impedansi karakteristik 50 Ohm.'
  },
  {
    id: 'p-6',
    level: 'penggalang',
    subject: 'Teknik Radio',
    question: 'Dua resistor bernilai 100 Ohm disusun secara paralel. Nilai hambatan penggantinya adalah...',
    options: ['200 Ohm', '100 Ohm', '50 Ohm', '25 Ohm'],
    correctIndex: 2,
    explanation: 'Untuk dua resistor identik yang diparalel, R total = R / 2 = 100 / 2 = 50 Ohm.'
  },
  {
    id: 'p-7',
    level: 'penggalang',
    subject: 'Teknik Radio',
    question: 'Moda suara yang lazim digunakan pada pita HF 40 meter (7 MHz) untuk komunikasi amatir radio adalah...',
    options: ['USB', 'LSB', 'WFM', 'AM saja'],
    correctIndex: 1,
    explanation: 'Secara konvensi internasional, pita HF di bawah 10 MHz (160m, 80m, 40m) menggunakan Lower Side Band (LSB), sedangkan di atas 10 MHz menggunakan USB.'
  },
  {
    id: 'p-8',
    level: 'penggalang',
    subject: 'Bahasa Inggris',
    question: 'What does the amateur radio phrase "Please stand by, I have QRM on this frequency" mean?',
    options: [
      'Saya akan segera mematikan radio',
      'Mohon tunggu sebentar, ada gangguan sinyal lain di frekuensi ini',
      'Sinyal Anda terdengar sangat kuat tanpa noise',
      'Pindah ke pita frekuensi 2 meter sekarang'
    ],
    correctIndex: 1,
    explanation: '"Stand by" berarti mohon menunggu, dan "QRM" berarti interferensi dari stasiun radio lain.'
  },
  {
    id: 'p-9',
    level: 'penggalang',
    subject: 'Bahasa Inggris',
    question: 'In a DX QSO, if an operator says "You are 59 plus 20 dB", it means your signal is...',
    options: [
      'Hard to copy and very weak',
      'Readable with heavy static noise',
      'Perfectly readable and very strong',
      'Slightly distorted due to high SWR'
    ],
    correctIndex: 2,
    explanation: 'Laporan RST "59+20 dB" pada SSB berarti Readability 5 (sangat jelas), Strength 9 (sangat kuat), ditambah 20 dB di atas S9.'
  },
  {
    id: 'p-10',
    level: 'penggalang',
    subject: 'Pancasila',
    question: 'Wawasan Nusantara memandang kepulauan Indonesia beserta laut di antaranya sebagai...',
    options: ['Wilayah terpisah berdasarkan provinsi', 'Satu kesatuan politik, ekonomi, sosial budaya, dan pertahanan keamanan', 'Daerah perairan bebas internasional seluruhnya', 'Zona industri maritim khusus'],
    correctIndex: 1,
    explanation: 'Wawasan Nusantara menegaskan Indonesia sebagai satu kesatuan utuh dalam aspek IPOLEKSOSBUDHANKAM.'
  },

  // PENEGAK (10)
  {
    id: 'e-1',
    level: 'penegak',
    subject: 'Peraturan Radio',
    question: 'Prefiks tanda panggilan resmi IAR Tingkat Penegak (Extra Class) di Indonesia adalah...',
    options: ['YC dan YF', 'YB dan YE', 'YD dan YG', '7A dan 7B'],
    correctIndex: 1,
    explanation: 'Prefiks YB dan YE diperuntukkan bagi pemegang IAR Tingkat Penegak dengan hak band dan daya pancar tertinggi.'
  },
  {
    id: 'e-2',
    level: 'penegak',
    subject: 'Peraturan Radio',
    question: 'Wilayah koordinasi alokasi spektrum amatir radio ITU (ITU Region) yang mencakup Indonesia adalah...',
    options: ['Region 1', 'Region 2', 'Region 3', 'Region 4'],
    correctIndex: 2,
    explanation: 'Indonesia berada di ITU Region 3 (Asia-Pasifik). Region 1 meliputi Eropa/Afrika/Timur Tengah, dan Region 2 meliputi Amerika.'
  },
  {
    id: 'e-3',
    level: 'penegak',
    subject: 'Peraturan Radio',
    question: 'Dalam komunikasi Kode Morse (CW), urutan simbol "— · — ·" diikuti "— — · —" membentuk panggilan...',
    options: ['DE', 'CQ', 'AR', 'SK'],
    correctIndex: 1,
    explanation: 'C = — · — · dan Q = — — · —. Gabungan CQ berarti panggilan umum kepada siapa saja yang mendengar.'
  },
  {
    id: 'e-4',
    level: 'penegak',
    subject: 'Teknik Radio',
    question: 'Perkiraan panjang satu gelombang penuh (λ) di ruang bebas untuk frekuensi 145,000 MHz adalah...',
    options: ['1,03 meter', '2,07 meter', '4,14 meter', '0,52 meter'],
    correctIndex: 1,
    explanation: 'Rumus λ = c / f = 300 / 145 MHz ≈ 2,07 meter. Oleh sebab itu pita 144–148 MHz disebut 2 meter band.'
  },
  {
    id: 'e-5',
    level: 'penegak',
    subject: 'Teknik Radio',
    question: 'Penguatan daya sebesar +3 dB pada sebuah penguat RF atau antena setara dengan...',
    options: ['Daya tetap sama', 'Daya menjadi 2 kali lipat', 'Daya menjadi 3 kali lipat', 'Daya menjadi 10 kali lipat'],
    correctIndex: 1,
    explanation: 'Dalam skala desibel daya (10 log10 P2/P1), kenaikan +3 dB kira-kira menggandakan daya (2×), sedangkan +10 dB = 10×.'
  },
  {
    id: 'e-6',
    level: 'penegak',
    subject: 'Teknik Radio',
    question: 'Alat yang berfungsi mencegah radiasi arus balik (common-mode current) merambat turun pada bagian luar perisai koaksial adalah...',
    options: ['Attenuator', 'Balun / RF Choke', 'Squelch', 'Pre-amplifier'],
    correctIndex: 1,
    explanation: 'Balun (Balanced to Unbalanced) atau RF choke membantu mencocokkan antena seimbang ke koaksial tak seimbang sekaligus menekan arus common-mode.'
  },
  {
    id: 'e-7',
    level: 'penegak',
    subject: 'Teknik Radio',
    question: 'Lapisan ionosfer yang berperan paling penting dalam memantulkan gelombang HF jarak jauh (DX) pada siang hari adalah...',
    options: ['Troposfer', 'Stratosfer', 'Lapisan F (F1/F2)', 'Termosfer bawah tanpa ionisasi'],
    correctIndex: 2,
    explanation: 'Lapisan F (terutama F2) memiliki ketinggian dan kepadatan ion tertinggi sehingga menjadi pemantul utama komunikasi HF jarak jauh.'
  },
  {
    id: 'e-8',
    level: 'penegak',
    subject: 'Bahasa Inggris',
    question: 'Which operating practice best prevents interference when joining a busy DX pile-up operating split?',
    options: [
      'Transmit directly on the DX station frequency continuously',
      'Listen first, find out where the DX station is listening (UP/DN), and send your callsign briefly',
      'Always use maximum audio compression and keep repeating CQ',
      'Call over other stations until they stop transmitting'
    ],
    correctIndex: 1,
    explanation: 'Pada operasi split, amatir radio wajib mendengarkan dahulu, memastikan frekuensi RX stasiun DX (UP/DN), lalu memanggil secara singkat dan tertib.'
  },
  {
    id: 'e-9',
    level: 'penegak',
    subject: 'Bahasa Inggris',
    question: 'The abbreviation "QSY 14.195" sent during a contact asks the other station to...',
    options: [
      'Reduce transmitter power to 5 Watts',
      'Change operating frequency to 14.195 MHz',
      'Send a paper QSL card via bureau',
      'Wait ten minutes before calling again'
    ],
    correctIndex: 1,
    explanation: 'QSY adalah kode Q yang meminta atau memberitahukan perpindahan frekuensi kerja ke kanal yang disebutkan.'
  },
  {
    id: 'e-10',
    level: 'penegak',
    subject: 'Pancasila',
    question: 'Semboyan "Bhinneka Tunggal Ika" secara historis berasal dari kitab karangan Mpu Tantular, yaitu...',
    options: ['Negarakertagama', 'Sutasoma', 'Pararaton', 'Arjunawiwaha'],
    correctIndex: 1,
    explanation: 'Kalimat "Bhinneka Tunggal Ika" tercantum dalam Kakawin Sutasoma karya Mpu Tantular pada masa Majapahit.'
  }
];

export const UNAR_ARTICLES: UnarArticle[] = [
  {
    id: 'panduan-unar-2026',
    category: 'Panduan Ujian',
    title: 'Panduan Lengkap Lulus UNAR Siaga, Penggalang, dan Penegak',
    readTime: '5 menit baca',
    updatedAt: 'Diperbarui Desember 2026',
    excerpt: 'Alur pendaftaran, pembagian tingkatan IAR, kisi-kisi ujian berbasis CAT SDPPI Komdigi, dan strategi belajar hemat waktu.',
    sections: [
      {
        heading: 'Mengenal Ujian Negara Amatir Radio (UNAR)',
        paragraphs: [
          'UNAR adalah ujian resmi negara yang diselenggarakan oleh Kementerian Komunikasi dan Digital (Komdigi) melalui SDPPI untuk memperoleh Izin Amatir Radio (IAR) dan tanda panggilan (callsign).',
          'Seluruh ujian teori kini dilaksanakan dengan sistem CAT (Computer Assisted Test), sehingga peserta langsung melihat hasil kelulusan setelah waktu ujian berakhir.'
        ]
      },
      {
        heading: 'Tiga Tingkatan Kecakapan Amatir Radio',
        paragraphs: [
          'Peserta baru wajib memulai dari Tingkat Siaga (prefiks YD/YG) sebelum naik tingkat ke Penggalang (YC/YF) dan Penegak (YB/YE). Setiap tingkat memberikan akses bandplan dan batas daya pancar lebih besar.'
        ],
        bullets: [
          'Siaga: fokus pada Pancasila, Peraturan Radio, dan Teknik Radio dasar.',
          'Penggalang: bobot soal lebih mendalam ditambah Bahasa Inggris amatir radio.',
          'Penegak: cakupan penuh seluruh pita frekuensi, teknik lanjut, serta keterampilan Kode Morse (CW).'
        ]
      },
      {
        heading: 'Strategi Belajar Efektif Sebelum Hari Ujian',
        paragraphs: [
          'Biasakan mengerjakan simulasi CAT berwaktu setiap hari minimal 15–20 menit. Jangan hanya menghafal huruf jawaban, pahami alasan teknis seperti Hukum Ohm, arti Kode Q, dan batas frekuensi agar siap menghadapi variasi soal acak.'
        ]
      }
    ]
  },
  {
    id: 'teknik-radio-dasar',
    category: 'Teknik Radio',
    title: 'Ringkasan Cepat Teknik Radio: Hukum Ohm, SWR, dan Antena 2m',
    readTime: '6 menit baca',
    updatedAt: 'Diperbarui Desember 2026',
    excerpt: 'Rumus wajib yang paling sering keluar pada soal UNAR beserta contoh hitungan praktis daya pemancar dan panjang antena.',
    sections: [
      {
        heading: 'Hukum Ohm dan Rumus Daya Listrik',
        paragraphs: [
          'Hampir di setiap sesi UNAR selalu muncul minimal 2–4 soal hitungan dasar kelistrikan. Cukup hafalkan tiga segitiga hubungan: tegangan (V), arus (I), hambatan (R), dan daya (P).'
        ],
        bullets: [
          'Tegangan: V = I × R (satuan Volt)',
          'Arus: I = V / R (satuan Ampere)',
          'Daya listrik: P = V × I atau P = I² × R (satuan Watt)',
          'Resonansi & panjang gelombang: λ (meter) = 300 / f (MHz)'
        ]
      },
      {
        heading: 'Kenapa SWR Rendah Sangat Penting?',
        paragraphs: [
          'SWR (Standing Wave Ratio) mengukur seberapa cocok impedansi antena dan kabel koaksial (umumnya 50 Ohm) dengan pemancar. Jika SWR terlalu tinggi (misal di atas 3:1), sebagian daya memantul kembali dan berisiko memanaskan atau merusak transistor final pemancar.'
        ]
      }
    ]
  },
  {
    id: 'peraturan-etika-orari',
    category: 'Peraturan Radio',
    title: 'Etika Berkomunikasi, Kode Q, dan Larangan di Frekuensi Amatir',
    readTime: '4 menit baca',
    updatedAt: 'Diperbarui Desember 2026',
    excerpt: 'Memahami aturan UU Telekomunikasi No. 36 Tahun 1999, penggunaan callsign yang benar, serta daftar larangan di udara.',
    sections: [
      {
        heading: 'Disiplin Tanda Panggilan (Callsign)',
        paragraphs: [
          'Setiap amatir radio wajib menyebutkan callsign resmi di awal dan akhir komunikasi serta secara berkala saat ber-QSO panjang. Penggunaan panggilan samaran atau bahasa sandi pribadi dilarang oleh regulasi internasional maupun nasional.'
        ]
      },
      {
        heading: 'Aktivitas yang Dilarang dan Dianjurkan',
        paragraphs: [
          'Frekuensi amatir radio bersifat non-komersial dan digunakan untuk pengembangan ilmu pengetahuan, persahabatan, serta dukungan komunikasi darurat.'
        ],
        bullets: [
          'Dilarang: iklan/jualan barang, siaran musik hiburan, propaganda politik, dan penggunaan kata-kata tidak pantas.',
          'Dianjurkan: eksperimen antena & propagasi, komunikasi darurat bencana (CORE), dan mempererat silaturahmi lintas wilayah.'
        ]
      }
    ]
  },
  {
    id: 'trik-kode-morse',
    category: 'Panduan Ujian',
    title: 'Cara Efektif Berlatih Kode Morse (CW) Kecepatan 8 WPM',
    readTime: '4 menit baca',
    updatedAt: 'Diperbarui Desember 2026',
    excerpt: 'Belajar CW dengan pendengaran ritme (bukan menghafal tabel titik-garis di atas kertas) agar cepat lancar menangkap callsign.',
    sections: [
      {
        heading: 'Dengarkan Ritme, Bukan Menghitung Titik dan Garis',
        paragraphs: [
          'Kesalahan paling umum pemula adalah menghafal gambar titik dan garis secara visual. Saat mendengar 8 WPM, otak tidak sempat menghitung titik satu per satu. Gunakan audio nada 600–750 Hz dan kenali karakter sebagai satu "irama" suara utuh.'
        ]
      },
      {
        heading: 'Latihan Bertahap 10 Menit Sehari',
        paragraphs: [
          'Mulai dari kelompok huruf mudah (E, T, I, M, A, N), lalu gabungkan menjadi panggilan singkat seperti CQ DE YD0ABC K. Gunakan menu Latihan Morse di halaman ini untuk melatih telinga langsung dari browser.'
        ]
      }
    ]
  },
  {
    id: 'pancasila-wawasan',
    category: 'Pancasila',
    title: 'Poin Utama Pancasila & Wawasan Kebangsaan untuk Soal UNAR',
    readTime: '4 menit baca',
    updatedAt: 'Diperbarui Desember 2026',
    excerpt: 'Rangkuman nilai dasar Pancasila, struktur lembaga negara menurut UUD 1945, dan penerapan Bhinneka Tunggal Ika.',
    sections: [
      {
        heading: 'Kedudukan Pancasila dan UUD 1945',
        paragraphs: [
          'Pancasila berkedudukan sebagai dasar negara sekaligus ideologi dan pandangan hidup bangsa Indonesia. UUD 1945 merupakan hukum dasar tertulis yang kewenangan perubahannya berada pada Majelis Permusyawaratan Rakyat (MPR).'
        ]
      },
      {
        heading: 'Wawasan Nusantara dalam Dunia Amatir Radio',
        paragraphs: [
          'Komunikasi radio tidak mengenal batas provinsi atau laut. Semangat Persatuan Indonesia dan Bhinneka Tunggal Ika tercermin nyata ketika operator dari Sabang sampai Merauke saling membantu dalam kondisi darurat bencana.'
        ]
      }
    ]
  },
  {
    id: 'bahasa-inggris-qso',
    category: 'Bahasa Inggris',
    title: 'Kosakata Bahasa Inggris QSO & DX yang Sering Keluar di UNAR',
    readTime: '5 menit baca',
    updatedAt: 'Diperbarui Desember 2026',
    excerpt: 'Istilah penting untuk ujian Penggalang dan Penegak: laporan sinyal RST, operasi split, dan percakapan DX internasional.',
    sections: [
      {
        heading: 'Frasa Inti Percakapan Internasional',
        paragraphs: [
          'Operator Penggalang dan Penegak sering berinteraksi dengan stasiun luar negeri di band HF (20m, 15m, 10m). Memahami frasa singkat membantu menjawab soal Bahasa Inggris secara tepat dan cepat.'
        ],
        bullets: [
          'Your signal is 59 (Five-Nine): Sinyal Anda terdengar sangat jelas dan kuat.',
          'Please repeat your callsign slowly: Mohon ulangi callsign Anda secara perlahan.',
          'Working split, listening up 5: Stasiun DX memancar di satu frekuensi dan mendengar 5 kHz di atasnya.',
          '73 and good DX: Salam hangat dan semoga sukses komunikasi jarak jauh.'
        ]
      }
    ]
  }
];

export const Q_CODES: QCodeEntry[] = [
  { code: 'QRM', question: 'Apakah ada gangguan dari stasiun lain?', answer: 'Ada interferensi dari sinyal/stasiun radio lain.' },
  { code: 'QRN', question: 'Apakah ada gangguan alam/statis?', answer: 'Ada gangguan statis (petir, derau atmosfer).' },
  { code: 'QSB', question: 'Apakah kekuatan sinyal naik-turun?', answer: 'Sinyal mengalami fading (kuat-lemah bergantian).' },
  { code: 'QSO', question: 'Dapatkah Anda berkomunikasi langsung?', answer: 'Saya sedang/telah berkomunikasi langsung.' },
  { code: 'QSL', question: 'Apakah Anda mengonfirmasi penerimaan?', answer: 'Saya mengonfirmasi / mengirim kartu QSL.' },
  { code: 'QTH', question: 'Di mana lokasi stasiun Anda?', answer: 'Lokasi stasiun saya berada di...' },
  { code: 'QRP', question: 'Haruskah saya menurunkan daya pancar?', answer: 'Turunkan daya / operasi daya rendah.' },
  { code: 'QRO', question: 'Haruskah saya menaikkan daya pancar?', answer: 'Naikkan daya pancar pemancar.' },
  { code: 'QSY', question: 'Haruskah saya pindah frekuensi?', answer: 'Pindah ke frekuensi kerja yang ditentukan.' },
  { code: 'QRZ', question: 'Siapa yang memanggil saya?', answer: 'Anda sedang dipanggil oleh stasiun...' },
  { code: 'QRV', question: 'Apakah Anda siap mengudara?', answer: 'Saya sudah siap menerima/berkomunikasi.' },
  { code: 'QRT', question: 'Haruskah saya berhenti memancar?', answer: 'Saya menutup pancaran / berhenti mengudara.' },
  { code: 'QRL', question: 'Apakah frekuensi ini sedang dipakai?', answer: 'Saya sibuk / frekuensi ini sedang digunakan.' },
  { code: 'QRX', question: 'Kapan Anda memanggil lagi?', answer: 'Mohon tunggu sebentar (stand by).' },
  { code: 'QSA', question: 'Berapa kekuatan sinyal saya (1–5)?', answer: 'Kekuatan sinyal Anda adalah...' },
  { code: 'QRK', question: 'Berapa kejelasan (readability) sinyal saya?', answer: 'Kejelasan sinyal Anda adalah...' }
];

export const PHONETIC_ALPHABET: PhoneticEntry[] = [
  { letter: 'A', word: 'Alfa', pronunciation: 'AL-fah' },
  { letter: 'B', word: 'Bravo', pronunciation: 'BRAH-voh' },
  { letter: 'C', word: 'Charlie', pronunciation: 'CHAR-lee' },
  { letter: 'D', word: 'Delta', pronunciation: 'DELL-tah' },
  { letter: 'E', word: 'Echo', pronunciation: 'ECK-oh' },
  { letter: 'F', word: 'Foxtrot', pronunciation: 'FOKS-trot' },
  { letter: 'G', word: 'Golf', pronunciation: 'GOLF' },
  { letter: 'H', word: 'Hotel', pronunciation: 'hoh-TELL' },
  { letter: 'I', word: 'India', pronunciation: 'IN-dee-ah' },
  { letter: 'J', word: 'Juliett', pronunciation: 'JEW-lee-ETT' },
  { letter: 'K', word: 'Kilo', pronunciation: 'KEY-loh' },
  { letter: 'L', word: 'Lima', pronunciation: 'LEE-mah' },
  { letter: 'M', word: 'Mike', pronunciation: 'MIKE' },
  { letter: 'N', word: 'November', pronunciation: 'no-VEM-ber' },
  { letter: 'O', word: 'Oscar', pronunciation: 'OSS-cah' },
  { letter: 'P', word: 'Papa', pronunciation: 'pah-PAH' },
  { letter: 'Q', word: 'Quebec', pronunciation: 'keh-BECK' },
  { letter: 'R', word: 'Romeo', pronunciation: 'ROW-me-oh' },
  { letter: 'S', word: 'Sierra', pronunciation: 'see-AIR-rah' },
  { letter: 'T', word: 'Tango', pronunciation: 'TANG-go' },
  { letter: 'U', word: 'Uniform', pronunciation: 'YOU-nee-form' },
  { letter: 'V', word: 'Victor', pronunciation: 'VIK-tah' },
  { letter: 'W', word: 'Whiskey', pronunciation: 'WISS-key' },
  { letter: 'X', word: 'X-ray', pronunciation: 'ECKS-ray' },
  { letter: 'Y', word: 'Yankee', pronunciation: 'YANG-key' },
  { letter: 'Z', word: 'Zulu', pronunciation: 'ZOO-loo' }
];

export const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.'
};

export const UNAR_FAQ: FaqEntry[] = [
  {
    q: 'Apakah soal di UNAR.QSO.MY.ID ini gratis untuk latihan?',
    a: 'Ya, seluruh ringkasan materi, simulasi CAT, latihan Kode Morse CW, tabel Kode Q, dan kalkulator radio di situs ini dapat diakses gratis tanpa biaya pendaftaran.'
  },
  {
    q: 'Apakah lulus simulasi di sini langsung mendapatkan IAR resmi?',
    a: 'Tidak. Situs ini adalah sarana belajar mandiri. Untuk memperoleh Izin Amatir Radio (IAR) dan callsign resmi, peserta tetap wajib mengikuti UNAR resmi yang diselenggarakan oleh SDPPI Kementerian Komunikasi dan Digital (Komdigi).'
  },
  {
    q: 'Bagaimana urutan tingkatan amatir radio di Indonesia?',
    a: 'Peserta memulai dari Tingkat Siaga (prefiks YD/YG), kemudian dapat naik ke Tingkat Penggalang (YC/YF), dan tingkat tertinggi adalah Penegak (YB/YE).'
  },
  {
    q: 'Apakah tingkat Siaga wajib mengikuti ujian Kode Morse?',
    a: 'Tidak. Keterampilan Kode Morse (CW) secara umum hanya dipersyaratkan bagi peserta ujian Tingkat Penegak sesuai ketentuan terbaru.'
  },
  {
    q: 'Apa perbedaan utama QRM dan QRN yang sering muncul di ujian?',
    a: 'QRM adalah gangguan sinyal buatan manusia (seperti stasiun pemancar lain di frekuensi yang berdekatan), sedangkan QRN adalah gangguan alam/statis seperti sambaran petir dan noise atmosfer.'
  }
];
