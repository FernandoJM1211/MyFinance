# MyFinance

Aplikasi web pencatat keuangan pribadi: pemasukan, pengeluaran (primer/sekunder/tersier), saldo otomatis,
dashboard analisis. Nuxt 4 + Tailwind CSS 4 + Google Sheets + Vercel.

## Mulai cepat (lokal, tanpa Google)

```bash
npm install
cp .env.example .env
# isi: NUXT_DATA_DRIVER=lokal, NUXT_APP_SECRET=<acak ≥32 karakter>, NUXT_SETUP_TOKEN=<bebas>
npm run dev
```

Buka `http://localhost:3000/setup` untuk membuat akun pertama, lalu masuk dan buat PIN.

## Produksi

Ikuti [docs/09-setup-deploy.md](docs/09-setup-deploy.md) (service account Google, spreadsheet, Gmail App Password, Vercel).

## Dokumentasi

Semua pengetahuan sistem ada di [docs/](docs/) — mulai dari [CLAUDE.md](CLAUDE.md) untuk daftar isinya.
