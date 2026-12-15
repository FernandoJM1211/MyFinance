# BACKLOG — Saran Tambahan

> ⚠️ **BELUM DISETUJUI. JANGAN DIKERJAKAN** sampai pemilik proyek memintanya secara eksplisit.
> Pemilik akan meninjau daftar ini setelah v1 selesai. Tandai `[x]` pada item yang disetujui.

Kolom **Prioritas** adalah rekomendasi, bukan keputusan.

## A. Data & saldo
| | Saran | Prioritas | Catatan |
|---|---|---|---|
| [ ] | **Koreksi saldo** — tombol "sesuaikan saldo": masukkan saldo asli, selisihnya dicatat sebagai transaksi `tipe=penyesuaian` | Tinggi | Data model sudah menyiapkan nilai `penyesuaian` |
| [ ] | **Ekspor ke Excel/CSV** sebagai cadangan | Tinggi | Data juga sudah ada di Google Sheets, jadi ini pelengkap |
| [ ] | **Peringatan nominal besar** — konfirmasi jika nominal di atas batas tertentu (cegah salah ketik nol) | Sedang | |

## B. Kemudahan input
| | Saran | Prioritas | Catatan |
|---|---|---|---|
| [ ] | **Chip keterangan cepat** — keterangan yang sering dipakai muncul sebagai tombol sekali tap | Tinggi | Ambil 6–8 keterangan terbanyak |
| [ ] | **Transaksi rutin** — template tagihan tetap (listrik, internet, cicilan) + pengingat "sudah dicatat bulan ini?" | Sedang | Butuh sheet baru `rutin` |

## C. Kontrol & tujuan
| | Saran | Prioritas | Catatan |
|---|---|---|---|
| [ ] | **Batas tersier bulanan** — progress bar, merah saat mendekati batas | Tinggi | |
| [ ] | **Budget/pemasukan bulanan** untuk menghitung "sisa budget" | Sedang | |
| [ ] | **Target tabungan** — nama, target nominal, tenggat, progres, estimasi tercapai dari rata-rata surplus | Sedang | Butuh sheet baru `target` |

## D. Analisis lanjutan (lebih bermakna setelah data 1–2 bulan)
| | Saran | Prioritas | Catatan |
|---|---|---|---|
| [ ] | **Daya tahan dana** — "saldo cukup untuk ±X bulan" berdasarkan rata-rata pengeluaran | Tinggi | Murah dibuat, sangat informatif |
| [ ] | **Patokan komposisi sehat** — bandingkan primer/sekunder/tersier dengan target (mis. 50–60 / 20–30 / 10–20%) + indikator | Sedang | |
| [ ] | **Proyeksi akhir bulan** — perkiraan total pengeluaran jika laju sekarang berlanjut | Sedang | |
| [ ] | **Pola kebiasaan** — hari paling boros dalam seminggu; awal vs akhir bulan | Sedang | |
| [ ] | **Insight keterangan** — keterangan paling sering + totalnya | Sedang | |
| [ ] | **Kebocoran kecil** — total transaksi < Rp50 rb yang sering terjadi | Rendah | |
| [ ] | **Deteksi lonjakan** — tandai minggu/bulan yang jauh di atas rata-rata | Rendah | |
| [ ] | **Skor kesehatan keuangan (0–100)** — gabungan rasio tabungan, porsi tersier, daya tahan dana | Rendah | |
| [ ] | **Laporan bulanan naratif** otomatis | Rendah | |
| [ ] | **Simulasi "bagaimana jika"** — mis. efek mengurangi tersier 30% | Rendah | |
| [ ] | **Perbandingan tahun ke tahun** | Rendah | Butuh data ≥ 1 tahun |

## E. Keamanan & akun
| | Saran | Prioritas | Catatan |
|---|---|---|---|
| [ ] | **Notifikasi email saat login dari perangkat baru** atau saat akun terkunci | Sedang | |
| [ ] | **Passkey / sidik jari (WebAuthn)** sebagai pengganti PIN di HP | Rendah | |
| [ ] | **Rate limit terpusat** (mis. Upstash Redis) jika penyimpanan counter di sheet terasa lambat | Rendah | |

## F. Tampilan
| | Saran | Prioritas | Catatan |
|---|---|---|---|
| [ ] | **PWA penuh** (bisa dipasang, ikon, splash) | Sedang | |
| [ ] | **Mode terang** | Rendah | Pemilik memilih tema gelap saja untuk v1 |
