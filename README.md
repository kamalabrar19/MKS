# Numerology Pythagoras MKS

Aplikasi React + Vite untuk eksplorasi numerologi Pythagoras berdasarkan booklet Workshop Numerology Pythagoras oleh Rudy Gunawan (101 halaman).

## Menjalankan

Gunakan Node.js 18 atau lebih baru (Node.js 22 LTS dianjurkan).

```powershell
cd "D:\MKS\numerology pythagoras MKS"
npm install
npm run dev
```

Buka URL lokal dari Vite. Build produksi: `npm run build`. Pratinjau build: `npm run preview`. Pengujian rumus: `npm test`.

## Fitur

- Empat Life Core dengan bobot 40/30/20/10, tema dominan, Strong Number.
- Perhitungan nama per kata; vokal A/I/U/E/O dan konsonan, Master dan Karmic.
- Personality, Attitude, Growth, Maturity, angka hadir dan Karmic Lesson.
- Life Cycle, empat Pinnacle dan Challenge, Personal Year yang dapat dipilih.
- Perbandingan pasangan per posisi dan matriks harmoni 9×9 dari booklet.
- Mode personal, kelompok dinamis, perusahaan; arsip klien di IndexedDB per browser dan origin, serta unduhan PDF dengan grafik vektor.

## Ringkasan AI internal

Website ini hanya untuk penggunaan lokal/internal, tidak dipublikasikan. Server Vite terikat ke `127.0.0.1`. Jangan memakai `--host 0.0.0.0`, tunnel publik, atau mengunggah folder proyek beserta file rahasianya.

Kunci Gemini disimpan di `.env.local` sebagai `GEMINI_API_KEY`. Jika menyiapkan instalasi baru, salin `.env.example` menjadi `.env.local`, isi kunci, lalu mulai ulang server. Jangan memakai awalan `VITE_` untuk kunci. File rahasia diabaikan Git dan tidak masuk bundle browser.

Menjalankan analisis langsung memulai streaming model `gemini-3.1-flash-lite`. Endpoint `/api/summary` tersedia pada `npm run dev` maupun `npm run preview`; membuka `dist/index.html` langsung tidak menjalankan backend AI.

Perhitungan tetap deterministik di browser; AI hanya menjelaskan hasil numerik. Payload tidak memuat nama, tanggal lahir, atau susunan huruf nama. Untuk kelompok, aplikasi mengirim frekuensi angka per posisi dalam satu permintaan. Laporan dan ringkasan selesai tersimpan di browser yang digunakan; membersihkan data situs menghapus arsip tersebut.

Gunakan proyek Google AI Studio **Free tier**, tanpa billing berbayar. Ketersediaan model dan kuota gratis ditentukan Google. Tidak ada parameter API yang memaksa suatu panggilan menjadi gratis bila proyek sudah berada di tier berbayar. Aplikasi tidak mengaktifkan billing, tidak melakukan retry otomatis, dan tidak berpindah model saat kuota habis. Pada Free tier, konten dapat digunakan Google untuk meningkatkan produknya. Lihat https://ai.google.dev/gemini-api/docs/pricing.

Jika koneksi gagal, perhitungan lokal tetap tersedia dan panel AI menampilkan pesan kesalahan. Error 429 berarti batas kuota/permintaan; 401/403 berarti kunci/izin proyek perlu diperiksa. Jangan membagikan `.env.local`.

Numerologi merupakan interpretasi simbolik, bukan asesmen ilmiah atau prediksi. Add-on Essence Year menggunakan transit huruf setiap bagian nama pada ulang tahun dalam tahun analisis; konvensi tambahan ini belum diverifikasi terhadap booklet.


## Pembaruan alur otomatis

Nama diisi dalam tiga field (depan wajib; tengah dan belakang opsional). Perhitungan sinkron tetap menggunakan nama lengkap gabungan per kata. Bobot Life Core tetap: Life Path 40%, Ability 30%, Motivation 20%, Birthdate 10%. Angka dan warna setiap komponen mengikuti hasil profil.

Unduh PDF tersedia segera setelah perhitungan. PDF menggunakan narasi berbasis hasil ketika AI belum selesai atau tidak tersedia. Add-on siklus disertakan hanya jika dipilih.

Model memakai `thinkingLevel=minimal` dan batas 768 token. Akses model dan kuota tetap mengikuti proyek Google.

Verifikasi langsung: model 2.5 menolak pengguna baru (404); 3.8 mengembalikan 503. Model 3.1 Flash-Lite berhasil menghasilkan teks dengan kunci proyek ini.

## Prompt ringkasan

Edit `prompt_rules.txt` di akar proyek untuk mengubah gaya feedback. Backend membaca file ini setiap permintaan baru (tanpa restart). Output diarahkan menjadi 100–140 kata dalam tiga paragraf dengan bahasa hangat, tidak menghakimi, dan tanpa diagnosis. Ringkasan yang sudah ada tetap tersimpan sementara; klik Buat ulang ringkasan setelah mengubah prompt. Sertakan file TXT saat memindahkan proyek, termasuk saat memakai npm run preview.
