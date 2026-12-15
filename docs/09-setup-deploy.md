# 09 — Setup & Deploy

## A. Development lokal (tanpa Google)

```bash
npm install
cp .env.example .env
```

Isi `.env` minimal:

```
NUXT_DATA_DRIVER=lokal
NUXT_APP_SECRET=<hasil: openssl rand -base64 32>
NUXT_SETUP_TOKEN=<bebas, mis. token-setup-lokal>
```

`npm run dev` → buka `http://localhost:3000/setup` → buat akun → `/login` → buat PIN.
Data tersimpan di `.data/myfinance-lokal.json` (hapus file ini untuk mulai dari nol).
Tautan reset password dicetak di terminal.

## B. Google Sheets (produksi)

Pemilik sudah pernah mengaktifkan Sheets API. Pastikan:

1. **Google Cloud Console** → project yang sama → *APIs & Services* → **Google Sheets API** = Enabled.
2. *IAM & Admin* → *Service Accounts* → buat (atau pakai) service account → tab *Keys* → *Add key* → **JSON**.
   Simpan file JSON di tempat aman (**jangan** di folder proyek / jangan di-commit).
3. Buat **spreadsheet baru** (kosong saja; sheet & header dibuat otomatis oleh setup).
4. *Share* spreadsheet ke `client_email` dari file JSON sebagai **Editor**. Jangan aktifkan "Anyone with the link".
5. Catat:
   - `NUXT_GOOGLE_SA_EMAIL` = `client_email`
   - `NUXT_GOOGLE_SA_PRIVATE_KEY` = `private_key` (salin apa adanya, termasuk `-----BEGIN PRIVATE KEY-----` dan `\n`)
   - `NUXT_SPREADSHEET_ID` = bagian URL `https://docs.google.com/spreadsheets/d/<INI>/edit`

Uji lokal dengan Google: kosongkan `NUXT_DATA_DRIVER` (atau isi `sheets`) dan isi tiga variabel di atas di `.env`.

## C. Gmail (email lupa password) — K-25

Email dikirim dari akun Gmail lewat SMTP memakai **App Password** (pola sama dengan sistem CMSP).

1. Akun Google pengirim harus punya **Verifikasi 2 Langkah** aktif (myaccount.google.com → Keamanan).
2. Buka **myaccount.google.com/apppasswords** → beri nama (mis. `MyFinance`) → *Buat* → salin 16 huruf yang muncul.
3. Isi:
   - `NUXT_GMAIL_USER` = alamat Gmail pengirim
   - `NUXT_GMAIL_APP_PASSWORD` = 16 huruf tadi (spasi boleh ikut, akan dibuang otomatis)
4. Penerima boleh alamat mana pun (tidak harus sama dengan Gmail pengirim). Pengirim tampil sebagai "MyFinance".

Jika App Password dicabut atau password Google diganti, App Password lama berhenti berlaku → buat yang baru.
Tanpa kedua variabel ini, di development isi email ditampilkan di terminal; di produksi email tidak terkirim.

## D. Vercel

1. Push proyek ke repo Git (GitHub/GitLab) — pastikan `.env` dan `.data/` tidak ikut (sudah di `.gitignore`).
2. Vercel → *Add New Project* → import repo. Framework terdeteksi **Nuxt**; build command default (`nuxt build`).
3. *Settings → Environment Variables* (Production): isi semua variabel di docs/02, **kecuali** `NUXT_DATA_DRIVER`.
   `NUXT_APP_URL` = URL produksi, mis. `https://myfinance.vercel.app`.
4. Deploy → buka `https://<url>/setup` → isi token setup + data akun.
5. **Hapus `NUXT_SETUP_TOKEN`** dari Vercel → *Redeploy*.
6. Login → buat PIN → selesai. Di HP: menu browser → *Add to Home Screen*.

## E. Uji akhir (roadmap tahap 6)

- [ ] Buka `https://<url>/api/dashboard` di jendela incognito → harus 401.
- [ ] PIN salah 5x → kembali ke login.
- [ ] Lupa password → email masuk → tautan dipakai → berhasil; dipakai lagi → ditolak; tunggu > 30 menit → ditolak.
- [ ] Ketik `50000` → tampil `50.000` → di sheet tersimpan `50000`.
- [ ] Coba di Android & iPhone (satu tangan, 360px), Chrome & Safari/Firefox desktop.
- [ ] Cocokkan angka dashboard dengan hitung manual di sheet.

## F. Pemulihan

| Masalah | Langkah |
| --- | --- |
| Lupa password & tidak bisa akses email | Kosongkan isi sheet `keamanan` (sisakan header), set `NUXT_SETUP_TOKEN` (**minimal 24 karakter acak**, mis. hasil `openssl rand -base64 24`), redeploy, buka `/setup`, lalu hapus lagi tokennya. Transaksi aman |
| Lupa PIN | Kosongkan nilai `pin_hash` **dan naikkan angka `session_version`** (tambah 1) di sheet `keamanan` → login dengan password → `/atur-pin` (minta password lagi) untuk membuat PIN baru |
| PIN terkunci terlalu lama | Tunggu, atau kosongkan `pin_terkunci_sampai` di sheet `keamanan` (hanya bila yakin kamu sendiri yang salah) |
| Curiga sesi dicuri | Ganti password (semua perangkat lain keluar), atau naikkan angka `session_version` di sheet |
| Email reset tidak datang | Cek folder Spam; cek log server `[email] Gagal mengirim` — biasanya App Password salah/dicabut atau verifikasi 2 langkah mati |
| Error "Gagal mengakses Google Sheets" | Cek log Vercel: biasanya spreadsheet belum di-share ke service account, ID salah, atau private key terpotong |
