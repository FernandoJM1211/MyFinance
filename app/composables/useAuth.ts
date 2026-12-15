// Status sesi di browser (untuk UX/redirect). Keamanan sesungguhnya ada di server middleware.
import type { StatusAuth, StatusAuthRespons } from '#shared/types/model'

export function useAuth() {
  const status = useState<StatusAuthRespons | null>('auth-status', () => null)
  const diambilPada = useState<number>('auth-diambil', () => 0)

  async function segarkan(sentuh = false): Promise<StatusAuthRespons> {
    const r = await $fetch<StatusAuthRespons>('/api/auth/status', { query: sentuh ? { sentuh: 1 } : undefined })
    status.value = r
    diambilPada.value = Date.now()
    return r
  }

  /** Status yang masih segar dipakai ulang agar navigasi tidak selalu memanggil server. */
  async function pastikan(): Promise<StatusAuthRespons> {
    const s = status.value
    const segar = Date.now() - diambilPada.value < 60_000
    if (s && segar && s.status === 'terbuka' && (s.terbukaSampai ?? 0) > Date.now() + 5_000) return s
    return segarkan()
  }

  function setStatus(st: StatusAuth, extra: Partial<StatusAuthRespons> = {}) {
    status.value = { ...(status.value ?? {}), ...extra, status: st }
    diambilPada.value = Date.now()
  }

  function perbaruiTerbukaSampai(ms: number) {
    if (status.value?.status === 'terbuka' && ms > 0) status.value = { ...status.value, terbukaSampai: ms }
  }

  return { status, segarkan, pastikan, setStatus, perbaruiTerbukaSampai }
}

/** Ke halaman mana sebuah status harus diarahkan bila mengakses halaman terproteksi. */
export function tujuanUntuk(st: StatusAuth): string {
  if (st === 'anonim') return '/login'
  if (st === 'atur-pin') return '/atur-pin'
  if (st === 'terkunci') return '/pin'
  return '/'
}
