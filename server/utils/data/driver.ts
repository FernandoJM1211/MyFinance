// Antarmuka penyimpanan tingkat rendah (grid 2D per sheet).
// Ada dua implementasi: Google Sheets (produksi) dan file JSON lokal (khusus development).
// Logika tabel (baca per nama header, cari baris per id) ada di ./tabel.ts dan dipakai keduanya.

export type NilaiSel = string | number | boolean | null

export interface UpdateBaris {
  sheet: string
  /** Nomor baris 1-based seperti di spreadsheet (baris 1 = header). */
  baris: number
  /** Nilai mulai kolom A. */
  nilai: NilaiSel[]
}

export interface DriverData {
  readonly nama: 'sheets' | 'lokal'
  daftarSheet(): Promise<string[]>
  tambahSheet(judul: string): Promise<void>
  /** Seluruh isi sheet (baris 1 = header). Nilai mentah (tanpa format). */
  bacaSheet(judul: string): Promise<NilaiSel[][]>
  tambahBaris(judul: string, nilai: NilaiSel[]): Promise<void>
  ubahBaris(updates: UpdateBaris[]): Promise<void>
}
