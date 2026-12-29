PANDUAN DEPLOY QSO.MY.ID KE GITHUB & DASHBOARD CLOUDFLARE
========================================================

Susunan isi file ZIP ini (13 file, langsung siap upload):
  worker.js
  wrangler.toml
  README_DEPLOY.txt
  public/
    index.html
    app.js
    world-map.js
    mic-worklet.js
    manifest.json
    sw.js
    foto.jpg
    icon-192.png
    icon-512.png
    icon-maskable.png

Catatan: Semua file statis sudah berada di dalam folder public/ sehingga langsung cocok dengan konfigurasi wrangler.toml (directory = "./public").


CARA 1: UPLOAD LEWAT GITHUB + DASHBOARD CLOUDFLARE (TANPA TERMINAL)
--------------------------------------------------------------------
1. Ekstrak file ZIP ini di komputer/HP Anda.
2. Buka repositori GitHub Anda:
     https://github.com/wawank72-jpg/qso3my.id
   Klik "Add file" -> "Upload files", lalu tarik dan lepas:
   - worker.js
   - wrangler.toml
   - README_DEPLOY.txt
   - folder public/ (beserta seluruh 10 file di dalamnya)
   Catatan: Pastikan struktur di GitHub tetap persis sama (folder public/ tidak terbungkus folder tambahan), lalu klik "Commit changes".
3. Buka Dashboard Cloudflare (https://dash.cloudflare.com) -> menu "Workers & Pages".
   - Jika ingin membuat Worker baru: klik "Create" -> "Continue with GitHub" -> pilih repo wawank72-jpg/qso3my.id -> klik "Save and Deploy".
   - Jika sudah terhubung ke GitHub: Cloudflare akan otomatis mendeteksi commit baru dan melakukan deploy ulang.
   - Penting: Pastikan baris name = "qso3my-id" di dalam file wrangler.toml sesuai dengan nama Worker di Dashboard Cloudflare Anda.
4. Atur / periksa Secret KODE akses:
   Di Worker Anda -> buka tab "Settings" -> "Variables and Secrets" -> tambahkan Secret bernama KODE (tipe: Secret/Encrypt, minimal 8 karakter, ganti dengan kode pilihan Anda).
   Jangan simpan kode akses di dalam file kode atau GitHub!
5. Hubungkan domain live.qso.my.id (atau qso.my.id):
   Di tab "Settings" -> "Domains & Routes" -> "Add" -> "Custom Domain", masukkan live.qso.my.id lalu simpan. Cloudflare akan otomatis membuat record DNS dan SSL HTTPS untuk subdomain tersebut.


CARA 2: UPLOAD LEWAT TERMINAL (WRANGLER CLI)
--------------------------------------------
1. Pastikan Node.js sudah terpasang di komputer Anda.
2. Ekstrak file ZIP ini ke satu folder baru, lalu buka Terminal di folder tersebut.
3. Login Cloudflare:
     npx wrangler login
4. Atur Secret KODE akses (minimal 8 karakter):
     npx wrangler secret put KODE
5. Deploy ke Cloudflare:
     npx wrangler deploy


CATATAN PENTING
---------------
- File pratinjau desain CW (mockup) TIDAK disertakan di dalam ZIP agar paket produksi tetap bersih dan ringan.
- Pastikan Worker menggunakan paket kompatibel Durable Objects SQLite (sudah dikonfigurasi otomatis di wrangler.toml pada bagian [[migrations]]).
- Jika setelah update tampilan lama masih muncul di HP, tutup lalu buka ulang halaman atau hapus cache situs karena Service Worker menggunakan versi terbaru (qso-v17).


FITUR & PERBAIKAN YANG SUDAH TERPASANG
--------------------------------------
- Transceiver HF SDR dual-VFO lengkap dengan audio Push-to-Talk 16 kHz mu-law, file mic-worklet.js (downsampling otomatis 44.1/48 kHz ke 16 kHz + fallback ScriptProcessorNode), dan waterfall/spektrum audio asli.
- Panel Dunia HF Live 4 tab terintegrasi di samping radio: langsung terbuka di tab RX Dunia dengan receiver VK4DL/SDR2 Australia (160m–10m, 13 profil HF asli), 6 stasiun HF terverifikasi (VK4DL Australia, W6MFB USA, Vietanh Vietnam, YD1GGQ Bandung, S52MP Slovenia, HB9HEH Swiss) + peta ReceiverBook, otomatis ikut tune saat klik tombol band atau ganti VFO; ditambah tab On Air (DXSummit.fi / HamQTH, POTA, SOTA, grafik aktivitas per band dari spot asli), Peta HF (KC2G MUF & NOAA D-RAP), dan Web Dunia (PSK Reporter, DXSummit, DXHeat).
- Kartu e-QSL digital PNG (bisa diedit & diunduh) dan fitur Kirim Pesan langsung (chat) per kanal WebSocket lengkap dengan notifikasi pesan baru.
- Peta stasiun QRV otomatis zoom ke wilayah Indonesia (Sabang–Merauke) dengan tombol ganti ke tampilan DUNIA.
- Pindah kanal mulus tanpa memutus koneksi WebSocket, nada konfirmasi TX/Busy/Roger, dan peringatan TOT 10 detik sebelum batas 60 detik.
- Keamanan: kode akses hanya disimpan di memori sesi (tidak di localStorage), rate-limit terpisah antara audio dan kontrol sehingga lepas PTT selalu instan, dan header keamanan HTTP aktif.
