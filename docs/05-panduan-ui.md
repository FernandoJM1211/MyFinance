# 05 — Panduan UI

Acuan visual: [blueprint/design/referensi-1.png](blueprint/design/referensi-1.png) & `referensi-2.png`.
Yang ditiru **gayanya** (tema gelap, kartu membulat, aksen ungu & hijau, grafik halus) — bukan nama, logo,
atau teks merek dari gambar referensi.

## Token warna (Tailwind `@theme`, [app/assets/css/main.css](../app/assets/css/main.css))

| Kelas | Hex | Kegunaan |
| --- | --- | --- |
| `bg-bg` | `#0E0E12` | Latar halaman |
| `bg-surface` | `#17171D` | Kartu |
| `bg-surface-2` | `#202028` | Input, chip, kartu di dalam kartu |
| `bg-surface-3` | `#2A2A34` | Hover / bar non-aktif |
| `border-border` / `border-border-strong` | putih 6% / 12% | Garis tepi |
| `text-text` | `#F4F4F6` | Teks utama |
| `text-muted` | `#9A9AA6` | Label (sedikit lebih terang dari blueprint `#8B8B96` demi kontras ≥ 4.5:1) |
| `primary` / `primary-soft` / `primary-deep` | `#5B4BE8` / `#8B7CF6` / `#3A2FB0` | Aksen, tombol, bar aktif, garis pengeluaran |
| `success` | `#7EE8A2` | Pemasukan, kenaikan baik |
| `danger` | `#F0707A` | Pengeluaran, penurunan, saldo negatif |
| `warning` | `#F5C26B` | Peringatan validasi |

## Kelas komponen siap pakai

| Kelas | Untuk |
| --- | --- |
| `.kartu` | Kartu standar (`rounded-3xl`, padding 20/24px) |
| `.kartu-sorot` | Kartu sorotan gradien ungu — **maksimal satu per layar** (Saldo di Input, Catat cepat di Dashboard) |
| `.input` | Input/select (tinggi ≥ 52px, `rounded-2xl`) |
| `.btn-primer` / `.btn-sekunder` / `.btn-bahaya` | Tombol (tinggi ≥ 48px) |
| `.chip` | Pill kecil (mis. % perubahan) |
| `.ikon-bulat` | Ikon dalam lingkaran `surface-2` |
| `.label` | Label 13px muted |
| `.nominal` | Angka uang: semibold + `tabular-nums` |
| `.arsir` | Pola arsir diagonal (track bar, area grafik) |

## Tipografi

Plus Jakarta Sans (400–700). Judul halaman 24–28px bold; angka kartu 20–28px; label 12–13px muted.

## Tata letak

- **Mobile (< 1024px)**: satu kolom, bottom nav 4 ikon (tombol Catat menonjol ungu), konten diberi ruang bawah
  `96px + safe-area`. Di halaman Input, tombol Simpan menempel di atas bottom nav.
- **Desktop (≥ 1024px)**: sidebar kiri 240px (logo, menu, profil + tombol kunci & keluar).
- **Dashboard desktop** (grid 12 kolom, K-16):
  1. Header sapaan + pemilih periode (kanan).
  2. Kiri 4 kolom: kartu sorotan **Catat cepat** (2 baris). Kanan 8 kolom: 4 kartu statistik 2×2, lalu grafik tren.
  3. Perjalanan saldo · Komposisi pengeluaran · Pengeluaran per bulan (masing-masing 4 kolom).
  4. Rata-rata harian + 5 pengeluaran terbesar.
- **Dashboard mobile** (atas → bawah): header, 4 kartu 2×2, tren, komposisi, per bulan, saldo, rata-rata + terbesar.
- Grafik per bulan menampilkan 6 bulan di kolom sempit (HP dan desktop < 1536px), 12 bulan bila lebar.

## Format

| Data | Format | Fungsi |
| --- | --- | --- |
| Rupiah | `Rp 1.250.000`, negatif `-Rp 1.250.000` | `formatRupiah` |
| Rupiah ringkas | `Rp 1,25 jt`, `Rp 450 rb`, `Rp 2,1 M` | `formatRupiahRingkas` (kartu sempit di HP, sumbu grafik) |
| Persen | `+8,4%` | `formatPersen` |
| Tanggal | `14 Des 2026` / `Senin, 14 Desember 2026` | `formatTanggal` / `formatTanggalPanjang` |

## Aksesibilitas

Target sentuh ≥ 44px; warna bukan satu-satunya penanda (selalu ada `+`/`−`, ikon panah, ▲/▼);
fokus keyboard terlihat (outline ungu); `aria-live` untuk toast; `prefers-reduced-motion` dihormati;
segmented control mendukung panah kiri/kanan; PIN pad mendukung keyboard fisik.

## Pola halaman baru

```vue
<script setup lang="ts">
useHead({ title: 'Judul' })
const api = useApi()          // jangan pakai $fetch langsung untuk API terproteksi
</script>
<template>
  <div class="mx-auto max-w-4xl">
    <header class="mb-4 lg:mb-5"><h1 class="text-2xl lg:text-[28px] font-bold">Judul</h1></header>
    <section class="kartu">…</section>
  </div>
</template>
```
