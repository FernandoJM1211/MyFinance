// Ringkasan untuk halaman Input: saldo sekarang, pemasukan/pengeluaran hari ini, 5 transaksi terakhir.
import { defineHandler } from 'nuxt/server'
import type { RingkasanBeranda } from '#shared/types/model'
import { hariIniWIB } from '#shared/utils/waktu'
import { hitungSaldo, jumlah } from '../utils/analitik'
import { getPengaturan, listTransaksi } from '../utils/sheets'
import { urutkanTerbaru } from '../utils/urut'

export default defineHandler(async (): Promise<RingkasanBeranda> => {
  const [trx, p] = await Promise.all([listTransaksi(), getPengaturan()])
  const hariIni = hariIniWIB()
  return {
    saldo: hitungSaldo(trx, p, hariIni),
    pengeluaranHariIni: jumlah(trx, 'pengeluaran', hariIni, hariIni),
    pemasukanHariIni: jumlah(trx, 'pemasukan', hariIni, hariIni),
    terakhir: urutkanTerbaru(trx).slice(0, 5),
  }
})
