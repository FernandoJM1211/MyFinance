# 01 — Overview

## Tujuan
Aplikasi pribadi untuk:
1. Mencatat **pemasukan** dan **pengeluaran** secepat mungkin (terutama dari HP).
2. Mengetahui **saldo sekarang** secara otomatis dari saldo awal + semua transaksi.
3. Melihat **analisis** keuangan di dashboard.

Pengguna: **1 orang (pemilik)**. Tidak ada registrasi publik.

## Ruang lingkup v1 (desain awal)
| Area | Isi v1 |
|---|---|
| Input | Toggle Pemasukan/Pengeluaran; jenis (primer/sekunder/tersier) khusus pengeluaran; nominal dengan format rupiah otomatis; keterangan opsional; tanggal (otomatis hari ini, bisa diubah); tombol submit |
| Saldo | Saldo awal diisi pemilik; saldo sekarang dihitung otomatis |
| Dashboard | Ringkasan bulan ini, komposisi primer/sekunder/tersier, tren, arus kas, grafik saldo |
| Riwayat | Daftar transaksi + filter + edit + hapus |
| Pengaturan | Saldo awal, nama, ganti PIN, ganti password, logout |
| Autentikasi | Email + password (sesi 7 hari) + PIN setiap membuka aplikasi; lupa password via email |

Catatan: beberapa item di atas (tanggal, riwayat, isi dashboard) berasal dari diskusi saran, tapi **sudah disetujui masuk v1** karena dibutuhkan agar sistem berfungsi. Saran lain yang belum disetujui ada di `BACKLOG-saran.md`.

## Di luar ruang lingkup v1
- Multi-pengguna / berbagi akun
- Saldo terpisah per rekening/e-wallet (v1 = **satu saldo gabungan**)
- Mode terang
- Semua item di `BACKLOG-saran.md`

## Istilah
| Istilah | Arti |
|---|---|
| Transaksi | Satu catatan pemasukan atau pengeluaran |
| Primer | Kebutuhan pokok (makan, tagihan, transport kerja, cicilan wajib) |
| Sekunder | Penunjang, penting tapi bisa ditunda |
| Tersier | Keinginan / gaya hidup |
| Saldo awal | Jumlah tabungan saat mulai memakai aplikasi |
| Arus kas | Pemasukan − pengeluaran pada suatu periode |
| Rasio tabungan | Arus kas ÷ pemasukan × 100% |

## Stack
- **Nuxt** (versi stabil terbaru), server routes Nitro untuk API
- **Tailwind CSS** (versi terbaru)
- **Google Sheets API** lewat *service account* (library `googleapis` atau `google-auth-library` + REST)
- **Vercel** untuk deploy
- Pendukung yang disarankan: `nuxt-auth-utils` (sesi terenkripsi + hash password), `nuxt-security` (header keamanan, rate limit dasar), `zod` (validasi), library grafik yang mendukung area chart halus (mis. ApexCharts via `vue3-apexcharts`, dirender client-only), layanan email transaksional (mis. Resend) untuk reset password.
