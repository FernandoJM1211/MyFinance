// Buka kunci dengan PIN. Hanya bisa setelah login password (sesi valid).
// 5x salah berturut-turut → session_version naik (semua perangkat keluar) → kembali ke login.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { BATAS_GAGAL_PIN, errorAuth, geserKunci, wajibLogin } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { verifikasiPin } from '../../utils/pin'

const skema = z.strictObject({ pin: z.string().max(12) })

export default defineHandler(async (event) => {
  const ctx = await wajibLogin(event)
  if (ctx.status === 'atur-pin') throw errorAuth(423, 'atur-pin')
  const { pin } = await bacaBodyValid(event, skema)

  const hasil = await verifikasiPin(pin)
  if (hasil === 'benar') {
    const terbukaSampai = await geserKunci(event, ctx, true)
    return { ok: true, terbukaSampai }
  }
  if (hasil === 'keluar') {
    await clearUserSession(event)
    throw createError({
      status: 401,
      message: `PIN salah ${BATAS_GAGAL_PIN} kali. Demi keamanan, silakan masuk lagi dengan password.`,
      data: { kode: 'login' },
    })
  }
  throw createError({ status: 400, message: `PIN salah. Sisa percobaan: ${hasil.sisa}` })
})
