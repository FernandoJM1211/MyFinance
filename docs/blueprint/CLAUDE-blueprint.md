# Aplikasi Keuangan Pribadi — Instruksi Proyek

Aplikasi web pencatat pemasukan & pengeluaran pribadi (1 pengguna), dengan dashboard analisis.
Stack: **Nuxt (versi stabil terbaru) + Tailwind CSS + Google Sheets (sebagai database) + Vercel**.

## Baca dulu sebelum mengerjakan apa pun
Spesifikasi lengkap ada di folder `docs/`:

| File | Isi |
|---|---|
| `docs/01-overview.md` | Tujuan, ruang lingkup v1, istilah |
| `docs/02-fitur.md` | Spesifikasi tiap halaman + kriteria selesai |
| `docs/03-data-model.md` | Struktur Google Sheets & aturan data |
| `docs/04-auth-security.md` | Alur login/PIN, sesi, aturan keamanan |
| `docs/05-design-system.md` | Warna, tipografi, komponen, tata letak |
| `docs/06-roadmap.md` | Urutan pengerjaan per tahap |
| `docs/BACKLOG-saran.md` | Ide tambahan — **BELUM DISETUJUI** |
| `docs/design/` | Gambar referensi tampilan |

## Aturan wajib
1. **Jangan mengerjakan apa pun dari `docs/BACKLOG-saran.md`** kecuali pemilik proyek memintanya secara eksplisit.
2. Kerjakan sesuai urutan `docs/06-roadmap.md`, satu tahap per satu, dan minta review di akhir tiap tahap.
3. **Rahasia hanya di server.** Kredensial Google, secret sesi, dan API key email hanya boleh dibaca di `server/` lewat `runtimeConfig` (bukan `public`). Browser tidak boleh pernah memanggil Google Sheets langsung.
4. **Uang disimpan sebagai bilangan bulat rupiah** (tanpa desimal, tanpa titik). Format `Rp 1.250.000` hanya di tampilan.
5. Semua input divalidasi ulang di server (pakai skema, mis. `zod`), meskipun sudah divalidasi di form.
6. Zona waktu aplikasi: **Asia/Jakarta (WIB)**.
7. Bahasa antarmuka: **Bahasa Indonesia**.
8. Tema: **gelap saja** (lihat `docs/05-design-system.md`). Wajib responsif — **mobile-first**, tapi desktop harus sama baiknya.
9. Jika spesifikasi ambigu atau saling bertentangan, **tanyakan dulu**, jangan menebak.
10. Sebelum memakai library, cek dokumentasi versi terbarunya (API Nuxt/Tailwind sering berubah antarversi).
