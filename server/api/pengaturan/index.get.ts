import { defineHandler } from 'nuxt/server'
import { getKeamanan, getPengaturan } from '../../utils/sheets'

export default defineHandler(async () => {
  const [p, k] = await Promise.all([getPengaturan(), getKeamanan()])
  // Hanya email yang dikirim dari data keamanan (tanpa hash/token).
  return { ...p, email: k.email }
})
