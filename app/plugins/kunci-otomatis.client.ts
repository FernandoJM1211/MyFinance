// Kunci otomatis setelah 15 menit tidak aktif.
// - Server menggeser batas kunci setiap ada request API (sliding) dan mengirim `x-terbuka-sampai`.
// - Interaksi pengguna tanpa request API (scroll, ketik) di-"sentuh" ke server paling sering 1x/menit.
// - Saat batas lewat, pindah ke /pin.
const HALAMAN_TANPA_KUNCI = new Set(['/login', '/lupa-password', '/reset-password', '/setup', '/pin', '/atur-pin'])

export default defineNuxtPlugin(() => {
  const auth = useAuth()
  const router = useRouter()
  let terakhirSentuh = 0
  let sedangSentuh = false

  function cek() {
    const s = auth.status.value
    if (!s || s.status !== 'terbuka') return
    if ((s.terbukaSampai ?? 0) <= Date.now() && !HALAMAN_TANPA_KUNCI.has(router.currentRoute.value.path)) {
      auth.setStatus('terkunci')
      navigateTo('/pin')
    }
  }

  async function aktivitas() {
    const s = auth.status.value
    if (!s || s.status !== 'terbuka' || sedangSentuh) return
    const now = Date.now()
    if ((s.terbukaSampai ?? 0) <= now) return cek()
    if (now - terakhirSentuh < 60_000) return
    terakhirSentuh = now
    sedangSentuh = true
    try {
      const r = await auth.segarkan(true)
      if (r.status !== 'terbuka') cek()
    } catch {
      /* offline: abaikan */
    } finally {
      sedangSentuh = false
    }
  }

  setInterval(cek, 10_000)
  for (const ev of ['pointerdown', 'keydown', 'scroll'] as const) {
    window.addEventListener(ev, aktivitas, { passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') cek()
  })
})
