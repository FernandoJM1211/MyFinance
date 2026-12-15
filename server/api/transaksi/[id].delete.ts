// Hapus = soft delete (kolom `dihapus` = TRUE).
import { createError, defineHandler } from 'nuxt/server'
import { paramId } from '../../utils/validasi'
import { hapusTransaksi } from '../../utils/sheets'

export default defineHandler(async (event) => {
  const ok = await hapusTransaksi(paramId(event))
  if (!ok) throw createError({ status: 404, message: 'Transaksi tidak ditemukan' })
  return { ok: true }
})
