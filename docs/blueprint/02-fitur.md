# 02 — Spesifikasi Fitur

## Peta halaman
| Rute | Halaman | Akses |
|---|---|---|
| `/login` | Login email + password | Publik |
| `/lupa-password` | Minta tautan reset | Publik |
| `/reset-password?token=…` | Atur password baru | Publik (token valid) |
| `/pin` | Buka kunci dengan PIN | Sudah login |
| `/atur-pin` | Membuat PIN pertama kali | Sudah login, PIN belum ada |
| `/` | **Input transaksi (halaman utama)** | Login + PIN |
| `/dashboard` | Dashboard analisis | Login + PIN |
| `/riwayat` | Riwayat transaksi | Login + PIN |
| `/pengaturan` | Pengaturan | Login + PIN |

Navigasi: **sidebar** di desktop (≥1024px), **bottom navigation** di mobile (Catat · Dashboard · Riwayat · Pengaturan).

---

## 1. Halaman Input (`/`)
Tujuan: mencatat satu transaksi dalam < 15 detik di HP.

### Elemen
1. **Toggle tipe**: `Pengeluaran` | `Pemasukan` (default: Pengeluaran). Segmented control besar, mudah di-tap.
2. **Jenis** *(hanya saat Pengeluaran)*: dropdown/segmented `Primer` · `Sekunder` · `Tersier`. Wajib diisi.
3. **Nominal**: wajib.
   - `inputmode="numeric"` agar keyboard angka muncul di HP.
   - Diformat otomatis saat mengetik: ketik `1250000` → tampil `1.250.000`, dengan prefix `Rp` di dalam field.
   - Hanya menerima digit; posisi kursor tetap wajar saat titik ditambahkan.
   - Batas: > 0 dan ≤ 1.000.000.000.000.
   - Nilai yang dikirim ke server: **integer** (`1250000`).
4. **Keterangan**: opsional, maks. 100 karakter. Placeholder: `cth. beli jajanan, gaji, beli motor`.
5. **Tanggal**: default hari ini (WIB), bisa diubah lewat date picker. Tidak boleh di masa depan.
6. **Tombol Simpan**: nonaktif selama form belum valid atau sedang mengirim (cegah double submit).

### Perilaku setelah submit
- Sukses → toast "Tersimpan", form direset (tipe & jenis terakhir **dipertahankan**, nominal & keterangan dikosongkan), saldo sekarang di halaman ini ikut diperbarui.
- Gagal → pesan error jelas, isi form **tidak hilang**.

### Info pendukung di halaman ini
- Kartu kecil **Saldo sekarang** dan **Pengeluaran hari ini**.
- 3–5 transaksi terakhir di bawah form.

### Kriteria selesai
- [ ] Ketik `50000` tampil `50.000`, tersimpan di sheet sebagai `50000`.
- [ ] Field Jenis hilang saat memilih Pemasukan, dan tidak terkirim.
- [ ] Double-tap tombol Simpan hanya membuat 1 baris.
- [ ] Nyaman dipakai satu tangan di layar 360px.

---

## 2. Saldo
- **Saldo awal** + **tanggal saldo awal** diatur di Pengaturan (pemilik akan mengisi sesuai tabungannya saat ini).
- **Saldo sekarang** = saldo awal + Σ pemasukan − Σ pengeluaran, untuk transaksi yang tidak dihapus dan bertanggal ≥ tanggal saldo awal.
- Dihitung di server, tidak disimpan sebagai angka tetap.
- Saldo boleh negatif (ditampilkan merah).

---

## 3. Dashboard (`/dashboard`)
Filter periode di header: **Bulan ini** (default), bulan tertentu (pilih bulan/tahun), **3 bulan**, **12 bulan**.

### Komponen (urutan di mobile dari atas ke bawah)
1. **Header**: "Halo, {nama}!" + subjudul tanggal hari ini + pemilih periode.
2. **Kartu statistik** (4 kartu, masing-masing dengan chip % perubahan vs periode sebelumnya, hijau = membaik, merah = memburuk):
   - Saldo sekarang
   - Pemasukan periode ini
   - Pengeluaran periode ini *(catatan: naik = merah)*
   - Arus kas (+ rasio tabungan %)
3. **Grafik tren** (area chart halus, gaya seperti referensi): pemasukan vs pengeluaran.
   - Periode 1 bulan → per hari; periode 3/12 bulan → per bulan.
   - Tooltip menampilkan tanggal/bulan + nilai.
4. **Komposisi pengeluaran**: Primer / Sekunder / Tersier, nominal + persentase (gaya "Expense Breakdown" di referensi).
5. **Pengeluaran per bulan**: bar chart 6–12 bulan terakhir, bulan berjalan di-highlight ungu (gaya "Monthly income" di referensi).
6. **Grafik saldo**: sparkline/line saldo dari waktu ke waktu.
7. **Rata-rata pengeluaran per hari** dan **5 transaksi terbesar** periode ini.

### Aturan
- Semua agregasi dihitung di server; client menerima data siap tampil.
- Jika data kosong → empty state yang ramah ("Belum ada transaksi di periode ini"), bukan grafik rusak.

### Kriteria selesai
- [ ] Angka di kartu cocok dengan perhitungan manual dari sheet.
- [ ] Ganti periode memperbarui semua komponen.
- [ ] Tampilan rapi di 360px, 768px, dan 1440px.

---

## 4. Riwayat (`/riwayat`)
- Daftar transaksi terbaru dulu, dikelompokkan per tanggal, dengan total harian.
- Filter: bulan, tipe, jenis. Pencarian pada keterangan.
- Tiap item: ikon/warna tipe, keterangan (atau label jenis jika kosong), nominal (+ hijau / − merah).
- **Edit**: membuka form yang sama dengan halaman input, terisi data lama.
- **Hapus**: konfirmasi dulu; hapus = *soft delete* (lihat data model).
- Pagination / "muat lebih banyak" (mis. 50 per halaman).

---

## 5. Pengaturan (`/pengaturan`)
- Nama tampilan (untuk sapaan dashboard)
- Saldo awal + tanggal saldo awal (input rupiah dengan format otomatis yang sama)
- Ganti PIN (wajib memasukkan PIN lama)
- Ganti password (wajib memasukkan password lama) → semua sesi lain otomatis keluar
- Kunci sekarang (kembali ke layar PIN)
- Logout

---

## 6. Halaman autentikasi
Detail alur dan aturan keamanan: `04-auth-security.md`.
- `/login`: email, password, tombol masuk, tautan "Lupa password?"
- `/pin`: 4–6 kotak digit, keypad angka, tombol "Bukan kamu? Logout"
- `/atur-pin`: masukkan PIN 2x
- `/lupa-password`, `/reset-password`
