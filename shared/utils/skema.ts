// Skema validasi bersama (dipakai form di browser DAN divalidasi ulang di server).
import { z } from 'zod'
import { tanggalValid, bulanValid } from './waktu'

export const TIPE = ['pemasukan', 'pengeluaran'] as const
export const JENIS = ['primer', 'sekunder', 'tersier'] as const
export type Tipe = (typeof TIPE)[number]
export type Jenis = (typeof JENIS)[number]

export const LABEL_JENIS: Record<Jenis, string> = {
  primer: 'Primer',
  sekunder: 'Sekunder',
  tersier: 'Tersier',
}
export const LABEL_TIPE: Record<Tipe, string> = {
  pemasukan: 'Pemasukan',
  pengeluaran: 'Pengeluaran',
}

export const NOMINAL_MAKS = 1_000_000_000_000
export const KETERANGAN_MAKS = 100
export const PASSWORD_MIN = 10

/** Awalan yang bisa dianggap formula oleh spreadsheet. */
export const POLA_AWALAN_FORMULA = /^[=+\-@]/
const PESAN_FORMULA = 'Tidak boleh diawali tanda =, +, - atau @'

export const skemaTanggal = z
  .string({ error: 'Tanggal wajib diisi' })
  .refine(tanggalValid, 'Format tanggal tidak valid')
  .refine((t) => t >= '2000-01-01', 'Tanggal terlalu lama')

export const skemaBulan = z.string().refine(bulanValid, 'Format bulan tidak valid')

export const skemaNominal = z
  .number({ error: 'Nominal wajib diisi' })
  .int('Nominal harus bilangan bulat')
  .positive('Nominal harus lebih dari 0')
  .max(NOMINAL_MAKS, 'Nominal terlalu besar')

export const skemaKeterangan = z
  .string()
  .trim()
  .max(KETERANGAN_MAKS, `Keterangan maksimal ${KETERANGAN_MAKS} karakter`)
  .refine((s) => !POLA_AWALAN_FORMULA.test(s), `Keterangan: ${PESAN_FORMULA.toLowerCase()}`)

/** Input tambah/ubah transaksi. `jenis` wajib untuk pengeluaran dan harus kosong untuk pemasukan. */
export const skemaTransaksiInput = z
  .strictObject({
    tipe: z.enum(TIPE, { error: 'Tipe tidak valid' }),
    jenis: z.enum(JENIS, { error: 'Jenis tidak valid' }).nullable().optional(),
    nominal: skemaNominal,
    keterangan: skemaKeterangan.optional().default(''),
    tanggal: skemaTanggal,
    /** UUID dari form, untuk mencegah double submit tercatat dua kali. */
    requestId: z.uuid().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.tipe === 'pengeluaran' && !v.jenis) {
      ctx.addIssue({ code: 'custom', path: ['jenis'], message: 'Pilih jenis pengeluaran' })
    }
    if (v.tipe === 'pemasukan' && v.jenis) {
      ctx.addIssue({ code: 'custom', path: ['jenis'], message: 'Pemasukan tidak memiliki jenis' })
    }
  })
export type TransaksiInput = z.infer<typeof skemaTransaksiInput>

export const skemaNama = z
  .string()
  .trim()
  .min(1, 'Nama wajib diisi')
  .max(40, 'Nama maksimal 40 karakter')
  .refine((s) => !POLA_AWALAN_FORMULA.test(s), `Nama: ${PESAN_FORMULA.toLowerCase()}`)

export const skemaSaldoAwal = z
  .number({ error: 'Saldo awal wajib diisi' })
  .int('Saldo awal harus bilangan bulat')
  .min(-NOMINAL_MAKS, 'Saldo awal terlalu kecil')
  .max(NOMINAL_MAKS, 'Saldo awal terlalu besar')

export const skemaPengaturanInput = z.strictObject({
  nama: skemaNama,
  saldoAwal: skemaSaldoAwal,
  tanggalSaldoAwal: skemaTanggal,
})

export const skemaPassword = z
  .string({ error: 'Password wajib diisi' })
  .min(PASSWORD_MIN, `Password minimal ${PASSWORD_MIN} karakter`)
  .max(128, 'Password maksimal 128 karakter')

export const skemaEmail = z
  .string({ error: 'Email wajib diisi' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Format email tidak valid'))
  .refine((s) => s.length <= 254, 'Email terlalu panjang')

export const skemaPin = z.string({ error: 'PIN wajib diisi' }).regex(/^\d{6}$/, 'PIN harus 6 digit angka')

/** PIN lemah yang ditolak: digit sama semua, berurutan, atau pola berulang (121212, 123123). */
export function pinLemah(pin: string): boolean {
  if (!/^\d{6}$/.test(pin)) return true
  const d = pin.split('').map(Number)
  if (d.every((x) => x === d[0])) return true
  const naik = d.every((x, i) => i === 0 || x === (d[i - 1]! + 1) % 10)
  const turun = d.every((x, i) => i === 0 || x === (d[i - 1]! + 9) % 10)
  if (naik || turun) return true
  if (pin.slice(0, 2).repeat(3) === pin || pin.slice(0, 3).repeat(2) === pin) return true
  return ['112233', '111222', '123321', '696969', '159753', '147258', '258369', '147852'].includes(pin)
}

/** Pesan error pertama yang ramah dari hasil zod. */
export function pesanZod(error: z.ZodError): string {
  const i = error.issues[0]
  if (!i) return 'Data tidak valid'
  if (i.code === 'unrecognized_keys') return 'Data berisi field yang tidak dikenal'
  // Pesan bawaan zod (bahasa Inggris) diganti pesan umum.
  if (/^(Invalid|Too|Expected)/.test(i.message)) return `Data tidak valid: ${i.path.join('.') || 'input'}`
  return i.message
}
