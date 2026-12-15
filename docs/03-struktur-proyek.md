# 03 — Struktur Proyek

```
├─ app/                          # Frontend (Vue, dirender di browser)
│  ├─ app.vue                    # Root: layout + ToastHost + ConfirmDialog
│  ├─ assets/css/main.css        # Tailwind + token warna + kelas komponen (.kartu, .btn-primer, .input, …)
│  ├─ layouts/
│  │  ├─ default.vue             # Sidebar desktop + bottom nav mobile
│  │  └─ auth.vue                # Layout halaman login/PIN/setup
│  ├─ middleware/auth.global.ts  # Redirect sesuai status sesi (UX saja)
│  ├─ plugins/kunci-otomatis.client.ts  # Auto-lock 15 menit + "sentuh" saat ada interaksi
│  ├─ composables/
│  │  ├─ useApi.ts               # $fetch + tangani 401/423 + header x-terbuka-sampai; pesanError()
│  │  ├─ useAuth.ts              # State status sesi; tujuanUntuk(status)
│  │  ├─ useSesi.ts              # kunci() & logout(): status lokal diubah hanya setelah server mengonfirmasi
│  │  ├─ useToast.ts             # Notifikasi singkat
│  │  └─ useKonfirmasi.ts        # Dialog konfirmasi berbasis Promise
│  ├─ utils/kurva.ts             # Kurva halus monotone, skala sumbu, useLebar (ResizeObserver)
│  ├─ components/
│  │  ├─ TransaksiForm.vue       # Form transaksi (Input, Catat cepat, Edit)
│  │  ├─ CurrencyInput.vue       # Input rupiah format otomatis → integer
│  │  ├─ SegmentedToggle.vue     # Pemasukan/Pengeluaran, Primer/Sekunder/Tersier
│  │  ├─ PeriodPicker.vue        # Pilih periode dashboard
│  │  ├─ StatCard.vue, ChipPerubahan.vue
│  │  ├─ TrendChart.vue          # Area chart 2 seri + tooltip
│  │  ├─ BreakdownBars.vue       # Komposisi primer/sekunder/tersier
│  │  ├─ MonthlyBars.vue         # Pengeluaran per bulan
│  │  ├─ SaldoChart.vue          # Sparkline saldo
│  │  ├─ PinPad.vue              # 6 titik + keypad
│  │  ├─ TransaksiItem.vue       # Satu baris transaksi
│  │  ├─ ModalSheet.vue          # Bottom sheet (HP) / dialog (desktop)
│  │  ├─ ConfirmDialog.vue, ToastHost.vue, EmptyState.vue
│  │  └─ AppIcon.vue, AppLogo.vue
│  └─ pages/                     # index (Catat), dashboard, riwayat, pengaturan,
│                                # login, lupa-password, reset-password, pin, atur-pin, setup
├─ server/                       # Backend (Nitro) — satu-satunya tempat rahasia dibaca
│  ├─ middleware/
│  │  ├─ 01.origin.ts            # CSRF: tolak POST/PUT/PATCH/DELETE ke /api dari origin lain
│  │  └─ 02.auth.ts              # Wajib sesi + PIN terbuka untuk /api/* (kecuali daftar PUBLIK)
│  ├─ api/
│  │  ├─ setup.post.ts           # Buat akun pertama + header sheet
│  │  ├─ auth/                   # status, login, logout, kunci, pin, atur-pin, lupa-password, reset-password
│  │  ├─ transaksi/              # GET (riwayat) / POST / [id] GET, PUT, DELETE (soft)
│  │  ├─ pengaturan/             # GET / PUT, pin.put, password.put
│  │  ├─ ringkasan.get.ts        # Saldo + hari ini + 5 terakhir (halaman Input)
│  │  └─ dashboard.get.ts        # Agregasi per periode
│  └─ utils/
│     ├─ sheets.ts               # REPOSITORY: semua baca/tulis data + cache + kunci tulis + log percobaan
│     ├─ data/driver.ts          # Antarmuka driver (grid 2D per sheet)
│     ├─ data/sheets-driver.ts   # Google Sheets REST (RAW)
│     ├─ data/lokal-driver.ts    # File JSON .data/ (khusus dev)
│     ├─ auth.ts                 # Status sesi, simpanSesi, geserKunci, samaAman (constant-time), konstanta
│     ├─ pin.ts                  # verifikasiPin(): batas global + per sesi, penguncian berlipat (K-26)
│     ├─ password.ts             # verifikasiPasswordTerbatas(): login & atur-pin (K-26)
│     ├─ analitik.ts             # hitungSaldo, uraikanPeriode, hitungDashboard
│     ├─ validasi.ts             # bacaBodyValid, validasiData, paramId
│     ├─ email.ts                # Gmail (nodemailer) + template email reset
│     └─ urut.ts                 # urutkanTerbaru
├─ shared/                       # Dipakai frontend DAN backend
│  ├─ utils/skema.ts             # Skema zod, konstanta (NOMINAL_MAKS, …), pinLemah()
│  ├─ utils/format.ts            # formatRupiah, formatRupiahRingkas, formatPersen, formatTanggal, …
│  ├─ utils/waktu.ts             # Tanggal WIB: hariIniWIB, tambahBulan, daftarHari, …
│  └─ types/                     # model.ts (Transaksi, Dashboard, …), auth.d.ts (isi sesi)
├─ public/                       # favicon.svg, apple-touch-icon.png, icon-512.png, robots.txt
├─ docs/                         # Pengetahuan sistem (folder ini) + blueprint/ asli + audit/ (laporan audit keamanan)
├─ THREAT-MODEL.md               # Model ancaman (dibaca skill security-audit)
├─ nuxt.config.ts                # Modul, runtimeConfig, CSP & header keamanan
├─ .env.example                  # Template env (tanpa nilai)
└─ CLAUDE.md                     # Aturan untuk asisten AI
```

## Alur request API

```
Browser (useApi) ──► server/middleware/01.origin.ts  (cek Origin untuk request pengubah data)
                 ──► server/middleware/02.auth.ts    (sesi + PIN; set event.context.auth; geser kunci)
                 ──► server/api/…                    (validasi zod → logika)
                 ──► server/utils/sheets.ts          (repository → driver → Google Sheets)
```
