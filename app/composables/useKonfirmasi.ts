// Dialog konfirmasi berbasis Promise: `if (await konfirmasi({...})) { ... }`
export interface OpsiKonfirmasi {
  judul: string
  pesan?: string
  teksYa?: string
  teksBatal?: string
  bahaya?: boolean
}

interface StateKonfirmasi extends OpsiKonfirmasi {
  buka: boolean
}

let penyelesai: ((v: boolean) => void) | null = null

export function useKonfirmasi() {
  const state = useState<StateKonfirmasi>('konfirmasi', () => ({ buka: false, judul: '' }))

  function konfirmasi(opsi: OpsiKonfirmasi): Promise<boolean> {
    penyelesai?.(false)
    state.value = { ...opsi, buka: true }
    return new Promise((resolve) => (penyelesai = resolve))
  }
  function jawab(v: boolean) {
    state.value = { ...state.value, buka: false }
    penyelesai?.(v)
    penyelesai = null
  }
  return { state, konfirmasi, jawab }
}
