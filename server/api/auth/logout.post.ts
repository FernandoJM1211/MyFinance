// Logout perangkat ini (hapus cookie sesi).
import { defineHandler } from 'nuxt/server'

export default defineHandler(async (event) => {
  await clearUserSession(event)
  return { ok: true }
})
