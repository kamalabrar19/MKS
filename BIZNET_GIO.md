# Biznet Gio - aplikasi internal MKS

Status: kode produksi disiapkan; belum dipasang di Biznet Gio.

Gunakan instance VPS/server Biznet Gio yang menjalankan Node.js 22+. Jenis layanan dan akses server perlu dikonfirmasi sebelum deployment. Jangan upload `dist` saja sebagai website statis: endpoint Gemini dan login membutuhkan server Node.

## Pengaturan deployment

- Repository: `kamalabrar19/MKS`.
- Pilih direktori yang berisi `package.json` ini sebagai root aplikasi.
- Install: `npm ci`.
- Build: `npm run build`.
- Start: `npm start`.
- Entrypoint: `server/production.js`.
- Port: `PORT` dari hosting, default 3000.
- Sertakan `prompt_rules.txt`, `server`, `src`, dan output build `dist` dalam runtime. Backend mengimpor modul kalkulasi dari `src`.

## Environment variables pada server

| Variabel | Nilai |
| --- | --- |
| `NODE_ENV` | `production` |
| `APP_ORIGIN` | Origin HTTPS yang benar, misalnya `https://internal.domainmu.com` |
| `GEMINI_API_KEY` | Kunci Gemini; jangan masukkan ke repository |
| `INTERNAL_USERNAME` | Username aplikasi internal |
| `INTERNAL_PASSWORD` | Password acak aplikasi, minimal 16 karakter; berbeda dari akun hosting |
| `PORT` | Ikuti platform; default 3000 |

Server menolak berjalan jika konfigurasi login tidak lengkap. HTTPS harus aktif di Biznet Gio sebelum memakai login. Origin dan Host harus cocok dengan `APP_ORIGIN`; jika ada beberapa domain, arahkan semuanya ke satu origin. Reverse proxy HTTPS harus meneruskan Host domain asli saat proxy ke Node dan mendukung respons streaming tanpa buffering. Jangan membuka port Node langsung ke internet.

Login memakai dialog bawaan browser (HTTP Basic Authentication), melindungi halaman, aset, dan API. Tidak ada pendaftaran publik. Tutup sesi browser setelah memakai aplikasi pada perangkat bersama. Jangan menggunakan `npm run dev` atau `npm run preview` sebagai server hosting: login hanya diterapkan oleh `npm start`.

## Sebelum menyatakan deployment selesai

1. Buka domain tanpa kredensial: halaman meminta login; `/api/summary` juga harus meminta login.
2. Login dengan akun aplikasi dan hitung data contoh.
3. Pastikan streaming AI menghasilkan teks dan export PDF berfungsi.
4. Pastikan `/.env.local`, `/prompt_rules.txt`, dan `/server/summary.js` tidak bisa diunduh.
5. Pastikan alamat menggunakan HTTPS dan domain sesuai `APP_ORIGIN`.

Jangan menyimpan password Biznet Gio, token GitHub, atau kunci Gemini dalam dokumen ini maupun Git. Jika rahasia pernah dibagikan, ganti melalui layanan masing-masing.

## Data yang diperlukan untuk deployment

Pastikan instance yang akan dipakai sudah ada. Catat jenis layanan, IP publik, sistem operasi, user SSH, cara akses SSH yang tersedia, dan domain/subdomain. Jangan membuat layanan berbayar baru sebelum pengguna menyetujuinya. Kredensial portal berbeda dari login SSH dan login aplikasi internal.

Akses portal: https://portal.biznetgio.com/. Untuk NEO Lite/Lite Pro, periksa Compute lalu pilih instance. Akses server dapat memakai web console atau SSH sesuai konfigurasi layanan. Jangan menyimpan password akun portal dalam source code.
