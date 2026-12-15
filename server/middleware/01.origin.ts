// Proteksi CSRF: request yang mengubah data ke /api wajib berasal dari origin yang sama.
// (Pelengkap cookie sameSite=lax.) docs/blueprint/04-auth-security.md
import { createError, defineHandler, getRequestHeader, getRequestHost, useRuntimeConfig } from 'nuxt/server'

const METODE_UBAH = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export default defineHandler((event) => {
  if (!event.url.pathname.startsWith('/api/')) return
  if (!METODE_UBAH.has(event.req.method.toUpperCase())) return

  const diizinkan = new Set<string>()
  const host = getRequestHost(event)
  if (host) diizinkan.add(host.toLowerCase())
  const appUrl = useRuntimeConfig().appUrl
  if (appUrl) {
    try {
      diizinkan.add(new URL(appUrl).host.toLowerCase())
    } catch {
      /* abaikan appUrl tidak valid */
    }
  }

  const origin = getRequestHeader(event, 'origin')
  let hostOrigin = ''
  if (origin) {
    try {
      hostOrigin = new URL(origin).host.toLowerCase()
    } catch {
      hostOrigin = ''
    }
  } else if (getRequestHeader(event, 'sec-fetch-site') === 'same-origin') {
    return
  }

  if (!hostOrigin || !diizinkan.has(hostOrigin)) {
    throw createError({ status: 403, message: 'Permintaan ditolak' })
  }
})
