// Atur password baru dengan token reset. Token sekali pakai; semua sesi dicabut.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { skemaPassword } from '#shared/utils/skema'
import { hashToken, samaAman } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { ubahKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ token: z.string().min(20).max(200), password: skemaPassword })

export default defineHandler(async (event) => {
  const { token, password } = await bacaBodyValid(event, skema)
  const hashBaru = await hashPassword(password)
  const hashTkn = hashToken(token)

  const ok = await ubahKeamanan((k) => {
    const kedaluwarsa = k.reset_token_kedaluwarsa ? Date.parse(k.reset_token_kedaluwarsa) : 0
    const valid = !!k.reset_token_hash && samaAman(hashTkn, k.reset_token_hash) && kedaluwarsa > Date.now()
    if (!valid) return { perubahan: {}, hasil: false }
    return {
      perubahan: {
        password_hash: hashBaru,
        reset_token_hash: '',
        reset_token_kedaluwarsa: '',
        session_version: k.session_version + 1,
        login_gagal: 0,
        login_penguncian: 0,
        login_terkunci_sampai: '',
      },
      hasil: true,
    }
  })
  if (!ok) throw createError({ status: 400, message: 'Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru.' })

  await clearUserSession(event)
  return { ok: true }
})
