import type { SpkData, CalculatedTotals } from '../types/spk';
import { formatRupiah, formatTanggalId, calcDurationDays } from '../lib/spkUtils';

export interface SsukArticle {
  nomor: number;
  judul: string;
  ayat: string[];
}

export function buildSsukArticles(data: SpkData, totals: CalculatedTotals): SsukArticle[] {
  const days = calcDurationDays(data.tanggalMulai, data.tanggalSelesai);
  const durasiText = days ? `${days} (${days === 365 ? 'tiga ratus enam puluh lima' : days === 366 ? 'tiga ratus enam puluh enam' : `${days}`}) hari kalender` : 'sesuai jadwal pelaksanaan';

  return [
    {
      nomor: 1,
      judul: 'LINGKUP PEKERJAAN',
      ayat: [
        `PENYEDIA berkewajiban melaksanakan pekerjaan ${data.namaPaket} secara lengkap, andal, dan sesuai spesifikasi teknis serta Service Level Agreement (SLA) sebagaimana tercantum dalam Surat Perintah Kerja (SPK) ini dan lampiran-lampirannya.`,
        'Lingkup pekerjaan meliputi penyediaan jaringan/akses internet, pemasangan dan konfigurasi perangkat akhir milik PENYEDIA (modem/ONT/router/media converter apabila dipinjamkan), pengujian kecepatan dan kestabilan koneksi (uji terima), pemeliharaan selama masa berlangganan, serta dukungan teknis 24 jam sehari dan 7 hari seminggu sesuai ketentuan SLA.',
      ],
    },
    {
      nomor: 2,
      judul: 'HUKUM YANG BERLAKU',
      ayat: [
        'Keabsahan, interpretasi, dan pelaksanaan SPK ini didasarkan kepada hukum Negara Kesatuan Republik Indonesia.',
        'Pengadaan ini tunduk pada Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah sebagaimana telah diubah terakhir dengan Peraturan Presiden Nomor 46 Tahun 2025, Peraturan LKPP Nomor 12 Tahun 2021, serta ketentuan peraturan perundang-undangan di bidang telekomunikasi dan perpajakan yang berlaku.',
      ],
    },
    {
      nomor: 3,
      judul: 'HARGA SPK',
      ayat: [
        `Harga SPK yang disepakati adalah sebesar ${formatRupiah(totals.grandTotal)} (${totals.terbilangGrandTotal}) termasuk pajak yang sah menurut peraturan perundang-undangan yang berlaku.`,
        'Harga SPK telah memperhitungkan seluruh biaya pelaksanaan pekerjaan, tenaga kerja, transportasi, perangkat instalasi, pengujian, pemeliharaan rutin, keuntungan, biaya overhead, serta kewajiban perpajakan (kecuali ditentukan lain secara tertulis dalam Adendum SPK).',
        `Jenis kontrak yang digunakan adalah kontrak ${data.jenisKontrak}.`,
      ],
    },
    {
      nomor: 4,
      judul: 'HAK DAN KEWAJIBAN PENYEDIA',
      ayat: [
        'PENYEDIA berhak menerima pembayaran atas layanan yang telah dilaksanakan dan diterima dengan baik oleh PPK sesuai ketentuan SPK ini.',
        'PENYEDIA berkewajiban memiliki dan mempertahankan izin penyelenggaraan Jasa Akses Internet (ISP) yang sah dan masih berlaku dari kementerian/instansi berwenang selama masa kontrak.',
        'PENYEDIA berkewajiban menjaga kerahasiaan data, lalu lintas jaringan, dan informasi kedinasan milik PPK/Instansi serta dilarang mengalihkan sebagian atau seluruh pekerjaan kepada pihak lain tanpa persetujuan tertulis PPK.',
        'PENYEDIA berkewajiban memberikan laporan kinerja layanan (MRTG/monitoring uptime) dan pemberitahuan tertulis sebelum pelaksanaan pemeliharaan terjadwal (scheduled maintenance) sekurang-kurangnya 2×24 jam sebelumnya.',
      ],
    },
    {
      nomor: 5,
      judul: 'HAK DAN KEWAJIBAN PPK',
      ayat: [
        'PPK berhak mengawasi, memeriksa mutu layanan, menguji kecepatan (bandwidth), dan meminta laporan ketersediaan jaringan setiap saat.',
        'PPK berhak menerima restitusi/potongan tagihan atas penurunan kinerja layanan di bawah target SLA dan mengenakan denda keterlambatan sesuai ketentuan SPK.',
        'PPK berkewajiban menyediakan akses lokasi instalasi, ruang perangkat, catu daya listrik yang memadai, serta menunjuk narahubung teknis untuk koordinasi aktivasi dan penanganan gangguan.',
        'PPK berkewajiban membayar tagihan yang sah dan lengkap kepada PENYEDIA sesuai jadwal serta jangka waktu pembayaran yang disepakati.',
      ],
    },
    {
      nomor: 6,
      judul: 'WAKTU PELAKSANAAN DAN MASA LAYANAN',
      ayat: [
        `Jangka waktu pelaksanaan/masa layanan berlaku mulai tanggal ${formatTanggalId(data.tanggalMulai)} sampai dengan tanggal ${formatTanggalId(data.tanggalSelesai)} (${durasiText}).`,
        'Apabila terjadi keterlambatan aktivasi atau penyerahan pekerjaan yang bukan disebabkan oleh Keadaan Kahar atau kesalahan PPK, maka PENYEDIA dikenakan denda keterlambatan.',
      ],
    },
    {
      nomor: 7,
      judul: 'INSTALASI, UJI TERIMA, DAN SERAH TERIMA PEKERJAAN',
      ayat: [
        'Setelah instalasi selesai, PPK bersama Pejabat/Tim Pemeriksa Hasil Pekerjaan dan PENYEDIA melaksanakan Uji Terima (User Acceptance Test / UAT) yang mencakup uji kecepatan unggah/unduh, latensi, packet loss, konektivitas IP Public (bila ada), serta pemeriksaan kerapian instalasi.',
        'Hasil pemeriksaan dan uji terima dituangkan dalam Berita Acara Uji Terima / Berita Acara Pemeriksaan Pekerjaan dan Berita Acara Serah Terima (BAST) yang ditandatangani Para Pihak.',
      ],
    },
    {
      nomor: 8,
      judul: 'TINGKAT LAYANAN (SLA) DAN RESTITUSI DOWNTIME',
      ayat: [
        `PENYEDIA menjamin tingkat ketersediaan layanan (uptime) minimal ${data.slaUptimePersen} setiap bulan dengan rasio bandwidth ${data.slaBandwidthRatio} dan Mean Time To Repair (MTTR) maksimal ${data.slaMttrJam} jam sejak tiket gangguan dibuka.`,
        data.slaRestitusiKlausul,
        'Gangguan yang disebabkan oleh pemadaman listrik lokal milik PPK, kerusakan jaringan LAN internal setelah titik demarkasi, atau Keadaan Kahar tidak dihitung sebagai downtime.',
      ],
    },
    {
      nomor: 9,
      judul: 'PERPAJAKAN DAN BEA METERAI',
      ayat: [
        'Seluruh kewajiban perpajakan yang timbul akibat pelaksanaan SPK ini menjadi tanggung jawab masing-masing pihak sesuai ketentuan peraturan perundang-undangan perpajakan yang berlaku di Indonesia.',
        'Untuk penyerahan Jasa Kena Pajak non-mewah termasuk jasa internet, penghitungan PPN berpedoman pada Undang-Undang HPP dan PMK Nomor 131 Tahun 2024 (tarif 12% atas DPP Nilai Lain sebesar 11/12 dari harga penggantian, efektif 11%).',
        'Sesuai PMK Nomor 141/PMK.03/2015, atas pembayaran jasa internet termasuk sambungannya dilakukan pemotongan PPh Pasal 23 sebesar 2% dari jumlah bruto tidak termasuk PPN (atau 4% apabila PENYEDIA tidak memiliki NPWP), kecuali PENYEDIA menyerahkan SKB atau surat keterangan pajak yang sah.',
        'Bea Meterai atas SPK ini sebesar Rp10.000,00 (sepuluh ribu rupiah) per naskah asli ditanggung sesuai kesepakatan dan ketentuan UU Nomor 10 Tahun 2020 tentang Bea Meterai.',
      ],
    },
    {
      nomor: 10,
      judul: 'PEMBAYARAN',
      ayat: [
        `Cara pembayaran dilaksanakan secara ${data.caraPembayaran}. ${data.terminDeskripsi}`,
        `Pembayaran dilakukan melalui transfer ke rekening ${data.penyediaBank} Nomor ${data.penyediaRekening} atas nama ${data.penyediaAtasNama} paling lambat ${data.jatuhTempoHariKerja} (${data.jatuhTempoHariKerja}) hari kerja setelah dokumen tagihan dinyatakan lengkap dan benar oleh PPK.`,
      ],
    },
    {
      nomor: 11,
      judul: 'KEPEMILIKAN PERANGKAT DAN PENARIKAN',
      ayat: [
        'Perangkat aktif milik PENYEDIA yang bersifat pinjam-pakai (seperti ONT, media converter, atau router managed) tetap menjadi milik PENYEDIA dan wajib dirawat oleh PPK dari kerusakan akibat kelalaian penggunaan.',
        'Setelah masa layanan berakhir dan tidak diperpanjang, PENYEDIA dapat menarik kembali perangkat pinjam-pakai tersebut dengan koordinasi tertulis dan Berita Acara Penarikan Perangkat tanpa merusak fasilitas gedung PPK.',
      ],
    },
    {
      nomor: 12,
      judul: 'DENDA DAN GANTI RUGI',
      ayat: [
        `Denda keterlambatan sebesar ${data.dendaPersenPerMil}‰ (${data.dendaPersenPerMil} per mil) per hari keterlambatan dihitung dari nilai kontrak atau nilai bagian kontrak yang terlambat (sebelum PPN), dengan besaran maksimal ${data.dendaMaksPersen}% dari nilai kontrak.`,
        'Denda dapat dipotong langsung dari pembayaran tagihan PENYEDIA atau disetorkan ke Kas Negara/Daerah sesuai ketentuan pengelolaan keuangan negara/daerah.',
      ],
    },
    {
      nomor: 13,
      judul: 'PERUBAHAN SPK (ADENDUM)',
      ayat: [
        'SPK ini hanya dapat diubah melalui Adendum tertulis yang ditandatangani oleh Para Pihak apabila terdapat perubahan ruang lingkup/spesifikasi layanan, perubahan jadwal pelaksanaan, perubahan lokasi titik pasang, atau perubahan administrasi yang disepakati.',
        'Perubahan nilai kontrak tidak boleh melampaui batas ketentuan metode pengadaan yang berlaku kecuali berdasarkan ketentuan peraturan perundang-undangan.',
      ],
    },
    {
      nomor: 14,
      judul: 'KEADAAN KAHAR (FORCE MAJEURE)',
      ayat: [
        'Keadaan Kahar adalah suatu keadaan di luar kehendak Para Pihak dan tidak dapat diperkirakan sebelumnya, termasuk bencana alam, gempa bumi, banjir besar, kebakaran hebat, kerusuhan, perang, pemogokan umum, atau kebijakan pemerintah yang berdampak langsung terhadap pelaksanaan SPK.',
        'Pihak yang mengalami Keadaan Kahar wajib memberitahukan secara tertulis paling lambat 7 (tujuh) hari kalender sejak kejadian dengan bukti pendukung yang sah dari instansi berwenang.',
      ],
    },
    {
      nomor: 15,
      judul: 'PEMUTUSAN SPK',
      ayat: [
        'PPK dapat memutuskan SPK secara sepihak apabila PENYEDIA lalai/wanprestasi, gagal memenuhi aktivasi melebihi batas maksimal denda, berulang kali gagal memenuhi target SLA tanpa perbaikan memadai, izin ISP dicabut, atau terbukti melakukan praktik KKN.',
        'Pemutusan SPK oleh PENYEDIA hanya dapat dilakukan apabila PPK gagal memenuhi kewajiban pembayaran melebihi batas waktu yang ditentukan setelah melalui teguran tertulis berturut-turut.',
      ],
    },
    {
      nomor: 16,
      judul: 'LARANGAN KORUPSI, KOLUSI, DAN NEPOTISME',
      ayat: [
        'Para Pihak dilarang menawarkan, menerima, atau menjanjikan suap, gratifikasi, atau imbalan dalam bentuk apa pun yang bertentangan dengan hukum terkait pelaksanaan SPK ini.',
        'Pelanggaran atas ketentuan ini menjadi dasar pemutusan SPK serta pengenaan sanksi daftar hitam dan proses hukum sesuai peraturan perundang-undangan.',
      ],
    },
    {
      nomor: 17,
      judul: 'PENYELESAIAN PERSELISIHAN',
      ayat: [
        'Setiap perselisihan yang timbul akibat pelaksanaan SPK ini terlebih dahulu diselesaikan secara musyawarah untuk mufakat oleh Para Pihak.',
        `Apabila musyawarah tidak mencapai kesepakatan dalam waktu 30 (tiga puluh) hari kalender, perselisihan diselesaikan melalui Layanan Penyelesaian Sengketa Kontrak LKPP, mediasi, arbitrase, atau Pengadilan Negeri di wilayah hukum ${data.kotaPenetapan || 'tempat kedudukan PPK'}.`,
      ],
    },
  ];
}
