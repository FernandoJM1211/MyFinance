// "Kunci sekarang": kembali ke layar PIN tanpa logout.
import { defineHandler } from 'nuxt/server'
import { konteksAuth, simpanSesi } from '../../utils/auth'

export default defineHandler(async (event) => {
  const ctx = konteksAuth(event)
  await simpanSesi(event, { ...ctx.sesi!, unlockedUntil: 0 })
  return { ok: true }
})
