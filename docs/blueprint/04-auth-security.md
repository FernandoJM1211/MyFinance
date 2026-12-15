# 04 — Autentikasi & Keamanan

## Keputusan
- **1 pengguna**, tanpa halaman registrasi publik.
- **Email + password** → membuat sesi berlaku **7 hari** (lalu wajib login ulang).
- **PIN 6 digit** → wajib setiap membuka aplikasi / setelah tidak aktif.
- **Lupa password** via tautan email.

## Alur

```
Buka aplikasi
  └─ Ada sesi valid (≤7 hari, session_version cocok)?
       ├─ Tidak → /login (email + password)
       │            └─ sukses → PIN sudah ada? ── tidak → /atur-pin
       │                                      └─ ya ────→ /pin
       └─ Ya → Masih "terbuka" (aktif < 15 menit terakhir)?
                ├─ Ya → lanjut ke halaman
                └─ Tidak → /pin
                            ├─ benar → terbuka, lanjut
                            └─ salah 5x berturut-turut → semua sesi dicabut → /login
```

### Setup akun pertama
- Endpoint `/api/setup` hanya aktif jika sheet `keamanan` **belum** berisi email, dan wajib menyertakan `NUXT_SETUP_TOKEN`.
- Setelah akun dibuat, endpoint menolak semua permintaan (sebaiknya hapus env `NUXT_SETUP_TOKEN` setelahnya).

### Sesi
- Gunakan cookie sesi terenkripsi (mis. `nuxt-auth-utils`): `httpOnly`, `secure`, `sameSite=lax`, `maxAge` 7 hari (**absolut**, tidak diperpanjang otomatis).
- Isi sesi: `sessionVersion`, `loginAt`, `unlockedUntil`.
- Setiap request ke API terproteksi: cek `sessionVersion` == nilai di sheet `keamanan`. Jika beda → sesi tidak berlaku.
- `unlockedUntil` digeser maju 15 menit setiap ada aktivitas (sliding). Kunci juga saat pengguna menekan "Kunci sekarang".
- Ganti password / reset password / 5x PIN salah → naikkan `session_version` (semua perangkat keluar).

### Login (email + password)
- Pesan error selalu generik: "Email atau password salah".
- Rate limit: setelah **5 kali gagal berturut-turut** → terkunci **15 menit** (`login_terkunci_sampai`); tiap penguncian berikutnya bisa digandakan. Reset counter saat berhasil.
- Password minimal 10 karakter.

### PIN
- 6 digit, disimpan sebagai hash (bukan plaintext). Tolak PIN lemah yang umum (`123456`, `000000`, `111111`, dst.).
- PIN hanya bisa dicoba **setelah** login password berhasil, sehingga penyerang harus punya sesi yang valid.
- Counter gagal disimpan **di server** (`pin_gagal` di sheet), bukan di cookie.

### Lupa password
1. `/lupa-password`: input email → respons **selalu sama** ("Jika email terdaftar, tautan sudah dikirim").
2. Jika email cocok: buat token acak 32 byte, simpan **hash**-nya + kedaluwarsa **30 menit**, kirim tautan `/reset-password?token=…`.
3. Token sekali pakai; setelah dipakai → hapus, naikkan `session_version`.
4. Batasi permintaan reset (mis. maks. 3 per jam).

## Daftar periksa keamanan (wajib di v1)
- [ ] Semua rute `/api/*` (kecuali login, lupa/reset password, setup) mewajibkan sesi valid **dan** status terbuka (PIN) — diterapkan lewat server middleware, bukan hanya di halaman.
- [ ] Middleware rute di client mengarahkan ke `/login` atau `/pin` (untuk UX; keamanan tetap di server).
- [ ] Rahasia hanya di `runtimeConfig` server; cek bundle client tidak memuat key.
- [ ] Validasi semua input di server dengan skema (`zod`); tolak field tak dikenal.
- [ ] Tulis ke Sheets dengan `RAW` + escape awalan formula.
- [ ] Header keamanan (mis. lewat `nuxt-security`): CSP ketat, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- [ ] Proteksi CSRF: cookie `sameSite=lax` + cek header `Origin` pada request yang mengubah data (POST/PUT/PATCH/DELETE).
- [ ] Bandingkan token/hash dengan fungsi constant-time.
- [ ] Jangan log password, PIN, token, atau isi kredensial.
- [ ] Pesan error ke client generik; detail hanya di log server.
- [ ] `robots: noindex` di semua halaman (aplikasi pribadi).
- [ ] `.env` masuk `.gitignore`; sediakan `.env.example` tanpa nilai.
- [ ] `npm audit` (atau setara) bersih dari kerentanan tinggi sebelum deploy.

## Catatan implementasi email
Gunakan layanan email transaksional (mis. Resend; versi gratisnya cukup untuk 1 pengguna). Ikuti aturan layanan tersebut soal domain pengirim. Kunci API disimpan di env.
