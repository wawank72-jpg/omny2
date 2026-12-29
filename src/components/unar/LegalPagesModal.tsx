import { X } from 'lucide-react';

export type LegalDocType = 'about' | 'privacy' | 'terms' | 'contact' | 'adsense';

interface LegalPagesModalProps {
  doc: LegalDocType | null;
  onClose: () => void;
}

export function LegalPagesModal({ doc, onClose }: LegalPagesModalProps) {
  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-slate-900">
            {doc === 'about' && 'Tentang UNAR.QSO.MY.ID'}
            {doc === 'privacy' && 'Kebijakan Privasi'}
            {doc === 'terms' && 'Syarat & Penafian (Disclaimer)'}
            {doc === 'contact' && 'Hubungi Pengelola'}
            {doc === 'adsense' && 'Checklist Persiapan Google AdSense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700">
          {doc === 'about' && (
            <>
              <p>
                <strong>UNAR.QSO.MY.ID</strong> adalah portal edukasi independen berbahasa Indonesia
                yang membantu calon maupun anggota amatir radio mempersiapkan diri menghadapi Ujian
                Negara Amatir Radio (UNAR) tingkat Siaga, Penggalang, dan Penegak.
              </p>
              <p>
                Kami menyajikan ringkasan materi asli mengenai Pancasila, Peraturan Radio, Teknik
                Radio, dan Bahasa Inggris amatir radio, dilengkapi simulasi CAT berwaktu, alat
                latihan Kode Morse CW berbasis browser, tabel Kode Q, fonetik internasional, serta
                kalkulator radio sederhana.
              </p>
              <p>
                Situs ini tidak berafiliasi langsung dengan lembaga pemerintahan maupun organisasi
                mana pun dan dikelola semata-mata sebagai sarana belajar komunitas.
              </p>
            </>
          )}

          {doc === 'privacy' && (
            <>
              <p className="text-xs text-slate-500">Terakhir diperbarui: 27 Desember 2026</p>
              <p>
                Privasi pengunjung sangat penting bagi UNAR.QSO.MY.ID. Dokumen ini menjelaskan jenis
                data yang dikumpulkan dan cara penggunaannya saat Anda mengakses situs kami.
              </p>
              <h3 className="text-base font-semibold text-slate-900">1. Penyimpanan Lokal &amp; Statistik Kunjungan</h3>
              <p>
                Skor terbaik dan riwayat simulasi CAT Anda disimpan langsung di penyimpanan lokal
                peramban (browser) Anda sendiri. Untuk menampilkan jumlah pengunjung online dan
                total kunjungan, situs menggunakan kode sesi acak sementara tanpa menyimpan nama,
                alamat email, maupun data pribadi pengunjung.
              </p>
              <h3 className="text-base font-semibold text-slate-900">2. Cookie &amp; Google AdSense</h3>
              <p>
                Situs ini dapat menampilkan iklan dari pihak ketiga, termasuk Google AdSense. Vendor
                pihak ketiga seperti Google menggunakan cookie untuk menayangkan iklan berdasarkan
                kunjungan Anda sebelumnya ke situs ini maupun situs lain di internet.
              </p>
              <p>
                Pengguna dapat memilih keluar dari iklan yang dipersonalisasi kapan saja melalui{' '}
                <strong>Setelan Iklan Google</strong> (adssettings.google.com) atau melalui pengaturan
                cookie di peramban masing-masing.
              </p>
              <h3 className="text-base font-semibold text-slate-900">3. Tautan Eksternal</h3>
              <p>
                Artikel kami dapat merujuk ke sumber resmi seperti portal SDPPI Komdigi. Kami tidak
                bertanggung jawab atas kebijakan privasi situs eksternal tersebut.
              </p>
            </>
          )}

          {doc === 'terms' && (
            <>
              <p>
                Seluruh soal latihan, pembahasan, dan artikel di UNAR.QSO.MY.ID disusun untuk
                tujuan pembelajaran mandiri. Meskipun kami berupaya menjaga ketepatan materi sesuai
                regulasi amatir radio di Indonesia, peraturan resmi dapat berubah sewaktu-waktu.
              </p>
              <p>
                Kelulusan pada simulasi CAT di situs ini <strong>bukan</strong> merupakan tanda
                kelulusan resmi maupun penerbitan Izin Amatir Radio (IAR). Pendaftaran dan ujian
                resmi hanya diselenggarakan oleh SDPPI Kementerian Komunikasi dan Digital (Komdigi).
              </p>
              <p>
                Dilarang menyalin ulang seluruh bank soal dan artikel kami secara otomatis untuk
                diterbitkan ulang sebagai situs duplikat tanpa izin pengelola.
              </p>
            </>
          )}

          {doc === 'contact' && (
            <>
              <p>
                Untuk koreksi soal, saran penambahan artikel materi UNAR, laporan teknis, maupun
                pertanyaan kerja sama, Anda dapat menghubungi pengelola situs melalui:
              </p>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800">
                <p>Situs: https://unar.qso.my.id</p>
                <p className="mt-1">Email redaksi: wawank72@gmail.com</p>
                <p className="mt-1">Wilayah: Indonesia</p>
              </div>
              <p className="text-xs text-slate-500">
                Pesan terkait koreksi soal dan regulasi akan diprioritaskan pada pembaruan berkala.
              </p>
            </>
          )}

          {doc === 'adsense' && (
            <>
              <p>
                Tampilan situs ini sudah dilengkapi fondasi teknis agar lebih siap diajukan ke
                Google AdSense: navigasi jelas, artikel asli berbahasa Indonesia, alat interaktif
                bernilai tambah, halaman Kebijakan Privasi/Tentang/Disclaimer/Kontak, serta file{' '}
                <code>robots.txt</code>, <code>sitemap.xml</code>, dan template <code>ads.txt</code>.
              </p>
              <h3 className="text-base font-semibold text-slate-900">
                Langkah Wajib Setelah Deploy ke unar.qso.my.id
              </h3>
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Pastikan subdomain <strong>unar.qso.my.id</strong> aktif menggunakan HTTPS (SSL).
                </li>
                <li>
                  Daftarkan <code>https://unar.qso.my.id</code> di <strong>Google Search Console</strong>{' '}
                  lalu kirimkan <code>https://unar.qso.my.id/sitemap.xml</code> agar cepat terindeks.
                </li>
                <li>
                  Tambah artikel unik secara berkala (idealnya 12–20 artikel mendalam seperti tips
                  antena 40m/2m, pembahasan soal tahunan, dan panduan perpanjangan IAR) agar tidak
                  dinilai <em>low-value content</em>.
                </li>
                <li>
                  Kode Google AdSense <code>ca-pub-1361465705040874</code> dan file{' '}
                  <code>public/ads.txt</code> sudah terpasang. Setelah domain aktif, pantau status
                  persetujuan situs dan aktivasi Auto Ads langsung di dashboard Google AdSense.
                </li>
                <li>
                  Saran penempatan iklan: gunakan Auto Ads yang dibatasi atau 1 slot di bawah
                  artikel/simulasi—hindari menempatkan iklan terlalu dekat dengan tombol pilihan
                  jawaban CAT agar tidak memicu klik tidak sengaja.
                </li>
              </ol>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
