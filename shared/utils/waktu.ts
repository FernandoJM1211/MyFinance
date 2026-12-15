// Utilitas tanggal. Semua tanggal transaksi berupa string `YYYY-MM-DD` dalam WIB (Asia/Jakarta).
// Aritmetika tanggal memakai Date UTC agar tidak terpengaruh zona waktu perangkat.

export const ZONA_WAKTU = 'Asia/Jakarta'
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000 // WIB tidak mengenal daylight saving

export const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/
export const POLA_BULAN = /^\d{4}-\d{2}$/

/** Tanggal hari ini di WIB, format `YYYY-MM-DD`. */
export function hariIniWIB(now: Date = new Date()): string {
  return new Date(now.getTime() + OFFSET_WIB_MS).toISOString().slice(0, 10)
}

/** Waktu sekarang sebagai ISO dengan offset WIB, mis. `2026-12-14T13:30:00+07:00`. */
export function sekarangIsoWIB(now: Date = new Date()): string {
  return new Date(now.getTime() + OFFSET_WIB_MS).toISOString().slice(0, 19) + '+07:00'
}

/** `YYYY-MM` dari tanggal `YYYY-MM-DD`. */
export function bulanDari(tanggal: string): string {
  return tanggal.slice(0, 7)
}

export function tanggalValid(s: string): boolean {
  if (!POLA_TANGGAL.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export function bulanValid(s: string): boolean {
  if (!POLA_BULAN.test(s)) return false
  const m = Number(s.slice(5, 7))
  return m >= 1 && m <= 12
}

function keDate(tanggal: string): Date {
  return new Date(`${tanggal}T00:00:00Z`)
}

function dariDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function tambahHari(tanggal: string, n: number): string {
  const d = keDate(tanggal)
  d.setUTCDate(d.getUTCDate() + n)
  return dariDate(d)
}

/** Geser bulan `YYYY-MM` sebanyak n (boleh negatif). */
export function tambahBulan(bulan: string, n: number): string {
  const y = Number(bulan.slice(0, 4))
  const m = Number(bulan.slice(5, 7)) - 1 + n
  const d = new Date(Date.UTC(y, m, 1))
  return d.toISOString().slice(0, 7)
}

export function awalBulan(bulan: string): string {
  return `${bulan}-01`
}

export function akhirBulan(bulan: string): string {
  return tambahHari(awalBulan(tambahBulan(bulan, 1)), -1)
}

/** Selisih hari (b - a), keduanya `YYYY-MM-DD`. */
export function selisihHari(a: string, b: string): number {
  return Math.round((keDate(b).getTime() - keDate(a).getTime()) / 86_400_000)
}

/** Daftar tanggal dari `mulai` s.d. `akhir` (inklusif). */
export function daftarHari(mulai: string, akhir: string): string[] {
  const hasil: string[] = []
  for (let t = mulai; t <= akhir; t = tambahHari(t, 1)) hasil.push(t)
  return hasil
}

/** Daftar bulan dari `mulai` s.d. `akhir` (inklusif), format `YYYY-MM`. */
export function daftarBulan(mulai: string, akhir: string): string[] {
  const hasil: string[] = []
  for (let b = mulai; b <= akhir; b = tambahBulan(b, 1)) hasil.push(b)
  return hasil
}

/** 0 = Minggu … 6 = Sabtu. */
export function hariDalamMinggu(tanggal: string): number {
  return keDate(tanggal).getUTCDay()
}
