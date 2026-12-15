// Ubah transaksi (dicari berdasarkan id, bukan nomor baris).
import { createError, defineHandler } from 'nuxt/server'
import { skemaTransaksiInput } from '#shared/utils/skema'
import { hariIniWIB } from '#shared/utils/waktu'
import { bacaBodyValid, paramId } from '../../utils/validasi'
import { ubahTransaksi } from '../../utils/sheets'

export default defineHandler(async (event) => {
  const id = paramId(event)
  const input = await bacaBodyValid(event, skemaTransaksiInput)
  if (input.tanggal > hariIniWIB()) {
    throw createError({ status: 400, message: 'Tanggal tidak boleh di masa depan' })
  }
  const t = await ubahTransaksi(id, {
    tipe: input.tipe,
    jenis: input.tipe === 'pengeluaran' ? (input.jenis ?? null) : null,
    nominal: input.nominal,
    keterangan: input.keterangan,
    tanggal: input.tanggal,
  })
  if (!t) throw createError({ status: 404, message: 'Transaksi tidak ditemukan' })
  return { transaksi: t }
})
