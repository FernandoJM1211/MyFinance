// Perhitungan saldo & agregasi dashboard. Semua dihitung di server; browser menerima data siap tampil.
// Definisi: docs/04-database.md §Perhitungan & docs/08 (K-07).
import { createError } from 'nuxt/server'
import type { Dashboard, KodePeriode, Pengaturan, Statistik, Transaksi } from '#shared/types/model'
import { JENIS } from '#shared/utils/skema'
import { formatBulan, formatTanggal, labelBulan } from '#shared/utils/format'
import {
  akhirBulan,
  awalBulan,
  bulanDari,
  bulanValid,
  daftarBulan,
  daftarHari,
  hariIniWIB,
  selisihHari,
  tambahBulan,
  tambahHari,
} from '#shared/utils/waktu'

/** Saldo = saldo awal + Σ pemasukan − Σ pengeluaran, untuk transaksi bertanggal ≥ tanggal saldo awal (dan ≤ `sampai`). */
export function hitungSaldo(trx: Transaksi[], p: Pengaturan, sampai = hariIniWIB()): number {
  let saldo = p.saldoAwal
  for (const t of trx) {
    if (t.tanggal < p.tanggalSaldoAwal || t.tanggal > sampai) continue
    saldo += t.tipe === 'pemasukan' ? t.nominal : -t.nominal
  }
  return saldo
}

export function jumlah(trx: Transaksi[], tipe: Transaksi['tipe'], mulai: string, akhir: string): number {
  let s = 0
  for (const t of trx) if (t.tipe === tipe && t.tanggal >= mulai && t.tanggal <= akhir) s += t.nominal
  return s
}

interface Rentang {
  mulai: string
  akhir: string
}

interface PeriodeTerurai {
  kode: KodePeriode
  label: string
  sekarang: Rentang
  sebelumnya: Rentang
  granularitas: 'hari' | 'bulan'
  /** bulan terakhir periode (untuk highlight grafik per bulan) */
  bulanAkhir: string
  mencakupHariIni: boolean
}

export function uraikanPeriode(kodeRaw: string, hariIni = hariIniWIB()): PeriodeTerurai {
  const bulanIni = bulanDari(hariIni)
  let kode = (kodeRaw || 'bulan-ini') as KodePeriode

  if (kode.startsWith('bulan:')) {
    const b = kode.slice(6)
    if (!bulanValid(b) || b > bulanIni) throw createError({ status: 400, message: 'Periode tidak valid' })
    if (b === bulanIni) kode = 'bulan-ini'
    else {
      const sebelum = tambahBulan(b, -1)
      return {
        kode,
        label: formatBulan(b),
        sekarang: { mulai: awalBulan(b), akhir: akhirBulan(b) },
        sebelumnya: { mulai: awalBulan(sebelum), akhir: akhirBulan(sebelum) },
        granularitas: 'hari',
        bulanAkhir: b,
        mencakupHariIni: false,
      }
    }
  }

  if (kode === 'bulan-ini') {
    const sebelum = tambahBulan(bulanIni, -1)
    return {
      kode,
      label: 'Bulan ini',
      sekarang: { mulai: awalBulan(bulanIni), akhir: hariIni },
      sebelumnya: { mulai: awalBulan(sebelum), akhir: akhirBulan(sebelum) },
      granularitas: 'hari',
      bulanAkhir: bulanIni,
      mencakupHariIni: true,
    }
  }

  if (kode === '3-bulan' || kode === '12-bulan') {
    const n = kode === '3-bulan' ? 3 : 12
    const awal = tambahBulan(bulanIni, -(n - 1))
    const awalSebelum = tambahBulan(awal, -n)
    return {
      kode,
      label: `${n} bulan terakhir`,
      sekarang: { mulai: awalBulan(awal), akhir: hariIni },
      sebelumnya: { mulai: awalBulan(awalSebelum), akhir: akhirBulan(tambahBulan(awal, -1)) },
      granularitas: 'bulan',
      bulanAkhir: bulanIni,
      mencakupHariIni: true,
    }
  }

  throw createError({ status: 400, message: 'Periode tidak valid' })
}

function stat(nilai: number, sebelumnya: number): Statistik {
  const perubahan = sebelumnya === 0 ? null : ((nilai - sebelumnya) / Math.abs(sebelumnya)) * 100
  return { nilai, sebelumnya, perubahan }
}

export function hitungDashboard(trx: Transaksi[], p: Pengaturan, kode: string, hariIni = hariIniWIB()): Dashboard {
  const per = uraikanPeriode(kode, hariIni)
  const { mulai, akhir } = per.sekarang
  const dalam = trx.filter((t) => t.tanggal >= mulai && t.tanggal <= akhir)

  const pemasukan = jumlah(trx, 'pemasukan', mulai, akhir)
  const pengeluaran = jumlah(trx, 'pengeluaran', mulai, akhir)
  const pemasukanLalu = jumlah(trx, 'pemasukan', per.sebelumnya.mulai, per.sebelumnya.akhir)
  const pengeluaranLalu = jumlah(trx, 'pengeluaran', per.sebelumnya.mulai, per.sebelumnya.akhir)
  const arusKas = pemasukan - pengeluaran

  // Tren
  const tren: Dashboard['tren'] = []
  const saldoSeri: Dashboard['saldoSeri'] = []
  if (per.granularitas === 'hari') {
    const harian = new Map<string, { pemasukan: number; pengeluaran: number }>()
    for (const t of dalam) {
      const h = harian.get(t.tanggal) ?? { pemasukan: 0, pengeluaran: 0 }
      h[t.tipe] += t.nominal
      harian.set(t.tanggal, h)
    }
    let saldo = hitungSaldo(trx, p, tambahHari(mulai, -1))
    for (const tgl of daftarHari(mulai, akhir)) {
      const h = harian.get(tgl) ?? { pemasukan: 0, pengeluaran: 0 }
      tren.push({ kunci: tgl, label: formatTanggal(tgl), ...h })
      if (tgl >= p.tanggalSaldoAwal) saldo += h.pemasukan - h.pengeluaran
      saldoSeri.push({ kunci: tgl, label: formatTanggal(tgl), saldo: tgl >= p.tanggalSaldoAwal ? saldo : null })
    }
  } else {
    for (const b of daftarBulan(bulanDari(mulai), bulanDari(akhir))) {
      const a = awalBulan(b)
      const z = b === bulanDari(akhir) ? akhir : akhirBulan(b)
      tren.push({
        kunci: b,
        label: formatBulan(b, true),
        pemasukan: jumlah(trx, 'pemasukan', a, z),
        pengeluaran: jumlah(trx, 'pengeluaran', a, z),
      })
      saldoSeri.push({
        kunci: b,
        label: formatBulan(b, true),
        saldo: z >= p.tanggalSaldoAwal ? hitungSaldo(trx, p, z) : null,
      })
    }
  }

  // Komposisi
  const komposisi = JENIS.map((jenis) => {
    const nominal = dalam.filter((t) => t.tipe === 'pengeluaran' && t.jenis === jenis).reduce((s, t) => s + t.nominal, 0)
    return { jenis, nominal, persen: pengeluaran ? (nominal / pengeluaran) * 100 : 0 }
  })

  // Pengeluaran per bulan: 12 bulan terakhir s.d. bulan akhir periode
  const perBulan = daftarBulan(tambahBulan(per.bulanAkhir, -11), per.bulanAkhir).map((b) => ({
    bulan: b,
    label: labelBulan(b),
    total: jumlah(trx, 'pengeluaran', awalBulan(b), akhirBulan(b)),
    aktif: b === per.bulanAkhir,
  }))

  const jumlahHari = Math.max(1, selisihHari(mulai, akhir) + 1)
  const terbesar = dalam
    .filter((t) => t.tipe === 'pengeluaran')
    .sort((a, b) => b.nominal - a.nominal || b.tanggal.localeCompare(a.tanggal))
    .slice(0, 5)

  return {
    periode: {
      kode: per.kode,
      label: per.label,
      mulai,
      akhir,
      granularitas: per.granularitas,
      mencakupHariIni: per.mencakupHariIni,
    },
    kosong: dalam.length === 0,
    kartu: {
      saldo: stat(hitungSaldo(trx, p, akhir), hitungSaldo(trx, p, per.sebelumnya.akhir)),
      pemasukan: stat(pemasukan, pemasukanLalu),
      pengeluaran: stat(pengeluaran, pengeluaranLalu),
      arusKas: stat(arusKas, pemasukanLalu - pengeluaranLalu),
      rasioTabungan: pemasukan > 0 ? (arusKas / pemasukan) * 100 : null,
    },
    tren,
    komposisi,
    perBulan,
    saldoSeri,
    rataRataHarian: Math.round(pengeluaran / jumlahHari),
    jumlahHari,
    terbesar,
  }
}
