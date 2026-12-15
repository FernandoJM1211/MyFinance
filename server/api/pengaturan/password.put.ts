// Ganti password (wajib password lama). Semua sesi LAIN otomatis keluar; perangkat ini tetap masuk.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { skemaPassword } from '#shared/utils/skema'
import { konteksAuth, simpanSesi } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { getKeamanan, ubahKeamanan } from '../../utils/sheets'

const skema = z.strictObject({
  passwordLama: z.string().max(128),
  passwordBaru: skemaPassword,
  konfirmasi: z.string().max(128),
})

export default defineHandler(async (event) => {
  const ctx = konteksAuth(event)
  const { passwordLama, passwordBaru, konfirmasi } = await bacaBodyValid(event, skema)
  if (passwordBaru !== konfirmasi) throw createError({ status: 400, message: 'Konfirmasi password baru tidak sama' })
  if (passwordBaru === passwordLama) {
    throw createError({ status: 400, message: 'Password baru harus berbeda dari password lama' })
  }

  const k = await getKeamanan(true)
  if (!(await verifyPassword(k.password_hash, passwordLama))) {
    throw createError({ status: 400, message: 'Password lama salah' })
  }

  const hashBaru = await hashPassword(passwordBaru)
  const sv = await ubahKeamanan((kk) => ({
    perubahan: { password_hash: hashBaru, session_version: kk.session_version + 1 },
    hasil: kk.session_version + 1,
  }))
  // Perangkat ini tetap masuk dengan versi sesi baru (batas 7 hari tetap dari login awal).
  await simpanSesi(event, { ...ctx.sesi!, sv })
  return { ok: true }
})
