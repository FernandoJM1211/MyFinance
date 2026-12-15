# CLAUDE.md — Panduan Pengembangan MyFinance

File ini dibaca otomatis oleh asisten AI (Claude Code) di setiap sesi.
Isinya ringkas; detail ada di folder [docs/](docs/).

## Tentang Proyek

**MyFinance** adalah aplikasi web pencatat pemasukan & pengeluaran **pribadi (1 pengguna)**, dengan dashboard
analisis. Alur singkat: login email + password (sesi 7 hari) → PIN 6 digit setiap membuka aplikasi →
catat transaksi (pengeluaran: primer/sekunder/tersier) → saldo dihitung otomatis → dashboard & riwayat.

Stack: **Nuxt 4.7 + Tailwind CSS 4**, database **Google Sheets** (service account), email **Gmail (nodemailer)**, deploy **Vercel**.
Bahasa UI, pesan error, dan komentar kode: **Bahasa Indonesia**. Tema: **gelap saja**. Zona waktu: **WIB**.

## Dokumentasi

| File | Isi |
| --- | --- |
| [docs/01-gambaran-sistem.md](docs/01-gambaran-sistem.md) | Tujuan, ruang lingkup v1, alur autentikasi, istilah |
| [docs/02-tech-stack.md](docs/02-tech-stack.md) | Teknologi, versi, environment variable |
| [docs/03-struktur-proyek.md](docs/03-struktur-proyek.md) | Fungsi setiap folder dan file |
| [docs/04-database.md](docs/04-database.md) | Sheet Google Sheets, kolom, aturan data, rumus perhitungan |
| [docs/05-panduan-ui.md](docs/05-panduan-ui.md) | Warna, tipografi, komponen, tata letak |
| [docs/06-konvensi-kode.md](docs/06-konvensi-kode.md) | Pola kode backend/frontend + daftar periksa keamanan |
| [docs/07-status-pengembangan.md](docs/07-status-pengembangan.md) | Status per tahap roadmap, known issues, pertanyaan terbuka |
| [docs/08-keputusan-skenario.md](docs/08-keputusan-skenario.md) | Log keputusan yang disepakati / diambil (K-xx) |
| [docs/09-setup-deploy.md](docs/09-setup-deploy.md) | Setup Google, Gmail, Vercel, akun pertama, dev lokal |
| [docs/BACKLOG-saran.md](docs/BACKLOG-saran.md) | Ide tambahan — **BELUM DISETUJUI** |
| [docs/blueprint/](docs/blueprint/) | Blueprint asli hasil diskusi (acuan awal, jangan diubah) |

**Baca dokumen yang relevan sebelum mengerjakan fitur.** Setelah menambah fitur, sheet, atau file baru,
**perbarui dokumen terkait** (terutama 03, 04, dan 07). Setiap skenario yang didiskusikan lalu disepakati
dengan pemilik proyek **dicatat di 08** (entri baru, jangan hapus yang lama).

## Aturan Wajib

1. **Jangan mengerjakan apa pun dari [docs/BACKLOG-saran.md](docs/BACKLOG-saran.md)** kecuali pemilik memintanya secara eksplisit.
2. **Rahasia hanya di server.** Kredensial Google, `NUXT_APP_SECRET`, API key email hanya dibaca di `server/` lewat
   `runtimeConfig` (bukan `public`). Browser tidak pernah memanggil Google Sheets langsung.
3. **Semua akses data lewat [server/utils/sheets.ts](server/utils/sheets.ts)** (repository). Endpoint tidak memanggil driver.
   Penulisan memakai `valueInputOption: RAW`; baca per **nama header**; edit/hapus dicari per **`id`**.
4. **Uang = integer rupiah** (tanpa desimal/titik). Format `Rp 1.250.000` hanya di tampilan ([shared/utils/format.ts](shared/utils/format.ts)).
5. **Validasi ulang semua input di server** dengan skema zod di [shared/utils/skema.ts](shared/utils/skema.ts)
   (`z.strictObject` → field tak dikenal ditolak). Pakai `bacaBodyValid()`.
6. **Proteksi API ada di [server/middleware/02.auth.ts](server/middleware/02.auth.ts)** (sesi valid + PIN terbuka).
   Rute baru di `/api/*` otomatis terproteksi; tambahkan ke daftar `PUBLIK` hanya bila benar-benar publik.
   Middleware rute di browser hanya untuk redirect, bukan pengaman.
7. **Jangan pernah** mengirim `password_hash`, `pin_hash`, token, atau isi sheet `keamanan` ke browser; jangan log rahasia.
8. Tanggal transaksi: string `YYYY-MM-DD` WIB — pakai helper di [shared/utils/waktu.ts](shared/utils/waktu.ts), bukan `new Date()` lokal.
9. Ikuti [docs/05-panduan-ui.md](docs/05-panduan-ui.md): mobile-first, tema gelap, target sentuh ≥ 44px.
10. Jika spesifikasi ambigu atau bertentangan, **tanyakan dulu** pemilik. Sebelum memakai library, cek dokumentasi versi terbarunya.
11. Jangan commit `.env`, file JSON service account, atau `.data/`.

## Perintah

```bash
npm run dev        # development (http://localhost:3000)
npm run build      # build production
npm run typecheck  # pemeriksaan TypeScript
npm run lint       # ESLint
```

Dev tanpa Google: isi `NUXT_DATA_DRIVER=lokal` di `.env` (data di `.data/myfinance-lokal.json`). Lihat docs/09.

Sebelum menyatakan pekerjaan selesai: jalankan `npm run typecheck` dan `npm run lint`, pastikan tidak ada error baru.
