# 04 — Database (Google Sheets)

Satu spreadsheet, 3 sheet (tab). Baris 1 = header. Sheet & header dibuat otomatis oleh `/api/setup`
(`siapkanSheet()`); kolom yang hilang ditambahkan di ujung kanan, urutan kolom boleh diubah manual.

> **Akses spreadsheet:** hanya dibagikan ke pemilik dan email service account (Editor).
> Jangan aktifkan "Anyone with the link". Sheet `keamanan` berisi hash — jangan diedit sembarangan.

## Sheet `transaksi`

| Kolom | Tipe | Contoh | Aturan |
| --- | --- | --- | --- |
| `id` | string | `533d310f-…` | UUID v4 dibuat server |
| `tanggal` | teks `YYYY-MM-DD` | `2026-12-14` | Tanggal transaksi (WIB). Bila diketik manual sebagai tanggal Sheets (serial) atau `dd/mm/yyyy`, tetap terbaca |
| `tipe` | enum | `pengeluaran` | `pemasukan` \| `pengeluaran`. Nilai `penyesuaian` disiapkan untuk backlog — baris bertipe lain **diabaikan** di v1 |
| `jenis` | enum / kosong | `tersier` | `primer` \| `sekunder` \| `tersier`; **kosong** untuk pemasukan |
| `nominal` | integer | `25000` | > 0, ≤ 1.000.000.000.000, rupiah tanpa titik |
| `keterangan` | teks | `beli jajanan` | Opsional, maks. 100 karakter, tidak boleh diawali `= + - @` |
| `dibuat_pada` | ISO | `2026-12-14T13:30:00+07:00` | Diisi server |
| `diubah_pada` | ISO / kosong | | Diisi server saat edit/hapus |
| `dihapus` | `TRUE`/`FALSE` | `FALSE` | Soft delete. Baris dengan `TRUE` tidak dibaca aplikasi |

## Sheet `pengaturan` (key–value: kolom `key`, `value`)

| key | Contoh | Catatan |
| --- | --- | --- |
| `nama` | `Budi` | Sapaan dashboard, maks. 40 karakter |
| `saldo_awal` | `15000000` | Integer; boleh negatif (K-12) |
| `tanggal_saldo_awal` | `2026-12-14` | Tidak boleh masa depan |

## Sheet `keamanan` (key–value, **hanya dibaca server**)

| key | Isi |
| --- | --- |
| `email` | Email pemilik (huruf kecil) |
| `password_hash` | Hash scrypt (format PHC dari nuxt-auth-utils) |
| `pin_hash` | Hash scrypt PIN 6 digit |
| `session_version` | Integer; dinaikkan untuk mengeluarkan semua sesi. Setup mengisinya dengan waktu (epoch ms) agar unik (K-26) |
| `login_hitung_sejak` | epoch ms — percobaan login di sheet `percobaan` sebelum waktu ini tidak dihitung (diperbarui saat login berhasil / saat terkunci) |
| `login_terkunci_sampai` | ISO UTC / kosong |
| `login_penguncian` | Berapa kali login sudah terkunci berturut-turut (durasi berlipat, K-09) |
| `pin_hitung_sejak` | epoch ms — sama seperti di atas untuk PIN (global) |
| `pin_terkunci_sampai` | ISO UTC / kosong — PIN tidak bisa dicoba sampai waktu ini, walau login ulang (K-26) |
| `pin_penguncian` | Berapa kali PIN sudah terkunci berturut-turut (durasi berlipat; reset saat PIN benar) |
| `reset_token_hash` | SHA-256 hex dari token reset / kosong |
| `reset_token_kedaluwarsa` | ISO UTC / kosong |
| `sesi_dicabut` | JSON `{sid: kedaluwarsa_epoch_ms}` — sesi yang sudah logout; entri lewat kedaluwarsa dibuang otomatis |

Kunci lama `login_gagal`, `pin_gagal`, `reset_permintaan_jumlah`, `reset_permintaan_mulai` (sebelum K-26) tidak
dipakai lagi; boleh dihapus barisnya atau dibiarkan.

## Sheet `percobaan` (log percobaan, **hanya server**) — K-26

| Kolom | Isi |
| --- | --- |
| `waktu` | epoch ms |
| `jenis` | `login` · `pin` · `reset` · `setup` |
| `kunci` | Untuk `pin`: id sesi (`sid`); lainnya kosong |

Setiap percobaan login/PIN/permintaan reset/token setup **ditambahkan sebagai baris baru sebelum diperiksa**.
Jumlah baris dalam jendela menentukan batas (login & PIN 5, reset 3/jam, setup 10/jam). Karena *append*
tidak saling menimpa antar-instance serverless, permintaan paralel tidak bisa melewati batas.
Sheet dibuat otomatis saat pertama dipakai. Baris lama boleh dihapus manual bila sheet terasa besar
(mis. yang lebih tua dari 30 hari) — jangan hapus baris dari 24 jam terakhir.

**Pemulihan darurat** (lupa password dan email tidak bisa diakses): kosongkan seluruh baris di sheet `keamanan`
kecuali header, set `NUXT_SETUP_TOKEN` lagi (minimal 24 karakter acak), lalu buka `/setup`. Data transaksi tidak
terpengaruh. Cookie lama otomatis tidak berlaku karena `session_version` baru unik.

## Aturan akses data

1. Semua akses lewat [server/utils/sheets.ts](../server/utils/sheets.ts): `listTransaksi`, `cariTransaksi`,
   `tambahTransaksi`, `ubahTransaksi`, `hapusTransaksi`, `getPengaturan`, `setPengaturan`, `getKeamanan`,
   `setKeamanan`, `ubahKeamanan` (baca-ubah-tulis atomik), `siapkanSheet`.
2. Tulis dengan `valueInputOption=RAW` (teks tidak pernah dieksekusi sebagai formula) **dan** skema menolak
   keterangan/nama yang diawali `= + - @`.
3. Baca dengan `UNFORMATTED_VALUE` dan dipetakan berdasarkan **nama header**.
4. Edit/hapus mencari baris berdasarkan `id` dari data segar (bukan nomor baris dari browser).
5. **Cache memori** per instance server: `transaksi` & `pengaturan` 20 detik, `keamanan` 5 detik; dibersihkan
   setiap ada penulisan (K-22).
6. **Kunci tulis** per instance: semua penulisan diserialkan agar counter dan key-value tidak saling menimpa.

## Perhitungan

| Besaran | Rumus |
| --- | --- |
| Saldo (per tanggal T) | `saldo_awal + Σ pemasukan − Σ pengeluaran` untuk transaksi tidak dihapus dengan `tanggal_saldo_awal ≤ tanggal ≤ T` |
| Saldo sekarang | Saldo per hari ini (WIB). Dihitung di server, tidak disimpan |
| Arus kas | Pemasukan − pengeluaran periode |
| Rasio tabungan | Arus kas ÷ pemasukan × 100% (kosong bila pemasukan 0) |
| % perubahan | `(nilai − sebelumnya) ÷ |sebelumnya| × 100`; kosong (–) bila sebelumnya 0 |
| Rata-rata pengeluaran/hari | Pengeluaran periode ÷ jumlah hari periode (s.d. hari ini) |

Transaksi bertanggal **sebelum** tanggal saldo awal tetap tampil di riwayat dan statistik periode, tetapi tidak
memengaruhi saldo (K-13).

### Periode dashboard (K-07)

| Kode | Periode sekarang | Pembanding | Tren |
| --- | --- | --- | --- |
| `bulan-ini` | Tgl 1 s.d. hari ini | Bulan lalu (penuh) | Per hari |
| `bulan:YYYY-MM` | Bulan itu (penuh) | Bulan sebelumnya (penuh) | Per hari |
| `3-bulan` | Awal 2 bulan lalu s.d. hari ini | 3 bulan sebelum itu | Per bulan |
| `12-bulan` | Awal 11 bulan lalu s.d. hari ini | 12 bulan sebelum itu | Per bulan |

Kartu saldo: saldo di akhir periode vs saldo di akhir periode pembanding. "Pengeluaran per bulan" selalu
12 bulan terakhir s.d. bulan akhir periode (bulan itu di-highlight).
