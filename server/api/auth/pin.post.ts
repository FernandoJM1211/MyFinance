// Buka kunci dengan PIN. Hanya bisa setelah login password (sesi valid).
// Batas percobaan & penguncian ada di server/utils/pin.ts (K-26).
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { errorAuth, geserKunci, wajibLogin } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { pesanPinGagal, verifikasiPin } from '../../utils/pin'

const skema = z.strictObject({ pin: z.string().max(12) })

export default defineHandler(async (event) => {
  const ctx = await wajibLogin(event)
  if (ctx.status === 'atur-pin') throw errorAuth(423, 'atur-pin')
  const { pin } = await bacaBodyValid(event, skema)

  const hasil = await verifikasiPin(ctx.sesi!, pin)
  if ('ok' in hasil) {
    ctx.sesi!.pinSejak = hasil.pinSejak
    const terbukaSampai = await geserKunci(event, ctx, true)
    return { ok: true, terbukaSampai }
  }
  if ('keluar' in hasil) {
    await clearUserSession(event)
    throw createError({ status: 401, message: pesanPinGagal(hasil), data: { kode: 'login' } })
  }
  throw createError({ status: 'terkunci' in hasil ? 429 : 400, message: pesanPinGagal(hasil) })
})
