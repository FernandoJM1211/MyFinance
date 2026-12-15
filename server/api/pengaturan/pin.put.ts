// Ganti PIN (wajib PIN lama). PIN lama yang salah dihitung sebagai percobaan PIN gagal.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { pinLemah, skemaPin } from '#shared/utils/skema'
import { BATAS_GAGAL_PIN } from '../../utils/auth'
import { verifikasiPin } from '../../utils/pin'
import { bacaBodyValid } from '../../utils/validasi'
import { setKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ pinLama: z.string().max(12), pinBaru: skemaPin, konfirmasi: z.string().max(12) })

export default defineHandler(async (event) => {
  const { pinLama, pinBaru, konfirmasi } = await bacaBodyValid(event, skema)
  if (pinBaru !== konfirmasi) throw createError({ status: 400, message: 'Konfirmasi PIN baru tidak sama' })
  if (pinLemah(pinBaru)) throw createError({ status: 400, message: 'PIN baru terlalu mudah ditebak' })
  if (pinBaru === pinLama) throw createError({ status: 400, message: 'PIN baru harus berbeda dari PIN lama' })

  const hasil = await verifikasiPin(pinLama)
  if (hasil === 'keluar') {
    await clearUserSession(event)
    throw createError({
      status: 401,
      message: `PIN salah ${BATAS_GAGAL_PIN} kali. Silakan masuk lagi dengan password.`,
      data: { kode: 'login' },
    })
  }
  if (hasil !== 'benar') throw createError({ status: 400, message: `PIN lama salah. Sisa percobaan: ${hasil.sisa}` })

  await setKeamanan({ pin_hash: await hashPassword(pinBaru), pin_gagal: 0 })
  return { ok: true }
})
