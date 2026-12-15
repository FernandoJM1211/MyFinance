// Format tampilan. Uang selalu integer rupiah; format hanya untuk ditampilkan.
import { hariDalamMinggu } from './waktu'

const angkaID = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
export const BULAN_PANJANG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]
export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

/** `1250000` → `1.250.000` */
export function formatAngka(n: number): string {
  return angkaID.format(Math.round(n))
}

/** `1250000` → `Rp 1.250.000`; negatif → `-Rp 1.250.000` */
export function formatRupiah(n: number): string {
  const s = `Rp ${formatAngka(Math.abs(n))}`
  return n < 0 ? `-${s}` : s
}

/** Dengan tanda: `+Rp 50.000` / `-Rp 50.000`. */
export function formatRupiahBertanda(n: number): string {
  return n < 0 ? `-Rp ${formatAngka(-n)}` : `+Rp ${formatAngka(n)}`
}

function desimalID(n: number, digit: number): string {
  return n.toLocaleString('id-ID', { maximumFractionDigits: digit, minimumFractionDigits: 0 })
}

/** Ringkas untuk grafik/kartu sempit: `Rp 1,25 jt`, `Rp 450 rb`, `Rp 2,1 M`. */
export function formatRupiahRingkas(n: number, denganRp = true): string {
  const abs = Math.abs(n)
  let s: string
  if (abs >= 1e12) s = `${desimalID(abs / 1e12, 2)} T`
  else if (abs >= 1e9) s = `${desimalID(abs / 1e9, 2)} M`
  else if (abs >= 1e6) s = `${desimalID(abs / 1e6, 2)} jt`
  else if (abs >= 1e3) s = `${desimalID(abs / 1e3, 1)} rb`
  else s = formatAngka(abs)
  s = denganRp ? `Rp ${s}` : s
  return n < 0 ? `-${s}` : s
}

/** `8.42` → `+8,4%` */
export function formatPersen(n: number, bertanda = true): string {
  const s = `${desimalID(Math.abs(n), 1)}%`
  if (!bertanda) return n < 0 ? `-${s}` : s
  return n > 0 ? `+${s}` : n < 0 ? `-${s}` : s
}

/** `2026-12-14` → `14 Des 2026` */
export function formatTanggal(tanggal: string): string {
  const [y, m, d] = tanggal.split('-')
  return `${Number(d)} ${BULAN_PENDEK[Number(m) - 1]} ${y}`
}

/** `2026-12-14` → `Senin, 14 Desember 2026` */
export function formatTanggalPanjang(tanggal: string): string {
  const [y, m, d] = tanggal.split('-')
  return `${NAMA_HARI[hariDalamMinggu(tanggal)]}, ${Number(d)} ${BULAN_PANJANG[Number(m) - 1]} ${y}`
}

/** `2026-12` → `Desember 2026` */
export function formatBulan(bulan: string, pendek = false): string {
  const [y, m] = bulan.split('-')
  return `${(pendek ? BULAN_PENDEK : BULAN_PANJANG)[Number(m) - 1]} ${y}`
}

/** `2026-12` → `Des` */
export function labelBulan(bulan: string): string {
  return BULAN_PENDEK[Number(bulan.slice(5, 7)) - 1] ?? bulan
}
