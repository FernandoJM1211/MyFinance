// Tipe data yang dipertukarkan antara server dan browser.
import type { Jenis, Tipe } from '../utils/skema'

export interface Transaksi {
  id: string
  tanggal: string // YYYY-MM-DD (WIB)
  tipe: Tipe
  jenis: Jenis | null
  nominal: number // integer rupiah
  keterangan: string
  dibuatPada: string
  diubahPada: string | null
}

export interface Pengaturan {
  nama: string
  saldoAwal: number
  tanggalSaldoAwal: string
}

export type StatusAuth = 'anonim' | 'atur-pin' | 'terkunci' | 'terbuka'

export interface StatusAuthRespons {
  status: StatusAuth
  /** epoch ms; hanya bila terbuka */
  terbukaSampai?: number
  nama?: string
}

export interface RingkasanBeranda {
  saldo: number
  pengeluaranHariIni: number
  pemasukanHariIni: number
  terakhir: Transaksi[]
}

export interface DaftarTransaksiRespons {
  items: Transaksi[]
  total: number
  adaLagi: boolean
  /** Total per tanggal untuk semua tanggal yang muncul di `items` (dihitung dari seluruh hasil filter). */
  totalHarian: Record<string, { pemasukan: number; pengeluaran: number }>
}

export type KodePeriode = 'bulan-ini' | '3-bulan' | '12-bulan' | `bulan:${string}`

export interface Statistik {
  nilai: number
  sebelumnya: number
  /** Persen perubahan; null bila periode sebelumnya 0. */
  perubahan: number | null
}

export interface Dashboard {
  periode: {
    kode: KodePeriode
    label: string
    mulai: string
    akhir: string
    granularitas: 'hari' | 'bulan'
    mencakupHariIni: boolean
  }
  kosong: boolean
  kartu: {
    saldo: Statistik
    pemasukan: Statistik
    pengeluaran: Statistik
    arusKas: Statistik
    rasioTabungan: number | null
  }
  tren: { kunci: string; label: string; pemasukan: number; pengeluaran: number }[]
  komposisi: { jenis: Jenis; nominal: number; persen: number }[]
  perBulan: { bulan: string; label: string; total: number; aktif: boolean }[]
  saldoSeri: { kunci: string; label: string; saldo: number | null }[]
  rataRataHarian: number
  jumlahHari: number
  terbesar: Transaksi[]
}
