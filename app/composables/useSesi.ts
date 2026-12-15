// Kunci & logout dari browser. Status lokal hanya diubah SETELAH server mengonfirmasi (K-26):
// bila request gagal, pengguna tetap di halaman dan diberi tahu — layar tidak boleh terlihat
// terkunci/keluar padahal sesi di server masih terbuka.
function statusDari(err: unknown): number {
  const e = err as { statusCode?: number; status?: number }
  return e?.statusCode ?? e?.status ?? 0
}

export function useSesi() {
  const auth = useAuth()

  async function kunci(): Promise<boolean> {
    try {
      await $fetch('/api/auth/kunci', { method: 'POST' })
    } catch (err) {
      // 401/423 berarti server memang sudah tidak terbuka → aman lanjut ke layar PIN/login.
      const s = statusDari(err)
      if (s !== 401 && s !== 423) {
        useToast().error(`Gagal mengunci: ${pesanError(err)}`)
        return false
      }
    }
    auth.setStatus('terkunci')
    await navigateTo('/pin')
    return true
  }

  async function logout(): Promise<boolean> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch (err) {
      useToast().error(`Gagal keluar: ${pesanError(err)} Coba lagi.`)
      return false
    }
    auth.setStatus('anonim')
    await navigateTo('/login')
    return true
  }

  return { kunci, logout }
}
