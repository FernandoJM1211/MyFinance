// Login email + password. Pesan error selalu generik.
// Batas percobaan & penguncian berlipat ada di server/utils/password.ts (K-26).
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { buatSid, simpanSesi } from '../../utils/auth'
import { verifikasiPasswordTerbatas } from '../../utils/password'
import { bacaBodyValid } from '../../utils/validasi'
import { getKeamanan } from '../../utils/sheets'

const skema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().max(128),
})

export default defineHandler(async (event) => {
  const body = await bacaBodyValid(event, skema)
  const hasil = await verifikasiPasswordTerbatas(body.email, body.password)
  if (typeof hasil === 'object') {
    throw createError({ status: 429, message: `Terlalu banyak percobaan. Coba lagi dalam ${hasil.terkunci} menit.` })
  }
  if (hasil === 'salah') throw createError({ status: 401, message: 'Email atau password salah' })

  const k = await getKeamanan(true)
  const now = Date.now()
  // Login password belum membuka aplikasi: PIN tetap wajib.
  await simpanSesi(event, { sv: k.session_version, sid: buatSid(), loginAt: now, unlockedUntil: 0, pinSejak: now })
  return { lanjut: k.pin_hash ? '/pin' : '/atur-pin' }
})
