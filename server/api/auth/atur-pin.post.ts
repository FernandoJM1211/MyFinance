// Membuat PIN pertama kali (hanya bila PIN belum ada). Wajib memasukkan password akun lagi,
// supaya sesi lama yang kebetulan masih hidup saat PIN dikosongkan tidak bisa mengambil alih PIN (K-26).
// Setelah berhasil, aplikasi langsung terbuka.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { pinLemah, skemaPin } from '#shared/utils/skema'
import { geserKunci, wajibLogin } from '../../utils/auth'
import { verifikasiPasswordTerbatas } from '../../utils/password'
import { bacaBodyValid } from '../../utils/validasi'
import { ubahKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ password: z.string().max(128), pin: skemaPin, konfirmasi: z.string().max(12) })

export default defineHandler(async (event) => {
  const ctx = await wajibLogin(event)
  if (ctx.status !== 'atur-pin') throw createError({ status: 409, message: 'PIN sudah dibuat' })
  const { password, pin, konfirmasi } = await bacaBodyValid(event, skema)
  if (pin !== konfirmasi) throw createError({ status: 400, message: 'Konfirmasi PIN tidak sama' })
  if (pinLemah(pin)) throw createError({ status: 400, message: 'PIN terlalu mudah ditebak. Pilih kombinasi lain.' })

  const cek = await verifikasiPasswordTerbatas(null, password)
  if (typeof cek === 'object') {
    throw createError({ status: 429, message: `Terlalu banyak percobaan. Coba lagi dalam ${cek.terkunci} menit.` })
  }
  if (cek === 'salah') throw createError({ status: 400, message: 'Password salah' })

  const hash = await hashPassword(pin)
  const sudahAda = await ubahKeamanan((k) =>
    k.pin_hash ? { perubahan: {}, hasil: true } : { perubahan: { pin_hash: hash }, hasil: false },
  )
  if (sudahAda) throw createError({ status: 409, message: 'PIN sudah dibuat' })

  const terbukaSampai = await geserKunci(event, ctx, true)
  return { ok: true, terbukaSampai }
})
