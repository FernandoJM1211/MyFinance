// Minta tautan reset password. Respons SELALU sama agar tidak membocorkan email terdaftar.
// Token acak 32 byte; yang disimpan hanya hash-nya; berlaku 30 menit; maks. 3 email per jam.
import { randomBytes } from 'node:crypto'
import { defineHandler, getRequestURL, useRuntimeConfig } from 'nuxt/server'
import { z } from 'zod'
import { RESET_MAKS_PER_JAM, RESET_TOKEN_MS, hashToken, samaAman } from '../../utils/auth'
import { emailResetPassword, kirimEmail } from '../../utils/email'
import { bacaBodyValid } from '../../utils/validasi'
import { getKeamanan, ubahKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ email: z.string().trim().toLowerCase().max(254) })
const RESPON = { ok: true, pesan: 'Jika email terdaftar, tautan sudah dikirim. Periksa kotak masuk (dan folder spam).' }

export default defineHandler(async (event) => {
  const { email } = await bacaBodyValid(event, skema)
  const k = await getKeamanan(true)
  if (!k.email || !samaAman(email, k.email)) return RESPON

  const token = randomBytes(32).toString('base64url')
  const boleh = await ubahKeamanan((kk) => {
    const now = Date.now()
    const mulai = kk.reset_permintaan_mulai ? Date.parse(kk.reset_permintaan_mulai) : 0
    const jendelaBaru = !mulai || now - mulai > 60 * 60 * 1000
    const jumlah = jendelaBaru ? 0 : kk.reset_permintaan_jumlah
    if (jumlah >= RESET_MAKS_PER_JAM) return { perubahan: {}, hasil: false }
    return {
      perubahan: {
        reset_token_hash: hashToken(token),
        reset_token_kedaluwarsa: new Date(now + RESET_TOKEN_MS).toISOString(),
        reset_permintaan_jumlah: jumlah + 1,
        reset_permintaan_mulai: jendelaBaru ? new Date(now).toISOString() : kk.reset_permintaan_mulai,
      },
      hasil: true,
    }
  })
  if (!boleh) return RESPON

  const cfg = useRuntimeConfig()
  const base = (cfg.appUrl || getRequestURL(event).origin).replace(/\/+$/, '')
  const surel = emailResetPassword(`${base}/reset-password?token=${token}`)
  await kirimEmail({ ke: k.email, ...surel })
  return RESPON
})
