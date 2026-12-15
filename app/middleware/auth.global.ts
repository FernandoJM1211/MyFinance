// Pengarah rute (UX saja). Keamanan tetap di server/middleware/02.auth.ts.
const HALAMAN_PUBLIK = new Set(['/login', '/lupa-password', '/reset-password', '/setup'])
const HALAMAN_KHUSUS: Record<string, 'terkunci' | 'atur-pin'> = { '/pin': 'terkunci', '/atur-pin': 'atur-pin' }

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  let st
  try {
    st = (await auth.pastikan()).status
  } catch {
    // Server tidak dapat dihubungi: biarkan halaman publik tetap tampil.
    if (HALAMAN_PUBLIK.has(to.path)) return
    st = 'anonim' as const
  }

  if (HALAMAN_PUBLIK.has(to.path)) {
    // Sudah masuk → tidak perlu ke halaman login lagi.
    if (to.path === '/login' && st !== 'anonim') return navigateTo(tujuanUntuk(st))
    return
  }

  const wajib = HALAMAN_KHUSUS[to.path]
  if (wajib) {
    if (st !== wajib) return navigateTo(tujuanUntuk(st))
    return
  }

  if (st !== 'terbuka') {
    // Setelah PIN benar, kembali ke halaman yang tadi dituju.
    if (st === 'terkunci') useState<string | null>('tujuan-setelah-pin').value = to.fullPath
    return navigateTo(tujuanUntuk(st))
  }
})
