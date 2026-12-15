// Ubah nama tampilan, saldo awal, dan tanggal saldo awal.
import { createError, defineHandler } from 'nuxt/server'
import { skemaPengaturanInput } from '#shared/utils/skema'
import { hariIniWIB } from '#shared/utils/waktu'
import { bacaBodyValid } from '../../utils/validasi'
import { getPengaturan, setPengaturan } from '../../utils/sheets'

export default defineHandler(async (event) => {
  const body = await bacaBodyValid(event, skemaPengaturanInput)
  if (body.tanggalSaldoAwal > hariIniWIB()) {
    throw createError({ status: 400, message: 'Tanggal saldo awal tidak boleh di masa depan' })
  }
  await setPengaturan(body)
  return getPengaturan()
})
