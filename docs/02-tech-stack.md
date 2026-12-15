# 02 — Tech Stack

Versi per 15 Des 2026 (lihat `package.json` untuk angka pastinya).

| Komponen | Pilihan | Catatan |
| --- | --- | --- |
| Framework | **Nuxt 4.7** (Vue 3.5, Nitro 2.14, Vite 8) | Mode SPA (`ssr: false`), server routes Nitro untuk API. Kode server memakai API `nuxt/server` (`defineHandler`, `createError({ status })`, `readBody`, …) |
| Styling | **Tailwind CSS 4** via `@tailwindcss/vite` | Token di `@theme` pada [app/assets/css/main.css](../app/assets/css/main.css) |
| Font | **Plus Jakarta Sans** via `@nuxt/fonts` | Diunduh & di-host sendiri saat build (tidak memanggil Google Fonts dari browser) |
| Sesi & hash | **nuxt-auth-utils 0.6** (`serverUtilsOnly`) | Cookie tersegel, `hashPassword`/`verifyPassword` (scrypt) untuk password **dan** PIN |
| Header keamanan | **nuxt-security 2.7** | CSP dengan nonce, HSTS, X-Frame-Options DENY, dll. Rate limit dasar per IP (produksi) |
| Validasi | **zod 4** | Skema di `shared/utils/skema.ts`, dipakai di form dan server |
| Database | **Google Sheets API v4** (REST) + **google-auth-library** (JWT service account) | Tanpa paket `googleapis` agar bundle kecil |
| Email | **Nodemailer** + Gmail (App Password) | Hanya untuk lupa password (K-25) |
| Grafik | SVG buatan sendiri | Lihat docs/08 K-06 |
| Ikon | SVG inline diadaptasi dari Lucide (ISC) | [app/components/AppIcon.vue](../app/components/AppIcon.vue) |
| Deploy | **Vercel** | Preset Nitro `vercel` terdeteksi otomatis |
| Tooling | TypeScript 5.9, vue-tsc, ESLint (`@nuxt/eslint`), Prettier | TS 7 belum didukung vue-tsc (K-20) |

`package.json` berisi `overrides.tar = ^8` untuk menutup celah `tar` (dipakai tool build Vercel, bukan runtime) — K-20.

## Environment variable

Semua dibaca lewat `runtimeConfig` **server** (bukan `public`). Template: [.env.example](../.env.example).

| Nama | Wajib | Isi |
| --- | --- | --- |
| `NUXT_GOOGLE_SA_EMAIL` | Produksi | Email service account |
| `NUXT_GOOGLE_SA_PRIVATE_KEY` | Produksi | Private key dari file JSON (`\n` literal didukung, boleh berkutip) |
| `NUXT_SPREADSHEET_ID` | Produksi | ID spreadsheet (bagian URL di antara `/d/` dan `/edit`) |
| `NUXT_APP_SECRET` | Ya | Secret penyegel cookie sesi, acak ≥ 32 karakter. **Menggantikan `NUXT_SESSION_PASSWORD` di blueprint** (K-03) |
| `NUXT_GMAIL_USER` | Produksi | Alamat Gmail pengirim email reset password |
| `NUXT_GMAIL_APP_PASSWORD` | Produksi | App Password Gmail 16 huruf (bukan password Gmail biasa) |
| `NUXT_APP_URL` | Disarankan | URL produksi tanpa `/` akhir — dipakai untuk tautan reset & cek Origin |
| `NUXT_SETUP_TOKEN` | Sekali | Token untuk `/setup`. **Hapus setelah akun dibuat** |
| `NUXT_DATA_DRIVER` | Opsional | `sheets` (default) atau `lokal` (file JSON, hanya development; ditolak di Vercel) |

Di development tanpa `NUXT_GMAIL_USER`/`NUXT_GMAIL_APP_PASSWORD`, isi email (termasuk tautan reset) dicetak ke terminal agar alur bisa diuji.
Di produksi hal ini tidak terjadi.
