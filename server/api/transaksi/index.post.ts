// Tambah transaksi. `requestId` dari form mencegah double submit tercatat dua kali.
import { createError, defineHandler, setResponseStatus } from 'nuxt/server'
import type { Transaksi } from '#shared/types/model'
import { skemaTransaksiInput } from '#shared/utils/skema'
import { hariIniWIB } from '#shared/utils/waktu'
import { bacaBodyValid } from '../../utils/validasi'
import { tambahTransaksi } from '../../utils/sheets'

// requestId → janji hasil (per instance, 10 menit)
const sudahDiproses = new Map<string, { sampai: number; janji: Promise<Transaksi> }>()

export default defineHandler(async (event) => {
  const input = await bacaBodyValid(event, skemaTransaksiInput)
  if (input.tanggal > hariIniWIB()) {
    throw createError({ status: 400, message: 'Tanggal tidak boleh di masa depan' })
  }

  const now = Date.now()
  for (const [k, v] of sudahDiproses) if (v.sampai < now) sudahDiproses.delete(k)
  const ada = input.requestId ? sudahDiproses.get(input.requestId) : undefined
  if (ada) return { transaksi: await ada.janji, duplikat: true }

  const janji = tambahTransaksi({
    tipe: input.tipe,
    jenis: input.tipe === 'pengeluaran' ? (input.jenis ?? null) : null,
    nominal: input.nominal,
    keterangan: input.keterangan,
    tanggal: input.tanggal,
  })
  if (input.requestId) {
    sudahDiproses.set(input.requestId, { sampai: now + 10 * 60_000, janji })
    janji.catch(() => sudahDiproses.delete(input.requestId!))
  }
  const transaksi = await janji
  setResponseStatus(event, 201)
  return { transaksi, duplikat: false }
})
