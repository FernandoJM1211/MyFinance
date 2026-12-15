// Atur password baru dengan token reset. Token sekali pakai; semua sesi dicabut.
// Token diperiksa DULU sebelum hashing (scrypt) agar permintaan acak tidak membebani server (K-26),
// lalu diperiksa ulang secara atomik saat menulis.
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { skemaPassword } from '#shared/utils/skema'
import { hashToken, samaAman } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { getKeamanan, ubahKeamanan, type Keamanan } from '../../utils/sheets'

const skema = z.strictObject({ token: z.string().min(20).max(200), password: skemaPassword })
const TIDAK_VALID = 'Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru.'

function tokenValid(k: Keamanan, hashTkn: string): boolean {
  const kedaluwarsa = k.reset_token_kedaluwarsa ? Date.parse(k.reset_token_kedaluwarsa) : 0
  return !!k.reset_token_hash && samaAman(hashTkn, k.reset_token_hash) && kedaluwarsa > Date.now()
}

export default defineHandler(async (event) => {
  const { token, password } = await bacaBodyValid(event, skema)
  const hashTkn = hashToken(token)
  if (!tokenValid(await getKeamanan(true), hashTkn)) throw createError({ status: 400, message: TIDAK_VALID })

  const hashBaru = await hashPassword(password)
  const ok = await ubahKeamanan((k) => {
    if (!tokenValid(k, hashTkn)) return { perubahan: {}, hasil: false }
    return {
      perubahan: {
        password_hash: hashBaru,
        reset_token_hash: '',
        reset_token_kedaluwarsa: '',
        session_version: k.session_version + 1,
        login_hitung_sejak: Date.now(),
        login_penguncian: 0,
        login_terkunci_sampai: '',
      },
      hasil: true,
    }
  })
  if (!ok) throw createError({ status: 400, message: TIDAK_VALID })

  await clearUserSession(event)
  return { ok: true }
})
