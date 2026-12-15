import { createError, defineHandler } from 'nuxt/server'
import { paramId } from '../../utils/validasi'
import { cariTransaksi } from '../../utils/sheets'

export default defineHandler(async (event) => {
  const t = await cariTransaksi(paramId(event))
  if (!t) throw createError({ status: 404, message: 'Transaksi tidak ditemukan' })
  return t
})
