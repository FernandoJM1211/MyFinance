# 01 — Gambaran Sistem

## Apa itu MyFinance

Aplikasi web **pribadi (1 pengguna/pemilik)** untuk:

1. Mencatat **pemasukan** dan **pengeluaran** secepat mungkin (target < 15 detik di HP).
2. Mengetahui **saldo sekarang** otomatis dari saldo awal + semua transaksi.
3. Melihat **analisis** keuangan di dashboard.

Tidak ada registrasi publik. Akun dibuat sekali lewat halaman `/setup` (butuh token setup).
Nama "MyFinance" dipilih pemilik menggantikan placeholder "Dompetku" dari blueprint (K-24).

Sumber spesifikasi asli: [blueprint/](blueprint/) (hasil diskusi di Claude Desktop, 14 Des 2026).
Dokumen di folder ini adalah versi "hidup" yang mengikuti kode.

## Ruang lingkup v1

| Area | Isi |
| --- | --- |
| Input (`/`) | Toggle Pengeluaran/Pemasukan, jenis primer/sekunder/tersier (khusus pengeluaran), nominal format rupiah otomatis, keterangan opsional (maks. 100), tanggal (default hari ini WIB, tidak boleh masa depan), Simpan |
| Saldo | Saldo awal + tanggal saldo awal di Pengaturan; saldo sekarang dihitung di server |
| Dashboard (`/dashboard`) | 4 kartu statistik + % perubahan, tren area chart, komposisi pengeluaran, pengeluaran per bulan, grafik saldo, rata-rata harian, 5 pengeluaran terbesar; filter periode |
| Riwayat (`/riwayat`) | Daftar per tanggal + total harian, filter bulan/tipe/jenis, cari keterangan, edit, hapus (soft delete), muat lebih banyak (50) |
| Pengaturan (`/pengaturan`) | Nama, saldo awal, tanggal saldo awal, ganti PIN, ganti password, kunci sekarang, logout |
| Autentikasi | Email + password (sesi 7 hari) + PIN 6 digit; lupa password via email |

**Di luar v1:** multi-pengguna, saldo per rekening/e-wallet (v1 = satu saldo gabungan), mode terang,
dan semua item di [BACKLOG-saran.md](BACKLOG-saran.md).

## Peta halaman

| Rute | Halaman | Akses |
| --- | --- | --- |
| `/setup` | Buat akun pertama (sekali pakai) | Publik + token setup |
| `/login` | Masuk email + password | Publik |
| `/lupa-password` | Minta tautan reset | Publik |
| `/reset-password?token=…` | Atur password baru | Publik (token valid) |
| `/atur-pin` | Buat PIN pertama kali | Sudah login, PIN belum ada |
| `/pin` | Buka kunci dengan PIN | Sudah login |
| `/` | Input transaksi (halaman utama) | Login + PIN |
| `/dashboard` | Dashboard | Login + PIN |
| `/riwayat` | Riwayat | Login + PIN |
| `/pengaturan` | Pengaturan | Login + PIN |

Navigasi: sidebar di desktop (≥ 1024px), bottom navigation di HP/tablet (Catat · Dashboard · Riwayat · Pengaturan).

## Alur autentikasi

```
Buka aplikasi
  └─ Sesi valid? (cookie ada, session_version cocok, ≤ 7 hari sejak login)
       ├─ Tidak → /login ── sukses ──┬─ PIN belum ada → /atur-pin → terbuka
       │                             └─ PIN ada ──────→ /pin
       └─ Ya → Terbuka? (ada aktivitas < 15 menit terakhir)
                ├─ Ya → lanjut ke halaman
                └─ Tidak → /pin ─┬─ benar → terbuka (kembali ke halaman tujuan)
                                 └─ salah 5x berturut-turut → semua sesi dicabut → /login
```

Status sesi yang dipakai di kode (`StatusAuth`): `anonim` · `atur-pin` · `terkunci` · `terbuka`.

| Peristiwa | Akibat |
| --- | --- |
| Login password berhasil | Sesi baru 7 hari (absolut, tidak diperpanjang), status masih terkunci → PIN |
| Request API / interaksi pengguna | Batas kunci digeser 15 menit ke depan |
| Klik "Kunci sekarang" | Status terkunci → `/pin` (sesi tetap) |
| Membuat PIN pertama (`/atur-pin`) | Wajib memasukkan password akun lagi (K-26) |
| 5x PIN salah (global, atau 5x dari satu sesi) | `session_version` naik → semua perangkat keluar + PIN terkunci 15 menit (berlipat, maks. 24 jam), tetap berlaku walau login ulang |
| 5x password salah | Login terkunci 15 menit (berlipat ganda tiap penguncian berikutnya, maks. 24 jam) |
| Ganti password | `session_version` naik; perangkat ini tetap masuk, perangkat lain keluar |
| Reset password via email | `session_version` naik; semua perangkat keluar |
| Logout | Sesi perangkat ini dicabut di server (salinan cookie ikut mati) lalu cookie dihapus; perangkat lain tetap masuk |
| Request dari situs lain (Sec-Fetch-Site ≠ same-origin) | Tidak dihitung sebagai aktivitas → tidak menggeser kunci otomatis |

## Istilah

| Istilah | Arti |
| --- | --- |
| Transaksi | Satu catatan pemasukan atau pengeluaran |
| Primer | Kebutuhan pokok (makan, tagihan, transport kerja, cicilan wajib) |
| Sekunder | Penunjang, penting tapi bisa ditunda |
| Tersier | Keinginan / gaya hidup |
| Saldo awal | Jumlah tabungan saat mulai memakai aplikasi |
| Arus kas | Pemasukan − pengeluaran pada suatu periode |
| Rasio tabungan | Arus kas ÷ pemasukan × 100% |
| Terbuka / terkunci | Status PIN pada sesi yang sudah login |
