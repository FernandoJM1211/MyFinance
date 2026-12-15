// Penjaga semua rute /api/*: wajib sesi valid DAN status terbuka (PIN), kecuali daftar publik.
// Middleware rute di browser hanya untuk UX; keamanan sebenarnya ada di sini.
import { defineHandler } from 'nuxt/server'
import { bacaStatusAuth, errorAuth, geserKunci } from '../utils/auth'

/** Bisa diakses tanpa sesi. Endpoint ini menangani sendiri pemeriksaannya. */
const PUBLIK = new Set([
  '/api/auth/status',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/lupa-password',
  '/api/auth/reset-password',
  '/api/auth/pin',
  '/api/auth/atur-pin',
  '/api/setup',
])

export default defineHandler(async (event) => {
  const path = event.url.pathname.replace(/\/+$/, '')
  if (!path.startsWith('/api/')) return
  if (PUBLIK.has(path)) return

  const ctx = await bacaStatusAuth(event)
  if (ctx.status === 'anonim') throw errorAuth(401, 'login')
  if (ctx.status === 'atur-pin') throw errorAuth(423, 'atur-pin')
  if (ctx.status === 'terkunci') throw errorAuth(423, 'pin')

  // Aktivitas → geser batas kunci otomatis 15 menit.
  const sampai = await geserKunci(event, ctx)
  event.res.headers.set('x-terbuka-sampai', String(sampai))
  ;(event.context as { auth?: typeof ctx }).auth = ctx
})
