# 07 — Status Pengembangan

Terakhir diperbarui: 15 Desember 2026. **Perbarui setiap fitur selesai/dimulai.**

Legenda: ✅ selesai · 🧪 selesai, perlu uji pemilik · 🚧 sedang dikerjakan · ❌ belum ada

## Per tahap roadmap ([blueprint/06-roadmap.md](blueprint/06-roadmap.md))

| Tahap | Status | Catatan |
| --- | --- | --- |
| 0 — Fondasi (Nuxt + Tailwind + TS, ESLint/Prettier, token, layout sidebar/bottom nav, `.env.example`, runtimeConfig) | ✅ | Dicek tampil benar di 390px, 768px, 1440px (headless Chrome) |
| 1 — Lapisan data (`sheets.ts`, setup header, skema zod) | 🧪 | Diuji penuh dengan **driver lokal**. Driver Google Sheets belum diuji dengan spreadsheet asli (butuh kredensial pemilik) |
| 2 — Autentikasi & keamanan | 🧪 | Semua skenario diuji lewat API (lihat bawah). Email reset via Gmail asli sudah diuji pemilik (15 Des 2026): email masuk, login dengan password baru berhasil |
| 3 — Halaman Input | 🧪 | Perlu dicoba di HP sungguhan (kriteria "satu tangan di 360px") |
| 4 — Saldo, Riwayat, Pengaturan | 🧪 | |
| 5 — Dashboard | 🧪 | Angka cocok dengan perhitungan manual pada data uji |
| 6 — Deploy & uji akhir | 🧪 | Live di https://my-finance-theta-virid.vercel.app (Vercel, repo GitHub FernandoJM1211/MyFinance, 15 Des 2026). Cek otomatis lolos: HSTS/CSP, API 401 tanpa login, 403 tanpa Origin, /setup tertutup. Menunggu uji pemilik di HP (login, PIN, catat, reset password) |

## Audit keamanan (15 Des 2026)

Skill `cloudflare/security-audit-skill`, mode unit review "inti" (9 unit, pengecekan kedua, pass lintas unit,
cek dependency OSV). Hasil: 0 kritis, 0 tinggi, 6 sedang, 8 rendah; 7 advisory library tidak berlaku (Nuxt 4.7.1
sudah memuat perbaikannya). Semua temuan diperbaiki (K-26) dan diuji (25 skenario lolos). Laporan:
[audit/2026-12-15/FINAL-REPORT.md](audit/2026-12-15/FINAL-REPORT.md). Belum dijalankan: lifecycle pass,
entry-point pass, variant search, round 2 (dilewati karena pilihan "inti"); 3 temuan lintas unit tanpa
pengecekan kedua.

## Hasil uji otomatis (15 Des 2026, driver lokal, build dev & produksi)

| Skenario | Hasil |
| --- | --- |
| API tanpa cookie → 401 | ✅ |
| POST tanpa header Origin → 403 | ✅ |
| Setup dengan token salah → 403; setup kedua kali → 403 | ✅ |
| Login salah → pesan generik; 5x salah → 429 terkunci 15 menit | ✅ |
| Login berhasil → `/atur-pin` (pertama) / `/pin`; API sebelum PIN → 423 | ✅ |
| PIN lemah (`123456`) ditolak | ✅ |
| Simpan transaksi; double submit (requestId sama) → tetap 1 baris | ✅ |
| Pemasukan dengan jenis / keterangan `=IMPORTXML(…)` / tanggal masa depan / field asing → 400 | ✅ |
| Saldo = 15.000.000 + 7.000.000 − 300.000 + 8.000.000 − 1.250.000 − 50.000 = 28.400.000 (transaksi sebelum tanggal saldo awal tidak dihitung) | ✅ |
| Edit, soft delete, hapus dua kali → 404, id aneh → 404 | ✅ |
| Kunci sekarang → 423; PIN salah → sisa percobaan; 5x salah → keluar semua sesi | ✅ |
| Ganti password → perangkat ini tetap masuk, perangkat lain 401 | ✅ |
| Lupa password: email salah & benar → respons sama; token salah/kedua kali → ditolak; reset → semua sesi keluar | ✅ |
| Ketik `1250000` → tampil `1.250.000` | ✅ |
| Build produksi: HSTS, CSP nonce tanpa pelanggaran di konsol, stack trace tersembunyi, cookie `HttpOnly; Secure; SameSite=Lax; Max-Age=604800` | ✅ |
| Bundle client tidak memuat rahasia | ✅ |

## Known issues / keterbatasan

| Hal | Catatan |
| --- | --- |
| Penguncian login bersifat global (bukan per perangkat/IP) | Orang lain yang tahu URL bisa sengaja salah login 5x agar pemilik terkunci 15 menit (K-19) |
| Cache memori per instance serverless | Di Vercel dengan beberapa instance, data bisa terlambat ≤ 20 detik di instance lain (K-22) |
| Input tanggal memakai date picker bawaan browser | Format tampilannya mengikuti bahasa perangkat |
| Rate limit dasar nuxt-security disimpan di memori per instance | Pelengkap saja; pembatasan utama ada di sheet |
| 9 kerentanan *moderate* dari `npm audit` | Pada tool build Nuxt (minimatch/archiver); perbaikan npm justru menurunkan versi Nuxt. Pantau rilis Nuxt berikutnya |

## Pertanyaan terbuka untuk pemilik

Sudah dijawab 15 Des 2026: pembanding "Bulan ini" = bulan lalu penuh (K-07); nama aplikasi = MyFinance (K-24); email reset dikirim lewat Gmail + App Password, bukan Resend (K-25). Dev lokal sudah tersambung ke spreadsheet asli "My_Finance_DB" (driver `sheets`, 15 Des 2026).

1. **Review per tahap**: blueprint meminta review di akhir tiap tahap; tahap 0–5 dikerjakan sekaligus (K-02).
   Silakan review sekarang, dan beri tahu bila ada yang ingin diubah.
