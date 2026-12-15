# 06 — Roadmap Pengerjaan

Kerjakan berurutan. Di akhir tiap tahap: jalankan aplikasi, cek kriteria, lalu **minta review pemilik** sebelum lanjut.

## Tahap 0 — Fondasi
- [ ] Inisialisasi proyek Nuxt + Tailwind + TypeScript; ESLint/Prettier.
- [ ] Token warna, font, dan layout dasar (sidebar desktop + bottom nav mobile) sesuai `05-design-system.md`.
- [ ] `.env.example`, `.gitignore`, `runtimeConfig`.
- **Selesai jika**: halaman kosong dengan navigasi tampil benar di 360px dan 1440px.

## Tahap 1 — Lapisan data
- [ ] `server/utils/sheets.ts` (autentikasi service account + fungsi repository).
- [ ] Script/endpoint inisialisasi header 3 sheet.
- [ ] Skema `zod` untuk transaksi & pengaturan.
- **Selesai jika**: bisa menambah, membaca, mengubah, dan soft-delete transaksi lewat API (diuji dengan request manual).

## Tahap 2 — Autentikasi & keamanan
- [ ] Setup akun pertama, login, sesi 7 hari, logout.
- [ ] Atur PIN, buka kunci PIN, auto-lock 15 menit, penguncian setelah gagal.
- [ ] Lupa & reset password via email.
- [ ] Server middleware proteksi API + middleware rute client.
- [ ] Header keamanan, cek Origin, rate limit.
- **Selesai jika**: semua item di daftar periksa `04-auth-security.md` tercentang, dan API tidak bisa diakses tanpa sesi + PIN.

## Tahap 3 — Halaman Input
- [ ] Form lengkap + `CurrencyInput` + perilaku setelah submit.
- [ ] Kartu saldo sekarang & pengeluaran hari ini, transaksi terakhir.
- **Selesai jika**: kriteria di `02-fitur.md` §1 terpenuhi di HP sungguhan.

## Tahap 4 — Saldo, Riwayat, Pengaturan
- [ ] Perhitungan saldo di server.
- [ ] Halaman Riwayat (filter, cari, edit, hapus).
- [ ] Halaman Pengaturan.

## Tahap 5 — Dashboard
- [ ] Endpoint agregasi per periode.
- [ ] Semua komponen §3 + empty state.
- **Selesai jika**: angka cocok dengan perhitungan manual dari sheet.

## Tahap 6 — Deploy & uji akhir
- [ ] Env var di Vercel, deploy produksi.
- [ ] Uji di HP (Android/iOS) dan desktop (Chrome, Safari/Firefox).
- [ ] Uji keamanan dasar: akses API tanpa cookie → 401; PIN salah 5x → kembali ke login; tautan reset kedaluwarsa → ditolak.
- [ ] Opsional: "Add to Home Screen" (meta tag ikon & theme-color) agar terasa seperti aplikasi di HP.

## Setelah v1
Pemilik meninjau `BACKLOG-saran.md` dan memilih item yang akan ditambahkan.
