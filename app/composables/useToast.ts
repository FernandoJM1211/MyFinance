export interface Toast {
  id: number
  pesan: string
  jenis: 'sukses' | 'error' | 'info'
}

let nomor = 0

export function useToast() {
  const daftar = useState<Toast[]>('toast', () => [])

  function tampil(pesan: string, jenis: Toast['jenis'] = 'sukses', durasi = 2600) {
    const id = ++nomor
    daftar.value = [...daftar.value.slice(-2), { id, pesan, jenis }]
    setTimeout(() => tutup(id), durasi)
  }
  function tutup(id: number) {
    daftar.value = daftar.value.filter((t) => t.id !== id)
  }
  return {
    daftar,
    tutup,
    sukses: (p: string) => tampil(p, 'sukses'),
    error: (p: string) => tampil(p, 'error', 4200),
    info: (p: string) => tampil(p, 'info'),
  }
}
