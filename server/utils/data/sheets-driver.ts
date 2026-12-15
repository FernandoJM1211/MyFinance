// Driver Google Sheets lewat REST API v4 + service account (JWT).
// Semua penulisan memakai valueInputOption=RAW agar teks tidak pernah dieksekusi sebagai formula.
import { JWT } from 'google-auth-library'
import type { DriverData, NilaiSel, UpdateBaris } from './driver'

const BASE = 'https://sheets.googleapis.com/v4/spreadsheets'

export interface KonfigSheets {
  email: string
  privateKey: string
  spreadsheetId: string
}

/** Private key dari env sering berisi `\n` literal dan/atau diapit tanda kutip. */
export function normalisasiPrivateKey(raw: string): string {
  let k = raw.trim()
  if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) k = k.slice(1, -1)
  return k.replace(/\\n/g, '\n')
}

function kolomHuruf(n: number): string {
  // 1 → A, 27 → AA
  let s = ''
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function rangeSheet(judul: string, a1?: string): string {
  const q = `'${judul.replace(/'/g, "''")}'`
  return a1 ? `${q}!${a1}` : q
}

export function buatDriverSheets(cfg: KonfigSheets): DriverData {
  const client = new JWT({
    email: cfg.email,
    key: normalisasiPrivateKey(cfg.privateKey),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })
  const id = encodeURIComponent(cfg.spreadsheetId)

  async function panggil<T>(url: string, method: 'GET' | 'POST' | 'PUT' = 'GET', data?: unknown): Promise<T> {
    try {
      const res = await client.request<T>({ url, method, data, timeout: 15_000, retry: true })
      return res.data
    } catch (err: unknown) {
      // Jangan log kredensial; cukup status & pesan dari Google.
      const e = err as { status?: number; response?: { status?: number; data?: { error?: { message?: string } } } }
      const status = e.response?.status ?? e.status
      const pesan = e.response?.data?.error?.message ?? (err instanceof Error ? err.message : String(err))
      console.error(`[sheets] ${method} gagal (${status ?? '?'}): ${pesan}`)
      throw new Error('Gagal mengakses Google Sheets', { cause: err })
    }
  }

  return {
    nama: 'sheets',

    async daftarSheet() {
      const r = await panggil<{ sheets?: { properties?: { title?: string } }[] }>(
        `${BASE}/${id}?fields=sheets.properties.title`,
      )
      return (r.sheets ?? []).map((s) => s.properties?.title ?? '').filter(Boolean)
    },

    async tambahSheet(judul) {
      await panggil(`${BASE}/${id}:batchUpdate`, 'POST', {
        requests: [{ addSheet: { properties: { title: judul } } }],
      })
    },

    async bacaSheet(judul) {
      const params = new URLSearchParams({
        valueRenderOption: 'UNFORMATTED_VALUE',
        dateTimeRenderOption: 'SERIAL_NUMBER',
        majorDimension: 'ROWS',
      })
      const r = await panggil<{ values?: NilaiSel[][] }>(
        `${BASE}/${id}/values/${encodeURIComponent(rangeSheet(judul))}?${params}`,
      )
      return r.values ?? []
    },

    async tambahBaris(judul, nilai) {
      const params = new URLSearchParams({ valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS' })
      await panggil(
        `${BASE}/${id}/values/${encodeURIComponent(rangeSheet(judul, 'A1'))}:append?${params}`,
        'POST',
        { majorDimension: 'ROWS', values: [nilai] },
      )
    },

    async ubahBaris(updates: UpdateBaris[]) {
      if (!updates.length) return
      await panggil(`${BASE}/${id}/values:batchUpdate`, 'POST', {
        valueInputOption: 'RAW',
        data: updates.map((u) => ({
          range: rangeSheet(u.sheet, `A${u.baris}:${kolomHuruf(Math.max(u.nilai.length, 1))}${u.baris}`),
          majorDimension: 'ROWS',
          values: [u.nilai],
        })),
      })
    },
  }
}
