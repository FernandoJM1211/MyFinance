# 06 — Konvensi Kode

## Umum

- Bahasa Indonesia untuk nama variabel/fungsi domain, komentar, pesan error, dan UI
  (`tambahTransaksi`, `hitungSaldo`, `pesanError`). Istilah teknis umum boleh tetap Inggris.
- TypeScript strict. Jalankan `npm run typecheck` dan `npm run lint` sebelum selesai.
- Prettier: tanpa titik koma, kutip tunggal, lebar 110.

## Backend

**Endpoint baru** (`server/api/<nama>.<metode>.ts`):

```ts
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { bacaBodyValid } from '../utils/validasi'
import { listTransaksi } from '../utils/sheets'

const skema = z.strictObject({ /* … */ })          // strict: field tak dikenal ditolak

export default defineHandler(async (event) => {
  const body = await bacaBodyValid(event, skema)    // 400 + pesan Indonesia bila tidak valid
  // logika… akses data HANYA lewat server/utils/sheets.ts
  if (!ada) throw createError({ status: 404, message: 'Tidak ditemukan' })
  return { ok: true }
})
```

- Import helper HTTP dari `nuxt/server` (API Nuxt 4.6+), bukan dari `h3`.
- Proteksi otomatis oleh `server/middleware/02.auth.ts`. Konteks sesi: `konteksAuth(event)`.
- Endpoint yang cukup "sudah login" tanpa PIN → tambahkan ke `PUBLIK` lalu panggil `wajibLogin(event)` sendiri.
- Perubahan nilai keamanan → `ubahKeamanan(k => ({ perubahan, hasil }))` (atomik **per instance saja**).
- **Batas percobaan** (apa pun yang bisa ditebak) → `catatPercobaan()` DULU, lalu hitung dengan `daftarPercobaan()`,
  baru periksa tebakannya (K-26). Jangan memakai counter baca-ubah-tulis: antar-instance serverless bisa saling timpa.
- Bandingkan token/email/hash dengan `samaAman()` (constant-time).
- Error ke browser generik; detail hanya `console.error` di server, **tanpa** password/PIN/token/kredensial.
- Sheet baru → tambahkan ke `siapkanSheet()` dan dokumentasikan di docs/04.

## Frontend

- Panggil API terproteksi lewat `useApi()` (menangani 401 → `/login`, 423 → `/pin`). Halaman publik boleh `$fetch`.
- Tampilkan error dengan `pesanError(err)`; sukses dengan `useToast().sukses()`; konfirmasi dengan `useKonfirmasi()`.
- Uang di form selalu lewat `<CurrencyInput v-model="nominal">` (nilai `number | null`).
- Tanggal "hari ini" selalu `hariIniWIB()`.
- Validasi form pakai skema yang sama dari `shared/utils/skema.ts`.
- Jangan pakai `v-html` (dilarang ESLint).

## Daftar periksa keamanan v1

| Item (blueprint 04) | Status | Di mana |
| --- | --- | --- |
| Semua `/api/*` wajib sesi valid + PIN terbuka (kecuali auth publik & setup), lewat server middleware | ✅ | `server/middleware/02.auth.ts` |
| Middleware rute client mengarahkan ke `/login` / `/pin` | ✅ | `app/middleware/auth.global.ts` |
| Rahasia hanya di `runtimeConfig` server; bundle client bersih | ✅ | Dicek: grep `.output/public` tidak memuat kunci/token (15 Des 2026) |
| Validasi zod di server; field tak dikenal ditolak | ✅ | `z.strictObject` di semua endpoint |
| Tulis Sheets `RAW` + tolak awalan formula | ✅ | `sheets-driver.ts`, `skemaKeterangan`, `skemaNama` |
| Header keamanan: CSP (nonce), HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy | ✅ | `nuxt.config.ts` → `security.headers` |
| CSRF: cookie `sameSite=lax` + cek `Origin` untuk POST/PUT/PATCH/DELETE | ✅ | `server/middleware/01.origin.ts` |
| Perbandingan token/hash constant-time | ✅ | `samaAman()`, `verifyPassword` |
| Tidak log password/PIN/token/kredensial | ✅ | Kecuali isi email reset di **development tanpa API key** (K-04) |
| Error ke client generik | ✅ | Stack trace tidak muncul di build produksi (diuji) |
| `robots: noindex` | ✅ | meta `robots` + `public/robots.txt` |
| `.env` di `.gitignore`, `.env.example` tanpa nilai | ✅ | |
| `npm audit` bebas kerentanan tinggi | ✅ | 0 high; 9 moderate di tool build Nuxt (minimatch/archiver), tidak ada di runtime (K-20) |
| Cookie `HttpOnly; Secure; SameSite=Lax`, maks. 7 hari | ✅ | Diuji di build produksi |
| Rate limit login (5x → 15 menit, berlipat) & PIN (5x → keluar + kunci berlipat) | ✅ | Log *append-only* di sheet `percobaan`, aman untuk permintaan paralel (K-26, diuji) |
| Rate limit reset password (3/jam) & token setup (10/jam, min. 24 karakter di produksi) | ✅ | K-10, K-26 |
| Logout mencabut sesi di server; membuat PIN wajib password | ✅ | K-26 (diuji) |
| Audit keamanan (skill Cloudflare security-audit) | ✅ | 15 Des 2026 — laporan di `docs/audit/2026-12-15/`, semua temuan ditindaklanjuti (K-26) |
