// Riwayat transaksi: filter bulan/tipe/jenis + cari keterangan + pagination (default 50).
import { defineHandler, getQuery } from 'nuxt/server'
import { z } from 'zod'
import type { DaftarTransaksiRespons } from '#shared/types/model'
import { JENIS, TIPE, skemaBulan } from '#shared/utils/skema'
import { validasiData } from '../../utils/validasi'
import { listTransaksi } from '../../utils/sheets'
import { urutkanTerbaru } from '../../utils/urut'

const skema = z.object({
  bulan: skemaBulan.optional(),
  tipe: z.enum(TIPE).optional(),
  jenis: z.enum(JENIS).optional(),
  q: z.string().trim().max(100).optional(),
  offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export default defineHandler(async (event): Promise<DaftarTransaksiRespons> => {
  const raw = Object.fromEntries(Object.entries(getQuery(event)).filter(([, v]) => v !== '' && v !== undefined))
  const f = validasiData(skema, raw)
  const q = f.q?.toLowerCase()

  const semua = urutkanTerbaru(await listTransaksi()).filter(
    (t) =>
      (!f.bulan || t.tanggal.startsWith(f.bulan)) &&
      (!f.tipe || t.tipe === f.tipe) &&
      (!f.jenis || t.jenis === f.jenis) &&
      (!q || t.keterangan.toLowerCase().includes(q)),
  )

  const items = semua.slice(f.offset, f.offset + f.limit)
  const tanggalDiHalaman = new Set(items.map((t) => t.tanggal))
  const totalHarian: DaftarTransaksiRespons['totalHarian'] = {}
  for (const t of semua) {
    if (!tanggalDiHalaman.has(t.tanggal)) continue
    const h = (totalHarian[t.tanggal] ??= { pemasukan: 0, pengeluaran: 0 })
    h[t.tipe] += t.nominal
  }
  return { items, total: semua.length, adaLagi: f.offset + items.length < semua.length, totalHarian }
})
