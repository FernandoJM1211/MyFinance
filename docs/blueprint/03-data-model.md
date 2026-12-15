# 03 — Data Model (Google Sheets)

Satu spreadsheet dengan 3 sheet (tab). Baris 1 = header, persis seperti di bawah.

> **Akses spreadsheet**: hanya dibagikan ke pemilik dan email *service account* (Editor). Jangan aktifkan "anyone with the link".

## Sheet `transaksi`
| Kolom | Tipe | Contoh | Aturan |
|---|---|---|---|
| `id` | string | `01JF…` / UUID | Dibuat server (UUID v4 / ULID) |
| `tanggal` | string `YYYY-MM-DD` | `2026-12-14` | Tanggal transaksi (WIB) |
| `tipe` | enum | `pengeluaran` | `pemasukan` \| `pengeluaran` (nilai `penyesuaian` disiapkan untuk backlog, belum dipakai) |
| `jenis` | enum / kosong | `tersier` | `primer` \| `sekunder` \| `tersier`; **kosong** untuk pemasukan |
| `nominal` | integer | `25000` | > 0, rupiah tanpa titik |
| `keterangan` | string | `beli jajanan` | Opsional, maks. 100 karakter |
| `dibuat_pada` | ISO datetime | `2026-12-14T13:30:00+07:00` | Diisi server |
| `diubah_pada` | ISO datetime / kosong | | Diisi server saat edit |
| `dihapus` | `TRUE`/`FALSE` | `FALSE` | Soft delete |

## Sheet `pengaturan` (key–value)
| key | contoh value |
|---|---|
| `nama` | `Budi` |
| `saldo_awal` | `15000000` |
| `tanggal_saldo_awal` | `2026-12-14` |

## Sheet `keamanan` (key–value, **hanya dibaca server**)
| key | Isi |
|---|---|
| `email` | email pemilik (huruf kecil) |
| `password_hash` | hash password (scrypt/argon2, **bukan** plaintext) |
| `pin_hash` | hash PIN |
| `session_version` | integer; dinaikkan untuk mengeluarkan semua sesi |
| `login_gagal` | jumlah gagal login berturut-turut |
| `login_terkunci_sampai` | ISO datetime / kosong |
| `pin_gagal` | jumlah gagal PIN berturut-turut |
| `reset_token_hash` | hash token reset password / kosong |
| `reset_token_kedaluwarsa` | ISO datetime / kosong |

## Aturan akses data
1. **Semua akses lewat server** (`server/utils/sheets.ts`) — satu modul repository dengan fungsi seperti `listTransaksi`, `tambahTransaksi`, `ubahTransaksi`, `hapusTransaksi`, `getPengaturan`, `setPengaturan`, `getKeamanan`, `setKeamanan`.
2. Tulis data dengan `valueInputOption: "RAW"` agar teks seperti `=IMPORTXML(...)` **tidak dieksekusi sebagai formula** (cegah formula injection). Tambahan: tolak/escape keterangan yang diawali `=`, `+`, `-`, `@`.
3. Baca berdasarkan **nama header**, bukan indeks kolom, agar tahan perubahan urutan kolom.
4. Edit/hapus mencari baris berdasarkan `id`, bukan nomor baris dari client.
5. Data bersifat kecil (1 pengguna), jadi agregasi dashboard boleh membaca seluruh sheet `transaksi` lalu menghitung di server. Pertimbangkan cache singkat di memori server (mis. 30–60 detik) yang dibersihkan setiap ada penulisan.
6. Saat pertama kali dijalankan, sediakan script/endpoint setup yang membuat header ketiga sheet jika belum ada.

## Environment variables (Vercel)
| Nama | Isi |
|---|---|
| `NUXT_GOOGLE_SA_EMAIL` | email service account |
| `NUXT_GOOGLE_SA_PRIVATE_KEY` | private key (perhatikan `\n` saat di-parse) |
| `NUXT_SPREADSHEET_ID` | ID spreadsheet |
| `NUXT_SESSION_PASSWORD` | secret sesi, ≥ 32 karakter acak |
| `NUXT_EMAIL_API_KEY` | API key layanan email |
| `NUXT_EMAIL_FROM` | alamat pengirim |
| `NUXT_APP_URL` | URL produksi (untuk tautan reset) |
| `NUXT_SETUP_TOKEN` | token sekali pakai untuk setup akun pertama |

## Setup Google (catatan untuk pemilik)
Pemilik sudah pernah mengaktifkan Sheets API. Yang perlu dipastikan:
1. Ada **service account** di Google Cloud project, dan sudah dibuat **key JSON**-nya.
2. Spreadsheet baru dibagikan ke email service account sebagai **Editor**.
3. Isi env var di atas di `.env` lokal (jangan di-commit) dan di Vercel.
