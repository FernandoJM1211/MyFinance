# 08 — Keputusan & Skenario

Catatan keputusan (disepakati dengan pemilik, atau diambil saat implementasi dan **menunggu konfirmasi**)
beserta alasan dan penerapannya, agar alasan di balik aturan tidak hilang.

**Cara memakai dokumen ini**

- Tambahkan entri baru setiap kali ada skenario/kasus yang didiskusikan lalu disepakati.
- Bila keputusan berubah, **jangan hapus** entri lama: tandai "Diganti oleh K-xx" dan tulis entri baru.
- Format: konteks → keputusan → penerapan → status/tanggal.
- Status: **Disepakati** (dari blueprint/pemilik) · **Diambil saat implementasi** (perlu konfirmasi pemilik).

## Daftar Isi

| No | Topik | Status |
| --- | --- | --- |
| K-01 | [Blueprint asli disimpan sebagai acuan](#k-01) | Diambil, 15 Des 2026 |
| K-02 | [Tahap 0–5 dikerjakan sekaligus](#k-02) | Atas permintaan pemilik, 15 Des 2026 |
| K-03 | [`NUXT_APP_SECRET` menggantikan `NUXT_SESSION_PASSWORD`](#k-03) | Diambil (wajib karena versi library) |
| K-04 | [Driver data lokal untuk development](#k-04) | Diambil |
| K-05 | [Aplikasi dirender di browser (SPA)](#k-05) | Diambil |
| K-06 | [Grafik SVG buatan sendiri, bukan ApexCharts](#k-06) | Diambil |
| K-07 | [Definisi periode & pembanding dashboard](#k-07) | Disepakati pemilik (15 Des 2026) |
| K-08 | [PIN tepat 6 digit](#k-08) | Diambil |
| K-09 | [Kunci tambahan di sheet `keamanan`](#k-09) | Diambil |
| K-10 | [Batas reset password hanya menghitung email yang cocok](#k-10) | Diambil |
| K-11 | [Input "aneh" ditolak, bukan dibersihkan diam-diam](#k-11) | Diambil |
| K-12 | [Saldo awal boleh negatif](#k-12) | Diambil |
| K-13 | [Transaksi sebelum tanggal saldo awal](#k-13) | Diambil |
| K-14 | [Halaman `/setup` untuk akun pertama](#k-14) | Diambil |
| K-15 | [Pencegahan double submit di server (requestId)](#k-15) | Diambil |
| K-16 | [Tata letak dashboard desktop disesuaikan](#k-16) | Diambil |
| K-17 | [Riwayat di HP: tap baris untuk edit](#k-17) | Diambil |
| K-18 | [Ikon inline tanpa library](#k-18) | Diambil |
| K-19 | [Penguncian login global](#k-19) | Disepakati (blueprint), risiko dicatat |
| K-20 | [Versi tooling: TypeScript 5.9 & override `tar`](#k-20) | Diambil |
| K-21 | [Ganti password: password lama salah tidak memicu penguncian](#k-21) | Diambil |
| K-22 | [Cache memori singkat](#k-22) | Disepakati (blueprint) |
| K-23 | [Definisi "aktivitas" untuk kunci otomatis 15 menit](#k-23) | Diambil |
| K-24 | [Nama aplikasi: MyFinance](#k-24) | Disepakati pemilik |
| K-25 | [Email lewat Gmail, bukan Resend](#k-25) | Disepakati pemilik |
| K-26 | [Perbaikan hasil audit keamanan (skill Cloudflare)](#k-26) | Disepakati pemilik |

---

### K-01

**Blueprint asli disimpan sebagai acuan.** Konteks: blueprint dari diskusi Claude Desktop dikirim sebagai zip.
Keputusan: isi zip disalin utuh ke `docs/blueprint/` (termasuk `CLAUDE-blueprint.md` dan gambar referensi),
`BACKLOG-saran.md` dipindah ke `docs/`. Dokumen bernomor 01–09 adalah versi hidup yang mengikuti kode.
Zip dihapus setelah disalin. — 15 Des 2026

### K-02

**Tahap 0–5 dikerjakan sekaligus.** Konteks: blueprint meminta satu tahap per satu dengan review di akhir tiap
tahap; pemilik meminta "buatkan sistem sesuai blueprint". Keputusan: tahap 0–5 dibangun dan diuji otomatis
dalam satu sesi; review pemilik dilakukan setelahnya. Tahap 6 (deploy) butuh kredensial pemilik. — 15 Des 2026

### K-03

**`NUXT_APP_SECRET` menggantikan `NUXT_SESSION_PASSWORD`.** Konteks: blueprint menyebut `NUXT_SESSION_PASSWORD`;
nuxt-auth-utils 0.6 (terbaru) tidak lagi memakainya dan menyegel sesi dengan secret turunan `appSecret` Nuxt.
Keputusan: pakai `NUXT_APP_SECRET` (≥ 32 karakter acak). Penerapan: `.env.example`, docs/02, docs/09.

### K-04

**Driver data lokal untuk development.** Konteks: kode perlu diuji tanpa kredensial Google. Keputusan:
`NUXT_DATA_DRIVER=lokal` menyimpan grid ke `.data/myfinance-lokal.json` dengan logika tabel yang sama persis
(baca per header, cari per id). Ditolak bila berjalan di Vercel. Tanpa API key email di development, isi email
reset dicetak ke terminal. Penerapan: `server/utils/data/`.

### K-05

**SPA (`ssr: false`).** Konteks: aplikasi pribadi, `noindex`, semua data di balik login+PIN. Keputusan: render di
browser saja — redirect auth lebih sederhana, grafik bisa mengukur lebar layar, tidak ada risiko data terender
di HTML server. Halaman memuat spinner singkat saat pertama dibuka.

### K-06

**Grafik SVG buatan sendiri.** Konteks: blueprint menyarankan ApexCharts "mis.". Keputusan: komponen SVG kecil
(`TrendChart`, `MonthlyBars`, `BreakdownBars`, `SaldoChart`) — gaya lebih mirip referensi (arsir diagonal,
tooltip kartu gelap), tanpa dependency besar, tanpa gaya inline dinamis yang bertabrakan dengan CSP.
Kurva memakai interpolasi *monotone* agar tidak melengkung di bawah nol.

### K-07

**Definisi periode & pembanding dashboard.** Konteks: blueprint menyebut "% perubahan vs
periode sebelumnya" tanpa definisi. Keputusan sementara: lihat tabel di docs/04 §Periode. "Bulan ini" (tgl 1 s.d.
hari ini) dibandingkan dengan **bulan lalu penuh**; 3/12 bulan dibandingkan dengan 3/12 bulan sebelumnya.
Konsekuensi: di awal/pertengahan bulan, pemasukan & pengeluaran tampak turun. Alternatif: bandingkan rentang
tanggal yang sama. Penerapan: `uraikanPeriode()` di `server/utils/analitik.ts`.
**Dikonfirmasi pemilik (15 Des 2026): tetap dibandingkan dengan bulan lalu penuh.**

### K-08

**PIN tepat 6 digit.** Konteks: blueprint 02 menulis "4–6 kotak digit", blueprint 04 menulis "PIN 6 digit".
Keputusan: 6 digit (lebih aman, sesuai bagian keamanan). PIN lemah ditolak: digit sama semua, berurutan
naik/turun (termasuk 890123), pola berulang (121212, 123123), dan beberapa pola umum lain (`pinLemah()`).

### K-09

**Kunci tambahan di sheet `keamanan`.** Konteks: penguncian login berlipat ganda dan batas 3 email reset/jam
butuh penyimpanan. Keputusan: tambah key `login_penguncian`, `reset_permintaan_jumlah`, `reset_permintaan_mulai`.
Sheet tetap key–value sehingga tidak ada perubahan struktur.

### K-10

**Batas reset password hanya menghitung email yang cocok.** Konteks: bila semua permintaan dihitung, orang lain
bisa menghabiskan kuota 3/jam dan menghalangi pemilik. Keputusan: hanya permintaan dengan email terdaftar yang
dihitung dan dikirimi email; respons ke browser selalu sama.

### K-11

**Input "aneh" ditolak, bukan dibersihkan diam-diam.** Keterangan/nama yang diawali `= + - @` ditolak dengan pesan
jelas (blueprint: "tolak/escape"); pemasukan yang membawa `jenis` ditolak (form memang tidak pernah mengirimnya);
field tak dikenal ditolak.

### K-12

**Saldo awal boleh negatif** (mis. mulai dengan utang). Input saldo awal punya tombol ± di Pengaturan & Setup.

### K-13

**Transaksi sebelum tanggal saldo awal** tetap tersimpan, tampil di riwayat, dan ikut statistik periode, tetapi
tidak memengaruhi saldo (sesuai rumus blueprint). Grafik saldo kosong untuk tanggal sebelum tanggal saldo awal.

### K-14

**Halaman `/setup`.** Konteks: blueprint menyediakan endpoint `/api/setup` tanpa halaman. Keputusan: halaman
sederhana untuk mengisi token setup, nama, email, password, saldo awal, tanggal saldo awal. Endpoint menolak
permanen setelah akun ada; hapus `NUXT_SETUP_TOKEN` setelahnya.

### K-15

**Pencegahan double submit di server.** Selain tombol nonaktif saat mengirim, form mengirim `requestId` (UUID)
per transaksi; server mengingatnya 10 menit sehingga request ganda mengembalikan transaksi yang sama.

### K-16

**Tata letak dashboard desktop disesuaikan.** Konteks: kartu Catat cepat jauh lebih tinggi dari 4 kartu statistik,
sehingga tata letak blueprint (saldo di baris 3 kiri) menyisakan ruang kosong besar. Keputusan: Catat cepat
memakan 2 baris di kiri; kanan berisi kartu statistik lalu grafik tren; baris berikutnya Saldo · Komposisi ·
Per bulan. Urutan mobile tetap sesuai blueprint.

### K-17

**Riwayat di HP: tap baris untuk edit.** Tombol edit/hapus per baris memotong keterangan di layar 360–390px.
Keputusan: di HP, tap baris membuka form edit (bottom sheet) yang juga berisi tombol Hapus (tetap dengan
konfirmasi). Di layar ≥ 640px tombol edit/hapus tampil di setiap baris.

### K-18

**Ikon inline.** Ikon Lucide (ISC) disalin sebagai data path SVG di `AppIcon.vue` — tanpa library ikon dan tanpa
permintaan jaringan (aman untuk CSP `connect-src 'self'`).

### K-19

**Penguncian login global.** Sesuai blueprint, counter gagal login disimpan di sheet (satu untuk seluruh akun),
bukan per perangkat. Risiko: pihak lain bisa sengaja memicu penguncian 15 menit. Diterima untuk v1; opsi rate
limit terpusat ada di backlog E.

### K-20

**Versi tooling.** `npm` memasang TypeScript 7 (native) yang belum didukung vue-tsc → dipatok ke 5.9.
`tar` < 8 punya celah *high* (dipakai `@vercel/nft` saat build) → `overrides.tar = ^8.1.8`; build tetap lolos.

### K-21

**Ganti password: password lama salah tidak memicu penguncian.** Endpoint ini hanya bisa diakses setelah login
+ PIN, jadi tidak ditambah counter. (Ganti PIN tetap menghitung PIN lama yang salah sebagai percobaan gagal.)

### K-22

**Cache memori singkat** (blueprint 03 aturan 5): `transaksi` & `pengaturan` 20 detik, `keamanan` 5 detik agar
pencabutan sesi cepat berlaku; dibersihkan setiap penulisan di instance yang sama.

### K-23

**Definisi "aktivitas" untuk kunci otomatis.** Aktivitas = setiap request API (server menggeser batas dan mengirim
header `x-terbuka-sampai`) + interaksi pengguna (sentuh/ketik/scroll) yang di-"sentuh" ke server paling sering
1x/menit. Jika batas lewat, browser pindah ke `/pin` dan server menolak API dengan 423.

### K-24

**Nama aplikasi: MyFinance.** Konteks: "Dompetku" hanya placeholder dari blueprint. Pemilik meminta nama lain
("my finance atau semacamnya"). Keputusan: nama tampilan **MyFinance**, nama paket/slug `myfinance`
(file data lokal `.data/myfinance-lokal.json`). Blueprint di `docs/blueprint/` tetap memakai nama lama. — 15 Des 2026

### K-25

**Email lewat Gmail (nodemailer + App Password), bukan Resend.** Konteks: blueprint memilih Resend; tanpa domain
sendiri Resend hanya bisa mengirim ke email pemilik akun Resend, dan pemilik harus membuat akun layanan baru.
Pemilik meminta cara yang sama dengan sistem CMSP (Gmail SMTP + App Password). Keputusan: `server/utils/email.ts`
memakai `nodemailer` (`service: 'gmail'`), env `NUXT_GMAIL_USER` + `NUXT_GMAIL_APP_PASSWORD`
(menggantikan `NUXT_EMAIL_API_KEY`/`NUXT_EMAIL_FROM`). Penerima boleh alamat mana pun. Batas kirim Gmail
(±500/hari) jauh di atas kebutuhan (maks 3 email reset/jam). — 15 Des 2026

### K-26

**Perbaikan hasil audit keamanan.** Konteks: pemilik meminta audit dengan skill
`cloudflare/security-audit-skill` (unit review 9 unit + pengecekan kedua + pass lintas unit + cek dependency).
Hasil: 0 kritis/tinggi, 6 sedang, 8 rendah — laporan lengkap di `docs/audit/2026-12-15/FINAL-REPORT.md`, model
ancaman di `THREAT-MODEL.md`. Pemilik meminta **semua** diperbaiki. Keputusan & penerapan:

1. **Log percobaan append-only** (sheet `percobaan`): setiap percobaan login/PIN/reset/setup dicatat sebagai baris
   baru *sebelum* tebakan diperiksa, lalu jumlah baris dalam jendela menentukan batas. Menggantikan counter
   `login_gagal`/`pin_gagal`/`reset_permintaan_*` yang bisa dilewati dengan permintaan paralel dan saling timpa
   antar-instance Vercel. Dipilih karena tidak butuh layanan tambahan (alternatif: Upstash Redis).
2. **PIN**: batas dihitung global *dan* per sesi (`sid`), sehingga PIN benar dari perangkat lain tidak mereset jatah
   sesi penyerang. Melewati batas → semua sesi keluar + **penguncian PIN berlipat** (15 mnt … 24 jam) yang tetap
   berlaku walau login ulang (sebelumnya tiap login memberi 5 tebakan baru).
3. **Membuat PIN pertama wajib password** — sesi lama tidak bisa mengambil alih saat PIN dikosongkan (pemulihan
   "lupa PIN" di docs/09 kini juga menaikkan `session_version`). Setup mengisi `session_version` dengan epoch ms
   agar cookie lama tidak hidup lagi setelah pemulihan.
4. **Logout mencabut sesi di server** (daftar `sesi_dicabut` per `sid`); perangkat lain tetap masuk (pemilik
   memilih tidak mengeluarkan semua perangkat). Sesi format lama (tanpa `sid`) tidak berlaku → **setelah deploy
   semua perangkat perlu login ulang sekali**.
5. **Tautan reset** di produksi hanya dibuat dari `NUXT_APP_URL` (tidak dari header Host); tanpa itu email tidak
   dikirim dan server mencatat error. **Lupa password** selalu menjawab ≥ 4 detik agar email terdaftar tidak bisa
   ditebak dari waktu respons. **Reset password** memeriksa token sebelum hashing.
6. **Token setup** minimal 24 karakter di produksi + maks. 10 percobaan/jam.
7. **Kunci otomatis** tidak digeser oleh request dari situs lain (`Sec-Fetch-Site` ≠ `same-origin`).
8. **Browser**: tombol Kunci/Logout hanya mengubah layar setelah server mengonfirmasi (`useSesi`).

Tidak diubah: K-21 (ganti password tanpa counter) — pengecek kedua menilai temuan itu *refuted* karena keputusan ini.
Sisa yang diterima: salinan cookie yang **masih terbuka** tetap berlaku sampai kunci otomatis 15 menit bila hanya
"Kunci sekarang" yang ditekan (bukan logout). Diuji: 25 skenario lolos pada build produksi dengan driver lokal. — 15 Des 2026
