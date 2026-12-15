import type { Transaksi } from '#shared/types/model'

/** Terbaru dulu: tanggal transaksi, lalu waktu dibuat. */
export function urutkanTerbaru(trx: Transaksi[]): Transaksi[] {
  return [...trx].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.dibuatPada.localeCompare(a.dibuatPada))
}
