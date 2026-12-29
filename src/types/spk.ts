export type TaxScheme = 'ppn_12_dpp_nilai_lain' | 'ppn_11' | 'ppn_12_full' | 'non_pkp';
export type PphScheme = 'pph23_2' | 'pph23_4' | 'none';
export type ContractType = 'Lumsum' | 'Harga Satuan' | 'Gabungan Lumsum dan Harga Satuan';
export type ProcurementMethod =
  | 'Pengadaan Langsung'
  | 'E-Purchasing (Katalog Elektronik)'
  | 'Penunjukan Langsung';
export type PaymentSchedule = 'Sekaligus' | 'Bulanan' | 'Triwulanan' | 'Termin';
export type PaperSize = 'A4' | 'F4';
export type DocFont = 'serif' | 'sans';

export interface SpkItem {
  id: string;
  uraian: string;
  spesifikasi: string;
  lokasi: string;
  volume: number;
  satuan: string;
  hargaSatuan: number;
}

export interface LegalBasisItem {
  id: string;
  text: string;
}

export interface SpkData {
  // Kop & Instansi
  logoDataUrl: string;
  namaInstansiInduk: string;
  namaSatuanKerja: string;
  alamatKop: string;
  kontakKop: string;
  kotaPenetapan: string;

  // Header & Referensi Pengadaan
  nomorSpk: string;
  tanggalSpk: string;
  namaPaket: string;
  tahunAnggaran: string;
  metodePengadaan: ProcurementMethod;
  kodeSpse: string;
  nomorDokumenPengadaan: string;
  tanggalDokumenPengadaan: string;
  nomorSppbj: string;
  tanggalSppbj: string;
  sumberDana: string;
  kodeMak: string;

  // Pihak Pertama (PPK)
  ppkNama: string;
  ppkNip: string;
  ppkJabatan: string;
  ppkSatker: string;
  ppkAlamat: string;
  ppkSk: string;

  // Pihak Kedua (Penyedia ISP)
  penyediaNama: string;
  penyediaPimpinan: string;
  penyediaJabatan: string;
  penyediaAlamat: string;
  penyediaNpwp: string;
  penyediaNib: string;
  penyediaIzinIsp: string;
  penyediaAkta: string;
  penyediaBank: string;
  penyediaRekening: string;
  penyediaAtasNama: string;
  penyediaEmail: string;
  penyediaTelepon: string;

  // Rincian Pekerjaan & Pajak
  items: SpkItem[];
  taxScheme: TaxScheme;
  pphScheme: PphScheme;

  // Pelaksanaan, Pembayaran, SLA & Denda
  jenisKontrak: ContractType;
  tanggalMulai: string;
  tanggalSelesai: string;
  lokasiPekerjaan: string;
  caraPembayaran: PaymentSchedule;
  terminDeskripsi: string;
  jatuhTempoHariKerja: number;
  dendaPersenPerMil: number;
  dendaMaksPersen: number;

  // SLA Khusus Jasa Internet
  slaUptimePersen: string;
  slaBandwidthRatio: string;
  slaMttrJam: number;
  slaSupportHours: string;
  slaIpPublic: string;
  slaLatencyMs: string;
  slaPacketLoss: string;
  slaRestitusiKlausul: string;

  // Pengaturan Dokumen & Dasar Hukum
  dasarHukum: LegalBasisItem[];
  catatanTambahan: string;
  includeLampiranSsuk: boolean;
  includeLampiranSla: boolean;
  includeMeterai: boolean;
  paperSize: PaperSize;
  docFont: DocFont;
}

export interface CalculatedTotals {
  subtotal: number;
  dppNilaiLain: number;
  ppnAmount: number;
  ppnLabel: string;
  ppnShortLabel: string;
  grandTotal: number;
  pphAmount: number;
  pphLabel: string;
  estimasiNetto: number;
  terbilangGrandTotal: string;
}

export interface ComplianceCheck {
  id: string;
  label: string;
  regulation: string;
  status: 'sesuai' | 'perhatian' | 'perlu_dilengkapi';
  message: string;
}
