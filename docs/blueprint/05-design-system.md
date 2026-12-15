# 05 — Design System

Referensi: `docs/design/referensi-1.png` (dashboard desktop) dan `docs/design/referensi-2.png` (komponen & mobile).
**Tiru gaya visualnya**: tema gelap, kartu membulat, aksen ungu dan hijau, grafik halus. **Jangan** memakai nama, logo, atau teks merek dari gambar referensi. Aplikasi ini punya nama sendiri (placeholder: **"Dompetku"**, bisa diganti).

## Warna (token Tailwind)
| Token | Hex (perkiraan) | Kegunaan |
|---|---|---|
| `bg` | `#0E0E12` | Latar halaman |
| `surface` | `#17171D` | Kartu |
| `surface-2` | `#202028` | Kartu di dalam kartu, input, chip |
| `border` | `rgba(255,255,255,0.06)` | Garis tepi kartu |
| `text` | `#F4F4F6` | Teks utama |
| `muted` | `#8B8B96` | Label, teks sekunder |
| `primary` | `#5B4BE8` | Aksen utama (tombol, bar aktif, highlight) |
| `primary-soft` | `#8B7CF6` | Garis grafik kedua, hover |
| `success` | `#7EE8A2` | Pemasukan, kenaikan positif, garis grafik pemasukan |
| `danger` | `#F0707A` | Pengeluaran berlebih, penurunan, saldo negatif |
| `warning` | `#F5C26B` | Peringatan |

- **Kartu sorotan**: gradien vertikal `#17171D → #3A2FB0` (seperti kartu "AI Assistant" di referensi). Dipakai untuk kartu **Catat cepat** / **Saldo** — maksimal satu per layar.
- **Chip persentase**: latar warna ber-opasitas ±15% + teks warna penuh (mis. hijau `+8,4%`).
- **Pola arsir diagonal** halus (garis tipis ber-opasitas rendah) di area bawah grafik & track bar, seperti referensi.

## Tipografi
- Font: **Plus Jakarta Sans** (atau Inter), lewat `@nuxt/fonts`.
- Angka nominal: `font-semibold`, `tabular-nums`.
- Skala: judul halaman 24–28px; angka kartu statistik 24–32px; label 12–13px `muted`.

## Bentuk & jarak
- Radius kartu: `rounded-3xl` (±24px); input & tombol: `rounded-2xl`; chip: `rounded-full`.
- Padding kartu: 20px (mobile), 24px (desktop). Jarak antar kartu: 12px (mobile), 16px (desktop).
- Tanpa bayangan berat; pemisahan visual lewat warna surface + border tipis.
- Ikon garis sederhana dalam lingkaran `surface-2` (mis. Lucide/Iconify).

## Tata letak
### Desktop (≥1024px)
- **Sidebar kiri** (±240px), kartu tinggi membulat: logo/nama aplikasi, menu (Catat, Dashboard, Riwayat, Pengaturan), di bawah: profil + tombol kunci.
- Dashboard: grid 12 kolom.
  - Baris 1: header sapaan + pemilih periode (kanan atas, gaya pill).
  - Baris 2: kolom kiri = kartu sorotan **Catat cepat** (form mini); kolom kanan = 3–4 kartu statistik.
  - Baris 3: grafik tren lebar (area chart) di kanan; kartu saldo + sparkline di kiri.
  - Baris 4: Komposisi pengeluaran + Pengeluaran per bulan berdampingan.

### Mobile (<768px) — prioritas utama
- **Bottom navigation** 4 ikon, tombol "Catat" menonjol (ungu).
- Satu kolom; kartu statistik dalam grid 2×2.
- Halaman input: elemen besar (tinggi input ≥ 52px), tombol Simpan lebar penuh, menempel di bawah layar di atas bottom nav.
- Perhatikan `safe-area-inset` (notch & home indicator iPhone).

### Tablet (768–1023px)
- Grid 2 kolom; navigasi boleh bottom nav atau sidebar ringkas.

## Komponen inti
| Komponen | Catatan |
|---|---|
| `StatCard` | ikon + label, angka besar, chip % |
| `CurrencyInput` | format ribuan otomatis, prefix `Rp`, emit integer |
| `SegmentedToggle` | Pemasukan/Pengeluaran, Primer/Sekunder/Tersier |
| `PeriodPicker` | pill dengan ikon kalender |
| `TrendChart` | area chart halus, 2 seri, tooltip kartu gelap, garis vertikal penanda |
| `BreakdownBars` | 3 bar horizontal membulat dengan label nominal di atas (gaya "Expense Breakdown") |
| `MonthlyBars` | bar vertikal membulat, bulan aktif ungu + tooltip |
| `PinPad` | 6 titik indikator + keypad angka besar |
| `Toast`, `ConfirmDialog`, `EmptyState` | |

## Format angka & tanggal
- Rupiah: `Rp 1.250.000` (`Intl.NumberFormat('id-ID')`). Ringkas di grafik/kartu sempit: `Rp 1,25 jt`, `Rp 450 rb`.
- Persen: `+8,4%` (koma desimal).
- Tanggal: `14 Des 2026`; bulan di grafik: `Jan, Feb, …`.

## Aksesibilitas
- Kontras teks ≥ 4.5:1 terhadap latar.
- Target sentuh ≥ 44×44px.
- Warna bukan satu-satunya penanda (sertakan tanda +/− dan ikon).
- Fokus keyboard terlihat (ring ungu).
