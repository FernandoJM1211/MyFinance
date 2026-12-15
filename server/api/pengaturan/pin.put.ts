// Ganti PIN (wajib PIN lama). PIN lama yang salah dihitung sebagai percobaan PIN gagal (K-26).
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { pinLemah, skemaPin } from '#shared/utils/skema'
import { konteksAuth, simpanSesi } from '../../utils/auth'
import { pesanPinGagal, verifikasiPin } from '../../utils/pin'
import { bacaBodyValid } from '../../utils/validasi'
import { setKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ pinLama: z.string().max(12), pinBaru: skemaPin, konfirmasi: z.string().max(12) })

export default defineHandler(async (event) => {
  const ctx = konteksAuth(event)
  const { pinLama, pinBaru, konfirmasi } = await bacaBodyValid(event, skema)
  if (pinBaru !== konfirmasi) throw createError({ status: 400, message: 'Konfirmasi PIN baru tidak sama' })
  if (pinLemah(pinBaru)) throw createError({ status: 400, message: 'PIN baru terlalu mudah ditebak' })
  if (pinBaru === pinLama) throw createError({ status: 400, message: 'PIN baru harus berbeda dari PIN lama' })

  const hasil = await verifikasiPin(ctx.sesi!, pinLama)
  if ('keluar' in hasil) {
    await clearUserSession(event)
    throw createError({ status: 401, message: pesanPinGagal(hasil), data: { kode: 'login' } })
  }
  if (!('ok' in hasil)) {
    throw createError({ status: 'terkunci' in hasil ? 429 : 400, message: pesanPinGagal(hasil, 'PIN lama salah') })
  }

  await setKeamanan({ pin_hash: await hashPassword(pinBaru) })
  await simpanSesi(event, { ...ctx.sesi!, pinSejak: hasil.pinSejak })
  return { ok: true }
})
