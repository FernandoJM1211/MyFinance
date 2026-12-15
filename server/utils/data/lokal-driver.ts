// Driver file JSON lokal — HANYA untuk development/uji tanpa kredensial Google.
// Meniru perilaku Google Sheets secukupnya (grid 2D per sheet). Ditolak saat berjalan di Vercel.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { DriverData, NilaiSel } from './driver'

type Isi = Record<string, NilaiSel[][]>

export function buatDriverLokal(path = resolve(process.cwd(), '.data/myfinance-lokal.json')): DriverData {
  if (process.env.VERCEL) {
    throw new Error('Driver data lokal tidak boleh dipakai di Vercel. Set NUXT_DATA_DRIVER=sheets.')
  }

  function baca(): Isi {
    if (!existsSync(path)) return {}
    return JSON.parse(readFileSync(path, 'utf8')) as Isi
  }
  function tulis(isi: Isi) {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, JSON.stringify(isi, null, 1))
  }

  return {
    nama: 'lokal',
    async daftarSheet() {
      return Object.keys(baca())
    },
    async tambahSheet(judul) {
      const isi = baca()
      isi[judul] ??= []
      tulis(isi)
    },
    async bacaSheet(judul) {
      const isi = baca()
      // Google memangkas sel kosong di ujung baris; ditiru agar perilaku sama.
      return (isi[judul] ?? []).map((r) => {
        const salin = [...r]
        while (salin.length && (salin[salin.length - 1] === '' || salin[salin.length - 1] === null)) salin.pop()
        return salin
      })
    },
    async tambahBaris(judul, nilai) {
      const isi = baca()
      const grid = (isi[judul] ??= [])
      grid.push([...nilai])
      tulis(isi)
    },
    async ubahBaris(updates) {
      const isi = baca()
      for (const u of updates) {
        const grid = (isi[u.sheet] ??= [])
        while (grid.length < u.baris) grid.push([])
        grid[u.baris - 1] = [...u.nilai]
      }
      tulis(isi)
    },
  }
}
