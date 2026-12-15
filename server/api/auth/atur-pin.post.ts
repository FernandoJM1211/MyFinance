// Membuat PIN pertama kali (hanya bila PIN belum ada). Setelah berhasil, aplikasi langsung terbuka.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { pinLemah, skemaPin } from '#shared/utils/skema'
import { geserKunci, wajibLogin } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { ubahKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ pin: skemaPin, konfirmasi: z.string().max(12) })

export default defineHandler(async (event) => {
  const ctx = await wajibLogin(event)
  if (ctx.status !== 'atur-pin') throw createError({ status: 409, message: 'PIN sudah dibuat' })
  const { pin, konfirmasi } = await bacaBodyValid(event, skema)
  if (pin !== konfirmasi) throw createError({ status: 400, message: 'Konfirmasi PIN tidak sama' })
  if (pinLemah(pin)) throw createError({ status: 400, message: 'PIN terlalu mudah ditebak. Pilih kombinasi lain.' })

  const hash = await hashPassword(pin)
  const sudahAda = await ubahKeamanan((k) =>
    k.pin_hash ? { perubahan: {}, hasil: true } : { perubahan: { pin_hash: hash, pin_gagal: 0 }, hasil: false },
  )
  if (sudahAda) throw createError({ status: 409, message: 'PIN sudah dibuat' })

  const terbukaSampai = await geserKunci(event, ctx, true)
  return { ok: true, terbukaSampai }
})
