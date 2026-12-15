// Setup akun pertama. Aktif hanya bila NUXT_SETUP_TOKEN diisi DAN belum ada akun.
// Membuat sheet + header bila belum ada, lalu menyimpan akun & pengaturan awal.
import { createError, defineHandler, useRuntimeConfig } from 'nuxt/server'
import { z } from 'zod'
import {
  skemaEmail,
  skemaNama,
  skemaPassword,
  skemaSaldoAwal,
  skemaTanggal,
} from '#shared/utils/skema'
import { hariIniWIB } from '#shared/utils/waktu'
import { samaAman } from '../utils/auth'
import { bacaBodyValid } from '../utils/validasi'
import { getKeamanan, setKeamanan, setPengaturan, siapkanSheet } from '../utils/sheets'

const skema = z.strictObject({
  token: z.string().min(1, 'Token setup wajib diisi').max(200),
  email: skemaEmail,
  password: skemaPassword,
  nama: skemaNama,
  saldoAwal: skemaSaldoAwal,
  tanggalSaldoAwal: skemaTanggal,
})

export default defineHandler(async (event) => {
  const cfg = useRuntimeConfig()
  const ditolak = createError({ status: 403, message: 'Setup tidak tersedia' })
  if (!cfg.setupToken) throw ditolak

  const body = await bacaBodyValid(event, skema)
  if (!samaAman(body.token, cfg.setupToken)) throw ditolak
  if (body.tanggalSaldoAwal > hariIniWIB()) {
    throw createError({ status: 400, message: 'Tanggal saldo awal tidak boleh di masa depan' })
  }

  await siapkanSheet()
  const k = await getKeamanan(true)
  if (k.email) throw ditolak // akun sudah ada → setup ditutup permanen

  await setKeamanan({
    email: body.email,
    password_hash: await hashPassword(body.password),
    pin_hash: '',
    session_version: 1,
    login_gagal: 0,
    login_terkunci_sampai: '',
    login_penguncian: 0,
    pin_gagal: 0,
    reset_token_hash: '',
    reset_token_kedaluwarsa: '',
    reset_permintaan_jumlah: 0,
    reset_permintaan_mulai: '',
  })
  await setPengaturan({ nama: body.nama, saldoAwal: body.saldoAwal, tanggalSaldoAwal: body.tanggalSaldoAwal })
  return { ok: true }
})
