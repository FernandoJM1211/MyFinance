// Minta tautan reset password. Respons SELALU sama — isi DAN waktunya — agar tidak membocorkan
// email terdaftar (K-26). Token acak 32 byte; yang disimpan hanya hash-nya; berlaku 30 menit;
// maks. 3 email per jam (dihitung di sheet `percobaan`, aman antar-instance).
import { randomBytes } from 'node:crypto'
import { defineHandler, getRequestURL, useRuntimeConfig } from 'nuxt/server'
import { z } from 'zod'
import { RESET_MAKS_PER_JAM, RESET_TOKEN_MS, hashToken, samaAman } from '../../utils/auth'
import { emailResetPassword, kirimEmail } from '../../utils/email'
import { bacaBodyValid } from '../../utils/validasi'
import { catatPercobaan, daftarPercobaan, getKeamanan, setKeamanan } from '../../utils/sheets'

const skema = z.strictObject({ email: z.string().trim().toLowerCase().max(254) })
const RESPON = { ok: true, pesan: 'Jika email terdaftar, tautan sudah dikirim. Periksa kotak masuk (dan folder spam).' }
/** Semua respons ditahan minimal selama ini, supaya email terdaftar/tidak sama lamanya. */
const WAKTU_RESPON_MIN_MS = 4000

export default defineHandler(async (event) => {
  const { email } = await bacaBodyValid(event, skema)
  const mulai = Date.now()
  try {
    await prosesPermintaan(event, email)
  } catch (err) {
    console.error('[lupa-password] Gagal:', err instanceof Error ? err.message : err)
  }
  const sisa = WAKTU_RESPON_MIN_MS - (Date.now() - mulai)
  if (sisa > 0) await new Promise((r) => setTimeout(r, sisa))
  return RESPON
})

async function prosesPermintaan(event: Parameters<typeof getRequestURL>[0], email: string): Promise<void> {
  const k = await getKeamanan(true)
  if (!k.email || !samaAman(email, k.email)) return

  // Tautan hanya dibuat dari NUXT_APP_URL di produksi (bukan dari header Host yang bisa dipalsukan).
  const cfg = useRuntimeConfig()
  const base = (cfg.appUrl || (import.meta.dev ? getRequestURL(event).origin : '')).replace(/\/+$/, '')
  if (!base) {
    console.error('[lupa-password] NUXT_APP_URL belum diisi — email reset tidak dikirim.')
    return
  }

  await catatPercobaan('reset')
  if ((await daftarPercobaan('reset', Date.now() - 60 * 60 * 1000)).length > RESET_MAKS_PER_JAM) return

  const token = randomBytes(32).toString('base64url')
  await setKeamanan({
    reset_token_hash: hashToken(token),
    reset_token_kedaluwarsa: new Date(Date.now() + RESET_TOKEN_MS).toISOString(),
  })
  await kirimEmail({ ke: k.email, ...emailResetPassword(`${base}/reset-password?token=${token}`) })
}
