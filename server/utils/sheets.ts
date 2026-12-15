// Repository data — SATU-SATUNYA modul yang membaca/menulis penyimpanan.
// Endpoint tidak boleh memanggil driver secara langsung.
//
// Aturan (docs/04-database.md):
// - Baca berdasarkan NAMA header, bukan indeks kolom.
// - Edit/hapus mencari baris berdasarkan `id`, bukan nomor baris dari client.
// - Tulis dengan RAW (di driver) + teks diawali =,+,-,@ sudah ditolak oleh skema.
// - Cache singkat di memori, dibersihkan setiap ada penulisan.
import { randomUUID } from 'node:crypto'
import { useRuntimeConfig } from 'nuxt/server'
import type { DriverData, NilaiSel } from './data/driver'
import { buatDriverSheets } from './data/sheets-driver'
import { buatDriverLokal } from './data/lokal-driver'
import type { Pengaturan, Transaksi } from '#shared/types/model'
import { JENIS, TIPE, type Jenis, type Tipe } from '#shared/utils/skema'
import { hariIniWIB, sekarangIsoWIB, tanggalValid } from '#shared/utils/waktu'

// ---------------------------------------------------------------------------
// Definisi sheet
// ---------------------------------------------------------------------------
export const SHEET = {
  transaksi: 'transaksi',
  pengaturan: 'pengaturan',
  keamanan: 'keamanan',
  percobaan: 'percobaan',
} as const

export const HEADER_TRANSAKSI = [
  'id',
  'tanggal',
  'tipe',
  'jenis',
  'nominal',
  'keterangan',
  'dibuat_pada',
  'diubah_pada',
  'dihapus',
] as const
const HEADER_KV = ['key', 'value'] as const
const HEADER_PERCOBAAN = ['waktu', 'jenis', 'kunci'] as const

export interface Keamanan {
  email: string
  password_hash: string
  pin_hash: string
  session_version: number
  /** epoch ms: percobaan login di sheet `percobaan` sebelum waktu ini tidak dihitung lagi. */
  login_hitung_sejak: number
  login_terkunci_sampai: string
  login_penguncian: number
  /** epoch ms: percobaan PIN (global) sebelum waktu ini tidak dihitung lagi. */
  pin_hitung_sejak: number
  pin_terkunci_sampai: string
  pin_penguncian: number
  reset_token_hash: string
  reset_token_kedaluwarsa: string
  /** JSON {sid: kedaluwarsa epoch ms} — sesi yang sudah logout (dicabut di server). */
  sesi_dicabut: string
}

const KEAMANAN_DEFAULT: Keamanan = {
  email: '',
  password_hash: '',
  pin_hash: '',
  session_version: 1,
  login_hitung_sejak: 0,
  login_terkunci_sampai: '',
  login_penguncian: 0,
  pin_hitung_sejak: 0,
  pin_terkunci_sampai: '',
  pin_penguncian: 0,
  reset_token_hash: '',
  reset_token_kedaluwarsa: '',
  sesi_dicabut: '',
}
const KUNCI_ANGKA_KEAMANAN = new Set<keyof Keamanan>([
  'session_version',
  'login_hitung_sejak',
  'login_penguncian',
  'pin_hitung_sejak',
  'pin_penguncian',
])

// ---------------------------------------------------------------------------
// Driver, cache, kunci tulis
// ---------------------------------------------------------------------------
let driverAktif: DriverData | null = null

export function driver(): DriverData {
  if (driverAktif) return driverAktif
  const cfg = useRuntimeConfig()
  if (cfg.dataDriver === 'lokal') {
    driverAktif = buatDriverLokal()
    console.warn('[data] Memakai driver LOKAL (.data/myfinance-lokal.json). Jangan dipakai di produksi.')
  } else {
    if (!cfg.googleSaEmail || !cfg.googleSaPrivateKey || !cfg.spreadsheetId) {
      throw new Error('Konfigurasi Google Sheets belum lengkap (NUXT_GOOGLE_SA_*, NUXT_SPREADSHEET_ID)')
    }
    driverAktif = buatDriverSheets({
      email: cfg.googleSaEmail,
      privateKey: cfg.googleSaPrivateKey,
      spreadsheetId: cfg.spreadsheetId,
    })
  }
  return driverAktif
}

const TTL_MS: Record<string, number> = {
  [SHEET.transaksi]: 20_000,
  [SHEET.pengaturan]: 20_000,
  [SHEET.keamanan]: 5_000, // pendek: session_version harus cepat berlaku
}
const cache = new Map<string, { sampai: number; janji: Promise<Tabel> }>()

function hapusCache(sheet?: string) {
  if (sheet) cache.delete(sheet)
  else cache.clear()
}

// Semua penulisan diserialkan per instance agar counter & key-value tidak saling menimpa.
let antrianTulis: Promise<unknown> = Promise.resolve()
function kunciTulis<T>(fn: () => Promise<T>): Promise<T> {
  const jalan = antrianTulis.then(fn, fn)
  antrianTulis = jalan.catch(() => undefined)
  return jalan
}

// ---------------------------------------------------------------------------
// Tabel generik (per nama header)
// ---------------------------------------------------------------------------
interface BarisTabel {
  nomor: number // nomor baris di spreadsheet (1-based)
  data: Record<string, NilaiSel>
}
interface Tabel {
  header: string[]
  baris: BarisTabel[]
}

async function muatTabel(sheet: string): Promise<Tabel> {
  const grid = await driver().bacaSheet(sheet)
  const header = (grid[0] ?? []).map((h) => String(h ?? '').trim())
  const baris: BarisTabel[] = []
  for (let i = 1; i < grid.length; i++) {
    const r = grid[i] ?? []
    if (!r.some((v) => v !== '' && v !== null && v !== undefined)) continue // baris kosong
    const data: Record<string, NilaiSel> = {}
    header.forEach((h, j) => {
      if (h) data[h] = r[j] ?? ''
    })
    baris.push({ nomor: i + 1, data })
  }
  return { header, baris }
}

async function bacaTabel(sheet: string, segar = false): Promise<Tabel> {
  const now = Date.now()
  const c = cache.get(sheet)
  if (!segar && c && c.sampai > now) return c.janji
  const janji = muatTabel(sheet)
  cache.set(sheet, { sampai: now + (TTL_MS[sheet] ?? 10_000), janji })
  janji.catch(() => cache.delete(sheet))
  return janji
}

function keNilaiBaris(header: string[], rec: Record<string, NilaiSel>, lama?: Record<string, NilaiSel>): NilaiSel[] {
  return header.map((h) => (h in rec ? (rec[h] ?? '') : (lama?.[h] ?? '')))
}

// ---------------------------------------------------------------------------
// Normalisasi nilai mentah
// ---------------------------------------------------------------------------
function teks(v: NilaiSel | undefined): string {
  return v === null || v === undefined ? '' : String(v)
}

function angka(v: NilaiSel | undefined, cadangan = 0): number {
  if (v === '' || v === null || v === undefined) return cadangan
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d-]/g, ''))
  return Number.isFinite(n) ? Math.round(n) : cadangan
}

function bool(v: NilaiSel | undefined): boolean {
  return v === true || String(v).trim().toUpperCase() === 'TRUE'
}

/** Tanggal bisa berupa teks `YYYY-MM-DD` atau serial number (jika diketik manual di Sheets). */
function tanggalDari(v: NilaiSel | undefined): string {
  if (typeof v === 'number') {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86_400_000)
    return d.toISOString().slice(0, 10)
  }
  const s = teks(v).trim()
  if (tanggalValid(s)) return s
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s) // dd/mm/yyyy
  if (m) return `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`
  return s
}

function keTransaksi(d: Record<string, NilaiSel>): Transaksi | null {
  const id = teks(d.id).trim()
  const tipe = teks(d.tipe).trim().toLowerCase() as Tipe
  if (!id || !TIPE.includes(tipe)) return null // tipe lain (mis. `penyesuaian`) belum dipakai di v1
  const jenisRaw = teks(d.jenis).trim().toLowerCase()
  const jenis = (JENIS as readonly string[]).includes(jenisRaw) ? (jenisRaw as Jenis) : null
  return {
    id,
    tanggal: tanggalDari(d.tanggal),
    tipe,
    jenis: tipe === 'pengeluaran' ? jenis : null,
    nominal: Math.abs(angka(d.nominal)),
    keterangan: teks(d.keterangan),
    dibuatPada: teks(d.dibuat_pada),
    diubahPada: teks(d.diubah_pada) || null,
  }
}

// ---------------------------------------------------------------------------
// Setup sheet
// ---------------------------------------------------------------------------
/** Membuat 4 sheet + header bila belum ada. Kolom yang hilang ditambahkan di ujung kanan. */
export async function siapkanSheet(): Promise<void> {
  await kunciTulis(async () => {
    const d = driver()
    const ada = await d.daftarSheet()
    const defs: [string, readonly string[]][] = [
      [SHEET.transaksi, HEADER_TRANSAKSI],
      [SHEET.pengaturan, HEADER_KV],
      [SHEET.keamanan, HEADER_KV],
      [SHEET.percobaan, HEADER_PERCOBAAN],
    ]
    for (const [judul, header] of defs) {
      if (!ada.includes(judul)) await d.tambahSheet(judul)
      const grid = await d.bacaSheet(judul)
      const sekarang = (grid[0] ?? []).map((h) => String(h ?? '').trim())
      const kurang = header.filter((h) => !sekarang.includes(h))
      if (kurang.length) {
        const baru = [...sekarang, ...kurang]
        await d.ubahBaris([{ sheet: judul, baris: 1, nilai: baru }])
      }
    }
    hapusCache()
  })
}

// ---------------------------------------------------------------------------
// Transaksi
// ---------------------------------------------------------------------------
/** Semua transaksi yang tidak dihapus. */
export async function listTransaksi(): Promise<Transaksi[]> {
  const t = await bacaTabel(SHEET.transaksi)
  const hasil: Transaksi[] = []
  for (const b of t.baris) {
    if (bool(b.data.dihapus)) continue
    const tr = keTransaksi(b.data)
    if (tr) hasil.push(tr)
  }
  return hasil
}

export async function cariTransaksi(id: string): Promise<Transaksi | null> {
  return (await listTransaksi()).find((t) => t.id === id) ?? null
}

export interface DataTransaksi {
  tipe: Tipe
  jenis: Jenis | null
  nominal: number
  keterangan: string
  tanggal: string
}

export async function tambahTransaksi(input: DataTransaksi): Promise<Transaksi> {
  return kunciTulis(async () => {
    const t = await bacaTabel(SHEET.transaksi)
    const header = t.header.length ? t.header : [...HEADER_TRANSAKSI]
    const tr: Transaksi = {
      id: randomUUID(),
      tanggal: input.tanggal,
      tipe: input.tipe,
      jenis: input.tipe === 'pengeluaran' ? input.jenis : null,
      nominal: input.nominal,
      keterangan: input.keterangan,
      dibuatPada: sekarangIsoWIB(),
      diubahPada: null,
    }
    await driver().tambahBaris(
      SHEET.transaksi,
      keNilaiBaris(header, {
        id: tr.id,
        tanggal: tr.tanggal,
        tipe: tr.tipe,
        jenis: tr.jenis ?? '',
        nominal: tr.nominal,
        keterangan: tr.keterangan,
        dibuat_pada: tr.dibuatPada,
        diubah_pada: '',
        dihapus: false,
      }),
    )
    hapusCache(SHEET.transaksi)
    return tr
  })
}

async function barisTransaksi(id: string): Promise<{ tabel: Tabel; baris: BarisTabel } | null> {
  const tabel = await bacaTabel(SHEET.transaksi, true)
  const baris = tabel.baris.find((b) => teks(b.data.id).trim() === id && !bool(b.data.dihapus))
  return baris ? { tabel, baris } : null
}

export async function ubahTransaksi(id: string, input: DataTransaksi): Promise<Transaksi | null> {
  return kunciTulis(async () => {
    const hit = await barisTransaksi(id)
    if (!hit) return null
    const diubah = sekarangIsoWIB()
    const rec: Record<string, NilaiSel> = {
      tanggal: input.tanggal,
      tipe: input.tipe,
      jenis: input.tipe === 'pengeluaran' ? (input.jenis ?? '') : '',
      nominal: input.nominal,
      keterangan: input.keterangan,
      diubah_pada: diubah,
    }
    await driver().ubahBaris([
      { sheet: SHEET.transaksi, baris: hit.baris.nomor, nilai: keNilaiBaris(hit.tabel.header, rec, hit.baris.data) },
    ])
    hapusCache(SHEET.transaksi)
    return keTransaksi({ ...hit.baris.data, ...rec })
  })
}

/** Soft delete: kolom `dihapus` = TRUE. */
export async function hapusTransaksi(id: string): Promise<boolean> {
  return kunciTulis(async () => {
    const hit = await barisTransaksi(id)
    if (!hit) return false
    const rec = { dihapus: true, diubah_pada: sekarangIsoWIB() }
    await driver().ubahBaris([
      { sheet: SHEET.transaksi, baris: hit.baris.nomor, nilai: keNilaiBaris(hit.tabel.header, rec, hit.baris.data) },
    ])
    hapusCache(SHEET.transaksi)
    return true
  })
}

// ---------------------------------------------------------------------------
// Key-value (pengaturan & keamanan)
// ---------------------------------------------------------------------------
async function bacaKV(sheet: string, segar = false): Promise<Map<string, { nilai: NilaiSel; nomor: number }>> {
  const t = await bacaTabel(sheet, segar)
  const peta = new Map<string, { nilai: NilaiSel; nomor: number }>()
  for (const b of t.baris) {
    const k = teks(b.data.key).trim()
    if (k && !peta.has(k)) peta.set(k, { nilai: b.data.value ?? '', nomor: b.nomor })
  }
  return peta
}

async function tulisKV(sheet: string, nilai: Record<string, NilaiSel>): Promise<void> {
  const t = await bacaTabel(sheet, true)
  const header = t.header.length ? t.header : [...HEADER_KV]
  const peta = await bacaKV(sheet)
  const updates = []
  const baru: [string, NilaiSel][] = []
  for (const [k, v] of Object.entries(nilai)) {
    const ada = peta.get(k)
    if (ada) updates.push({ sheet, baris: ada.nomor, nilai: keNilaiBaris(header, { key: k, value: v }) })
    else baru.push([k, v])
  }
  await driver().ubahBaris(updates)
  for (const [k, v] of baru) await driver().tambahBaris(sheet, keNilaiBaris(header, { key: k, value: v }))
  hapusCache(sheet)
}

export async function getPengaturan(): Promise<Pengaturan> {
  const kv = await bacaKV(SHEET.pengaturan)
  const tsa = tanggalDari(kv.get('tanggal_saldo_awal')?.nilai)
  return {
    nama: teks(kv.get('nama')?.nilai).trim() || 'Pemilik',
    saldoAwal: angka(kv.get('saldo_awal')?.nilai),
    tanggalSaldoAwal: tanggalValid(tsa) ? tsa : hariIniWIB(),
  }
}

export async function setPengaturan(p: Partial<Pengaturan>): Promise<void> {
  const rec: Record<string, NilaiSel> = {}
  if (p.nama !== undefined) rec.nama = p.nama
  if (p.saldoAwal !== undefined) rec.saldo_awal = p.saldoAwal
  if (p.tanggalSaldoAwal !== undefined) rec.tanggal_saldo_awal = p.tanggalSaldoAwal
  await kunciTulis(() => tulisKV(SHEET.pengaturan, rec))
}

/** Data keamanan — HANYA untuk server. Jangan pernah dikirim ke browser. */
export async function getKeamanan(segar = false): Promise<Keamanan> {
  const kv = await bacaKV(SHEET.keamanan, segar)
  const hasil = { ...KEAMANAN_DEFAULT }
  for (const k of Object.keys(KEAMANAN_DEFAULT) as (keyof Keamanan)[]) {
    const v = kv.get(k)?.nilai
    if (v === undefined) continue
    if (KUNCI_ANGKA_KEAMANAN.has(k)) (hasil as Record<string, unknown>)[k] = angka(v, KEAMANAN_DEFAULT[k] as number)
    else (hasil as Record<string, unknown>)[k] = teks(v)
  }
  hasil.email = hasil.email.trim().toLowerCase()
  return hasil
}

export async function setKeamanan(p: Partial<Keamanan>): Promise<void> {
  await kunciTulis(() => tulisKV(SHEET.keamanan, p as Record<string, NilaiSel>))
}

/**
 * Baca-ubah-tulis keamanan secara atomik (per instance), mis. untuk menaikkan counter.
 * `fn` menerima data segar dan mengembalikan perubahan.
 */
export async function ubahKeamanan<T>(fn: (k: Keamanan) => { perubahan: Partial<Keamanan>; hasil: T }): Promise<T> {
  return kunciTulis(async () => {
    const k = await getKeamanan(true)
    const { perubahan, hasil } = fn(k)
    if (Object.keys(perubahan).length) await tulisKV(SHEET.keamanan, perubahan as Record<string, NilaiSel>)
    return hasil
  })
}

// ---------------------------------------------------------------------------
// Log percobaan (login, PIN, reset, setup) — K-26
// ---------------------------------------------------------------------------
// Setiap percobaan DITAMBAHKAN sebagai baris baru SEBELUM tebakan diperiksa. Append di Google Sheets
// tidak saling menimpa antar-instance serverless, jadi bila N permintaan datang bersamaan, hanya yang
// barisnya termasuk N pertama yang melihat jumlah <= batas. Counter baca-ubah-tulis tidak bisa menjamin ini.
export type JenisPercobaan = 'login' | 'pin' | 'reset' | 'setup'

let sheetPercobaanSiap: Promise<void> | null = null
function pastikanSheetPercobaan(): Promise<void> {
  sheetPercobaanSiap ??= (async () => {
    const d = driver()
    if ((await d.daftarSheet()).includes(SHEET.percobaan)) return
    try {
      await d.tambahSheet(SHEET.percobaan)
    } catch (err) {
      // Instance lain mungkin baru saja membuatnya.
      if (!(await d.daftarSheet()).includes(SHEET.percobaan)) throw err
      return
    }
    await d.ubahBaris([{ sheet: SHEET.percobaan, baris: 1, nilai: [...HEADER_PERCOBAAN] }])
  })().catch((err) => {
    sheetPercobaanSiap = null
    throw err
  })
  return sheetPercobaanSiap
}

/** Catat satu percobaan. `kunci` opsional (mis. id sesi untuk PIN). */
export async function catatPercobaan(jenis: JenisPercobaan, kunci = ''): Promise<void> {
  await pastikanSheetPercobaan()
  await driver().tambahBaris(SHEET.percobaan, [Date.now(), jenis, kunci])
}

/** Percobaan berjenis `jenis` dengan waktu >= `sejak` (dibaca segar, tanpa cache). */
export async function daftarPercobaan(jenis: JenisPercobaan, sejak: number): Promise<{ waktu: number; kunci: string }[]> {
  await pastikanSheetPercobaan()
  const t = await muatTabel(SHEET.percobaan)
  const hasil: { waktu: number; kunci: string }[] = []
  for (const b of t.baris) {
    if (teks(b.data.jenis) !== jenis) continue
    const waktu = angka(b.data.waktu)
    if (waktu >= sejak) hasil.push({ waktu, kunci: teks(b.data.kunci) })
  }
  return hasil
}
