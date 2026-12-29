import type { SpkData, CalculatedTotals, ComplianceCheck, TaxScheme, PphScheme } from '../types/spk';

const SATUAN = [
  '',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

function terbilangInt(n: number): string {
  const num = Math.floor(Math.abs(n));
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${terbilangInt(num - 10)} belas`;
  if (num < 100) {
    const puluh = Math.floor(num / 10);
    const sisa = num % 10;
    return `${terbilangInt(puluh)} puluh${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  if (num < 200) {
    const sisa = num - 100;
    return `seratus${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  if (num < 1000) {
    const ratus = Math.floor(num / 100);
    const sisa = num % 100;
    return `${terbilangInt(ratus)} ratus${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  if (num < 2000) {
    const sisa = num - 1000;
    return `seribu${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  if (num < 1_000_000) {
    const ribu = Math.floor(num / 1000);
    const sisa = num % 1000;
    return `${terbilangInt(ribu)} ribu${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  if (num < 1_000_000_000) {
    const juta = Math.floor(num / 1_000_000);
    const sisa = num % 1_000_000;
    return `${terbilangInt(juta)} juta${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  if (num < 1_000_000_000_000) {
    const miliar = Math.floor(num / 1_000_000_000);
    const sisa = num % 1_000_000_000;
    return `${terbilangInt(miliar)} miliar${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
  }
  const triliun = Math.floor(num / 1_000_000_000_000);
  const sisa = num % 1_000_000_000_000;
  return `${terbilangInt(triliun)} triliun${sisa ? ` ${terbilangInt(sisa)}` : ''}`;
}

export function terbilangRupiah(amount: number): string {
  const rounded = Math.round(amount);
  if (!Number.isFinite(rounded) || rounded === 0) return 'Nol rupiah';
  const raw = terbilangInt(rounded).replace(/\s+/g, ' ').trim();
  const capitalized = raw.charAt(0).toUpperCase() + raw.slice(1);
  return `${capitalized} rupiah`;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp${new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe)}`;
}

export function formatNumberId(num: number): string {
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(num);
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatTanggalId(iso: string): string {
  if (!iso) return '[Tanggal]';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return iso;
  return `${day} ${BULAN_ID[month - 1]} ${year}`;
}

export function formatHariTanggalTerbilang(iso: string): string {
  if (!iso) return 'pada hari [...], tanggal [...] bulan [...] tahun [...]';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const hari = HARI_ID[d.getDay()];
  const tgl = terbilangInt(d.getDate());
  const bulan = BULAN_ID[d.getMonth()];
  const tahun = terbilangInt(d.getFullYear());
  return `pada hari ${hari}, tanggal ${tgl} bulan ${bulan} tahun ${tahun} (${formatTanggalId(iso)})`;
}

export function calcDurationDays(startIso: string, endIso: string): number | null {
  if (!startIso || !endIso) return null;
  const s = new Date(`${startIso}T12:00:00`);
  const e = new Date(`${endIso}T12:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  const diff = Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1;
  return diff > 0 ? diff : null;
}

export function getTaxSchemeLabel(scheme: TaxScheme): string {
  switch (scheme) {
    case 'ppn_12_dpp_nilai_lain':
      return 'PPN 12% × DPP Nilai Lain (11/12) — Efektif 11% (PMK 131/2024)';
    case 'ppn_11':
      return 'PPN 11%';
    case 'ppn_12_full':
      return 'PPN 12% Penuh';
    case 'non_pkp':
      return 'Non-PKP / Tanpa PPN (0%)';
  }
}

export function getPphSchemeLabel(scheme: PphScheme): string {
  switch (scheme) {
    case 'pph23_2':
      return 'PPh Pasal 23 — 2% (Ber-NPWP, PMK 141/PMK.03/2015)';
    case 'pph23_4':
      return 'PPh Pasal 23 — 4% (Tanpa NPWP)';
    case 'none':
      return 'Tidak Dipotong PPh 23 / Mempunyai SKB';
  }
}

export function calculateSpkTotals(data: SpkData): CalculatedTotals {
  const subtotal = data.items.reduce((acc, item) => {
    const vol = Number.isFinite(item.volume) ? Math.max(0, item.volume) : 0;
    const price = Number.isFinite(item.hargaSatuan) ? Math.max(0, item.hargaSatuan) : 0;
    return acc + Math.round(vol * price);
  }, 0);

  let dppNilaiLain = subtotal;
  let ppnAmount = 0;
  let ppnLabel = 'PPN (0% / Non-PKP)';
  let ppnShortLabel = 'PPN 0%';

  if (data.taxScheme === 'ppn_12_dpp_nilai_lain') {
    dppNilaiLain = Math.round((subtotal * 11) / 12);
    ppnAmount = Math.round(dppNilaiLain * 0.12);
    ppnLabel = 'PPN 12% (DPP Nilai Lain 11/12, efektif 11%)';
    ppnShortLabel = 'PPN 12% (DPP 11/12)';
  } else if (data.taxScheme === 'ppn_11') {
    dppNilaiLain = subtotal;
    ppnAmount = Math.round(subtotal * 0.11);
    ppnLabel = 'PPN 11%';
    ppnShortLabel = 'PPN 11%';
  } else if (data.taxScheme === 'ppn_12_full') {
    dppNilaiLain = subtotal;
    ppnAmount = Math.round(subtotal * 0.12);
    ppnLabel = 'PPN 12%';
    ppnShortLabel = 'PPN 12%';
  }

  const grandTotal = subtotal + ppnAmount;

  let pphAmount = 0;
  let pphLabel = 'Tidak dipotong PPh Pasal 23';
  if (data.pphScheme === 'pph23_2') {
    pphAmount = Math.round(subtotal * 0.02);
    pphLabel = 'PPh Pasal 23 (2% × DPP, PMK 141/2015)';
  } else if (data.pphScheme === 'pph23_4') {
    pphAmount = Math.round(subtotal * 0.04);
    pphLabel = 'PPh Pasal 23 (4% × DPP, non-NPWP)';
  }

  return {
    subtotal,
    dppNilaiLain,
    ppnAmount,
    ppnLabel,
    ppnShortLabel,
    grandTotal,
    pphAmount,
    pphLabel,
    estimasiNetto: grandTotal - pphAmount,
    terbilangGrandTotal: terbilangRupiah(grandTotal),
  };
}

export function runComplianceChecks(data: SpkData, totals: CalculatedTotals): ComplianceCheck[] {
  const checks: ComplianceCheck[] = [];

  // 1. Ambang batas nilai Pengadaan Langsung (Perpres 46/2025)
  if (data.metodePengadaan === 'Pengadaan Langsung') {
    if (totals.grandTotal === 0) {
      checks.push({
        id: 'threshold',
        label: 'Batas Nilai Kontrak Jasa Lainnya',
        regulation: 'Perpres No. 46 Tahun 2025',
        status: 'perlu_dilengkapi',
        message: 'Isi rincian biaya layanan untuk memvalidasi bentuk kontrak terhadap batas Pengadaan Langsung (maks. Rp200.000.000).',
      });
    } else if (totals.grandTotal > 200_000_000) {
      checks.push({
        id: 'threshold',
        label: 'Batas Nilai Kontrak Jasa Lainnya',
        regulation: 'Perpres No. 46 Tahun 2025',
        status: 'perhatian',
        message: `Nilai SPK (${formatRupiah(totals.grandTotal)}) melebihi batas Pengadaan Langsung Jasa Lainnya Rp200.000.000. Pertimbangkan Surat Perjanjian melalui Tender/E-Purchasing.`,
      });
    } else if (totals.grandTotal > 50_000_000) {
      checks.push({
        id: 'threshold',
        label: 'Batas Nilai Kontrak & Kewajiban SPSE',
        regulation: 'Perpres No. 46 Tahun 2025',
        status: 'sesuai',
        message: `Nilai ${formatRupiah(totals.grandTotal)} berada pada rentang SPK Pengadaan Langsung (>Rp50 juta s.d. Rp200 juta). Wajib diproses transaksional melalui SPSE.`,
      });
    } else {
      checks.push({
        id: 'threshold',
        label: 'Batas Nilai Kontrak Jasa Lainnya',
        regulation: 'Perpres No. 46 Tahun 2025',
        status: 'sesuai',
        message: `Nilai ${formatRupiah(totals.grandTotal)} ≤ Rp50 juta. SPK tetap sah digunakan, atau dapat memakai Kuitansi (≤Rp50 juta) / Bukti Pembelian (≤Rp10 juta).`,
      });
    }
  } else {
    checks.push({
      id: 'threshold',
      label: 'Kesesuaian Metode & Bentuk Kontrak',
      regulation: 'Perpres No. 46 Tahun 2025',
      status: data.metodePengadaan === 'E-Purchasing (Katalog Elektronik)' ? 'perhatian' : 'sesuai',
      message:
        data.metodePengadaan === 'E-Purchasing (Katalog Elektronik)'
          ? 'Transaksi E-Purchasing umumnya menggunakan Surat Pesanan elektronik; SPK ini dapat dipakai sebagai dokumen pelengkap teknis/SLA.'
          : 'Penunjukan Langsung wajib memenuhi kriteria keadaan tertentu dan terdokumentasi sesuai Pasal 38 Perpres 16/2018 jo. Perpres 46/2025.',
    });
  }

  // 2. Perpajakan PPN (PMK 131/2024)
  checks.push({
    id: 'ppn',
    label: 'Skema PPN Jasa Internet',
    regulation: 'UU HPP & PMK No. 131 Tahun 2024',
    status: data.taxScheme === 'ppn_12_dpp_nilai_lain' || data.taxScheme === 'non_pkp' ? 'sesuai' : 'perhatian',
    message:
      data.taxScheme === 'ppn_12_dpp_nilai_lain'
        ? 'Menggunakan tarif 12% dengan DPP Nilai Lain 11/12 (efektif 11%) sesuai ketentuan terbaru jasa non-mewah.'
        : data.taxScheme === 'non_pkp'
          ? 'Pastikan penyedia melampirkan Surat Pernyataan Non-PKP bila tidak memungut PPN.'
          : 'Periksa kembali apakah DPP Nilai Lain 11/12 × 12% seharusnya digunakan untuk faktur pajak jasa internet sesuai PMK 131/2024.',
  });

  // 3. PPh Pasal 23
  checks.push({
    id: 'pph23',
    label: 'Pemotongan PPh Pasal 23',
    regulation: 'PMK No. 141/PMK.03/2015',
    status: data.pphScheme === 'pph23_2' ? 'sesuai' : 'perhatian',
    message:
      data.pphScheme === 'pph23_2'
        ? 'Jasa internet termasuk sambungannya dikenai PPh Pasal 23 sebesar 2% dari jumlah bruto (tidak termasuk PPN).'
        : data.pphScheme === 'pph23_4'
          ? 'Tarif 4% berlaku jika penyedia tidak memiliki NPWP; verifikasi ulang kelengkapan administrasi penyedia.'
          : 'Pastikan penyedia memiliki Surat Keterangan Bebas (SKB) atau Surat Keterangan PP 55/2022 yang masih berlaku.',
  });

  // 4. Kelengkapan Identitas & Legalitas Para Pihak
  const isBracketed = (val: string) => !val.trim() || /\[.*\]/.test(val);
  const missingCore: string[] = [];
  if (isBracketed(data.nomorSpk)) missingCore.push('Nomor SPK');
  if (isBracketed(data.ppkNama) || isBracketed(data.ppkNip)) missingCore.push('Nama/NIP PPK');
  if (isBracketed(data.penyediaNama) || isBracketed(data.penyediaNpwp)) missingCore.push('Nama/NPWP Penyedia');
  if (isBracketed(data.penyediaRekening)) missingCore.push('Nomor Rekening Penyedia');
  if (isBracketed(data.penyediaIzinIsp)) missingCore.push('Nomor Izin Penyelenggaraan ISP');
  checks.push({
    id: 'identitas',
    label: 'Identitas Hukum & Izin ISP',
    regulation: 'Peraturan LKPP No. 12 Tahun 2021 & UU Telekomunikasi',
    status: missingCore.length === 0 ? 'sesuai' : 'perlu_dilengkapi',
    message:
      missingCore.length === 0
        ? 'Seluruh identitas utama PPK, Penyedia, NPWP, rekening, dan izin ISP telah terisi.'
        : `Masih perlu dilengkapi: ${missingCore.join(', ')}.`,
  });

  // 5. SPSE untuk Pengadaan Langsung > 50 juta
  if (data.metodePengadaan === 'Pengadaan Langsung' && totals.grandTotal > 50_000_000) {
    checks.push({
      id: 'spse',
      label: 'Kode Paket / Transaksi SPSE',
      regulation: 'Perpres No. 46 Tahun 2025',
      status: isBracketed(data.kodeSpse) ? 'perhatian' : 'sesuai',
      message: isBracketed(data.kodeSpse)
        ? 'Pengadaan Langsung di atas Rp50 juta wajib menggunakan fitur transaksional SPSE. Cantumkan kode RUP/SPSE.'
        : `Kode SPSE tercatat: ${data.kodeSpse}.`,
    });
  }

  // 6. SLA & Lampiran Syarat Umum
  checks.push({
    id: 'ssuk_sla',
    label: 'Syarat Umum SPK (SSUK) & SLA Internet',
    regulation: 'Lampiran Peraturan LKPP No. 12 Tahun 2021',
    status: data.includeLampiranSsuk && data.includeLampiranSla ? 'sesuai' : 'perhatian',
    message:
      data.includeLampiranSsuk && data.includeLampiranSla
        ? 'Lampiran I (Syarat Umum SPK) dan Lampiran II (SLA & Spesifikasi Teknis) aktif dan siap dicetak.'
        : 'Disarankan mengaktifkan kedua lampiran (SSUK dan SLA) agar hak/kewajiban, denda, dan kompensasi downtime mengikat secara hukum.',
  });

  // 7. Bea Meterai
  checks.push({
    id: 'meterai',
    label: 'Bea Meterai Kontrak',
    regulation: 'UU No. 10 Tahun 2020 tentang Bea Meterai',
    status: data.includeMeterai ? 'sesuai' : 'perhatian',
    message: data.includeMeterai
      ? 'Blok ruang Bea Meterai Rp10.000 tersedia untuk penandatanganan rangkap 2 bermeterai cukup.'
      : 'Aktifkan ruang meterai Rp10.000 pada blok tanda tangan untuk dokumen kontrak asli.',
  });

  // 8. Masa Pelaksanaan
  const days = calcDurationDays(data.tanggalMulai, data.tanggalSelesai);
  checks.push({
    id: 'waktu',
    label: 'Jangka Waktu Pelaksanaan',
    regulation: 'Peraturan LKPP No. 12 Tahun 2021',
    status: days && days > 0 ? 'sesuai' : 'perhatian',
    message:
      days && days > 0
        ? `Durasi layanan terhitung ${days} hari kalender (${formatTanggalId(data.tanggalMulai)} s.d. ${formatTanggalId(data.tanggalSelesai)}).`
        : 'Tanggal selesai harus lebih besar atau sama dengan tanggal mulai pekerjaan.',
  });

  return checks;
}

export function getDefaultSpkData(): SpkData {
  return {
    logoDataUrl: '',
    namaInstansiInduk: '[Nama Kementerian / Lembaga / Pemerintah Daerah]',
    namaSatuanKerja: '[Nama Satuan Kerja / OPD / Unit]',
    alamatKop: '[Alamat Lengkap Kantor, Kode Pos]',
    kontakKop: 'Telp. [Nomor Telepon] · Laman: [www.instansi.go.id] · Pos-el: [email@instansi.go.id]',
    kotaPenetapan: '[Kota]',

    nomorSpk: '[Nomor SPK, mis. 001/SPK/PPK-TI/XII/2026]',
    tanggalSpk: '2026-12-28',
    namaPaket: 'Pengadaan Jasa Layanan Internet Dedicated',
    tahunAnggaran: '2026',
    metodePengadaan: 'Pengadaan Langsung',
    kodeSpse: '[Kode Paket RUP / SPSE]',
    nomorDokumenPengadaan: '[Nomor Berita Acara Hasil Pengadaan Langsung / Surat Penawaran]',
    tanggalDokumenPengadaan: '2026-12-22',
    nomorSppbj: '[Nomor SPPBJ, jika ada]',
    tanggalSppbj: '2026-12-23',
    sumberDana: '[DIPA / DPA Tahun Anggaran 2026]',
    kodeMak: '[Kode Akun Belanja, mis. 522119 / 5.1.02.02.01.0063]',

    ppkNama: '[Nama Lengkap PPK beserta Gelar]',
    ppkNip: '[NIP PPK]',
    ppkJabatan: 'Pejabat Pembuat Komitmen (PPK)',
    ppkSatker: '[Nama Satuan Kerja]',
    ppkAlamat: '[Alamat Kantor PPK]',
    ppkSk: '[Nomor & Tanggal SK Pengangkatan PPK]',

    penyediaNama: '[Nama Badan Usaha Penyedia, PT/CV ...]',
    penyediaPimpinan: '[Nama Lengkap Penandatangan]',
    penyediaJabatan: 'Direktur',
    penyediaAlamat: '[Alamat Domisili Perusahaan Penyedia]',
    penyediaNpwp: '[NPWP 16 Digit / NITKU Penyedia]',
    penyediaNib: '[Nomor Induk Berusaha / NIB]',
    penyediaIzinIsp: '[Nomor Izin Penyelenggaraan Jasa Akses Internet / ISP]',
    penyediaAkta: '[Nomor & Tanggal Akta Pendirian/Perubahan beserta Notaris]',
    penyediaBank: '[Nama Bank]',
    penyediaRekening: '[Nomor Rekening Perusahaan]',
    penyediaAtasNama: '[Nama Pemilik Rekening Sesuai Buku Tabungan/Giro]',
    penyediaEmail: '[email@penyedia.co.id]',
    penyediaTelepon: '[Nomor Telepon / NOC 24 Jam]',

    items: [
      {
        id: 'item-1',
        uraian: 'Jasa Layanan Internet Dedicated Fiber Optic',
        spesifikasi: 'Bandwidth simetris 1:1, IP Public Static, SLA 99,5%, dukungan NOC 24/7',
        lokasi: '[Lokasi Gedung / Ruangan Server]',
        volume: 12,
        satuan: 'Bulan',
        hargaSatuan: 0,
      },
      {
        id: 'item-2',
        uraian: 'Biaya Instalasi, Penarikan Kabel FO & Aktivasi Perangkat',
        spesifikasi: 'Termasuk konfigurasi router/ONT, terminasi, dan uji terima bandwidth',
        lokasi: '[Lokasi Gedung / Ruangan Server]',
        volume: 1,
        satuan: 'Paket',
        hargaSatuan: 0,
      },
    ],
    taxScheme: 'ppn_12_dpp_nilai_lain',
    pphScheme: 'pph23_2',

    jenisKontrak: 'Lumsum',
    tanggalMulai: '2027-01-01',
    tanggalSelesai: '2027-12-31',
    lokasiPekerjaan: '[Alamat Lengkap Titik Instalasi & Layanan]',
    caraPembayaran: 'Bulanan',
    terminDeskripsi: 'Pembayaran dilakukan secara bulanan setelah layanan aktif, dibuktikan dengan Berita Acara Pemeriksaan Layanan / Berita Acara Serah Terima (BAST), laporan SLA bulanan, kuitansi, invoice, dan Faktur Pajak yang sah.',
    jatuhTempoHariKerja: 14,
    dendaPersenPerMil: 1,
    dendaMaksPersen: 5,

    slaUptimePersen: '99,5%',
    slaBandwidthRatio: '1:1 (Dedicated Symmetrical)',
    slaMttrJam: 4,
    slaSupportHours: '24 Jam × 7 Hari (NOC & On-Site)',
    slaIpPublic: '1 Blok /29 atau /30 IP Public Static',
    slaLatencyMs: '≤ 15 ms (domestik) / ≤ 60 ms (internasional)',
    slaPacketLoss: '≤ 0,5%',
    slaRestitusiKlausul:
      'Apabila tingkat ketersediaan (uptime) bulanan di bawah target SLA akibat kelalaian/gangguan pada jaringan PENYEDIA, maka PPK berhak memperoleh restitusi (potongan tagihan bulan berjalan/berikutnya) secara proporsional sebesar (Persentase Target SLA - Persentase Uptime Aktual) × biaya langganan bulanan terkait, atau minimal sesuai rumus restitusi pada Lampiran II.',

    dasarHukum: [
      {
        id: 'dh-1',
        text: 'Undang-Undang Nomor 36 Tahun 1999 tentang Telekomunikasi sebagaimana telah diubah terakhir dengan Undang-Undang Nomor 6 Tahun 2023 tentang Penetapan Perppu Nomor 2 Tahun 2022 tentang Cipta Kerja menjadi Undang-Undang;',
      },
      {
        id: 'dh-2',
        text: 'Undang-Undang Nomor 7 Tahun 2021 tentang Harmonisasi Peraturan Perpajakan (UU HPP);',
      },
      {
        id: 'dh-3',
        text: 'Undang-Undang Nomor 10 Tahun 2020 tentang Bea Meterai;',
      },
      {
        id: 'dh-4',
        text: 'Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah sebagaimana telah diubah beberapa kali, terakhir dengan Peraturan Presiden Nomor 46 Tahun 2025 tentang Perubahan Kedua atas Peraturan Presiden Nomor 16 Tahun 2018;',
      },
      {
        id: 'dh-5',
        text: 'Peraturan Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP) Nomor 12 Tahun 2021 tentang Pedoman Pelaksanaan Pengadaan Barang/Jasa Pemerintah Melalui Penyedia;',
      },
      {
        id: 'dh-6',
        text: 'Peraturan Menteri Keuangan Nomor 131 Tahun 2024 tentang Perlakuan Pajak Pertambahan Nilai atas Impor Barang Kena Pajak, Penyerahan Barang Kena Pajak, Penyerahan Jasa Kena Pajak, Pemanfaatan Barang Kena Pajak Tidak Berwujud dari Luar Daerah Pabean di Dalam Daerah Pabean, dan Pemanfaatan Jasa Kena Pajak dari Luar Daerah Pabean di Dalam Daerah Pabean;',
      },
      {
        id: 'dh-7',
        text: 'Peraturan Menteri Keuangan Nomor 141/PMK.03/2015 tentang Jenis Jasa Lain sebagaimana dimaksud dalam Pasal 23 ayat (1) huruf c angka 2 Undang-Undang Pajak Penghasilan.',
      },
    ],
    catatanTambahan: '',
    includeLampiranSsuk: true,
    includeLampiranSla: true,
    includeMeterai: true,
    paperSize: 'A4',
    docFont: 'serif',
  };
}

export function getSampleSpkData(): SpkData {
  const base = getDefaultSpkData();
  return {
    ...base,
    namaInstansiInduk: 'PEMERINTAH KABUPATEN NUSANTARA',
    namaSatuanKerja: 'DINAS KOMUNIKASI DAN INFORMATIKA',
    alamatKop: 'Jl. Merdeka No. 45, Pusat Pemerintahan, Kota Nusantara 12345',
    kontakKop: 'Telp. (021) 555-0192 · Laman: diskominfo.nusantarakab.go.id · Pos-el: ppk@diskominfo.nusantarakab.go.id',
    kotaPenetapan: 'Nusantara',

    nomorSpk: '027/114/SPK/PPK-DISK/XII/2026',
    tanggalSpk: '2026-12-28',
    namaPaket: 'Pengadaan Jasa Layanan Internet Dedicated Kantor Tahun Anggaran 2027',
    tahunAnggaran: '2027',
    metodePengadaan: 'Pengadaan Langsung',
    kodeSpse: 'PL-2027-0048192',
    nomorDokumenPengadaan: '027/109/BA-PL/PP-DISK/XII/2026',
    tanggalDokumenPengadaan: '2026-12-22',
    nomorSppbj: '027/112/SPPBJ/PPK-DISK/XII/2026',
    tanggalSppbj: '2026-12-23',
    sumberDana: 'DPA-SKPD Dinas Komunikasi dan Informatika Tahun Anggaran 2027',
    kodeMak: '2.16.03.2.01.0005.5.1.02.02.01.0063',

    ppkNama: 'Drs. Hendra Wijaya, M.Si.',
    ppkNip: '19780412 200501 1 008',
    ppkJabatan: 'Pejabat Pembuat Komitmen (PPK)',
    ppkSatker: 'Dinas Komunikasi dan Informatika Kab. Nusantara',
    ppkAlamat: 'Jl. Merdeka No. 45, Kota Nusantara',
    ppkSk: 'SK Kepala Dinas No. 800/015/KPTS/2026 tanggal 2 Januari 2026',

    penyediaNama: 'PT Lintas Jaringan Mandiri',
    penyediaPimpinan: 'Budi Santoso, S.T.',
    penyediaJabatan: 'Direktur Utama',
    penyediaAlamat: 'Gedung Graha Telekomunikasi Lt. 4, Jl. Ahmad Yani No. 18, Jakarta Selatan',
    penyediaNpwp: '0123456789012000',
    penyediaNib: '9120104829104',
    penyediaIzinIsp: 'JASA-ISP/KOMDIGI/1042/2024',
    penyediaAkta: 'Akta No. 18 tanggal 14 Juni 2019, Notaris Rina Marlina, S.H., M.Kn.',
    penyediaBank: 'Bank Pembangunan Daerah (BPD) Nusantara',
    penyediaRekening: '001.01.045892-1',
    penyediaAtasNama: 'PT Lintas Jaringan Mandiri',
    penyediaEmail: 'enterprise@lintasjaringan.example',
    penyediaTelepon: '(021) 555-8820 / NOC 0800-1-555-888',

    items: [
      {
        id: 'sample-1',
        uraian: 'Layanan Internet Dedicated Fiber Optic 100 Mbps (Utama)',
        spesifikasi: 'Dedicated simetris 1:1 IIX/IX, 1 blok IP Public /29, MRTG monitoring, SLA 99,5%',
        lokasi: 'Ruang Data Center Diskominfo Lt. 2',
        volume: 12,
        satuan: 'Bulan',
        hargaSatuan: 11500000,
      },
      {
        id: 'sample-2',
        uraian: 'Layanan Internet Broadband Business 100 Mbps (Backup)',
        spesifikasi: 'Jalur last-mile terpisah, failover otomatis, IP Static',
        lokasi: 'Ruang Data Center Diskominfo Lt. 2',
        volume: 12,
        satuan: 'Bulan',
        hargaSatuan: 1750000,
      },
      {
        id: 'sample-3',
        uraian: 'Instalasi, Tarik Kabel FO, Terminasi & Uji Terima (UAT)',
        spesifikasi: 'Termasuk peminjaman ONT/Media Converter & konfigurasi awal',
        lokasi: 'Ruang Data Center Diskominfo Lt. 2',
        volume: 1,
        satuan: 'Paket',
        hargaSatuan: 6500000,
      },
    ],
    lokasiPekerjaan: 'Ruang Data Center Dinas Komunikasi dan Informatika, Jl. Merdeka No. 45, Kota Nusantara',
    catatanTambahan:
      'Contoh data pengisian (simulasi). Ganti seluruh identitas instansi, penyedia, nilai harga, dan nomor dokumen dengan data asli dari dokumen pengadaan Anda.',
  };
}
