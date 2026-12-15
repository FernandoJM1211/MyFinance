// Setup akun pertama. Aktif hanya bila NUXT_SETUP_TOKEN diisi DAN belum ada akun.
// Membuat sheet + header bila belum ada, lalu menyimpan akun & pengaturan awal.
// Pengaman (K-26): di produksi token minimal 24 karakter; maks. 10 percobaan token per jam;
// session_version diisi waktu sekarang agar cookie lama (sebelum pemulihan) tidak hidup lagi.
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
import { SETUP_MAKS_PER_JAM, samaAman } from '../utils/auth'
import { bacaBodyValid } from '../utils/validasi'
import { catatPercobaan, daftarPercobaan, getKeamanan, setKeamanan, setPengaturan, siapkanSheet } from '../utils/sheets'

const TOKEN_MIN_PRODUKSI = 24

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
  if (!import.meta.dev && cfg.setupToken.length < TOKEN_MIN_PRODUKSI) {
    console.error(`[setup] NUXT_SETUP_TOKEN terlalu pendek (minimal ${TOKEN_MIN_PRODUKSI} karakter). Setup ditolak.`)
    throw ditolak
  }

  const body = await bacaBodyValid(event, skema)
  await catatPercobaan('setup')
  if ((await daftarPercobaan('setup', Date.now() - 60 * 60 * 1000)).length > SETUP_MAKS_PER_JAM) {
    throw createError({ status: 429, message: 'Terlalu banyak percobaan. Coba lagi dalam 1 jam.' })
  }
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
    session_version: Date.now(),
    login_hitung_sejak: Date.now(),
    login_terkunci_sampai: '',
    login_penguncian: 0,
    pin_hitung_sejak: Date.now(),
    pin_terkunci_sampai: '',
    pin_penguncian: 0,
    reset_token_hash: '',
    reset_token_kedaluwarsa: '',
    sesi_dicabut: '',
  })
  await setPengaturan({ nama: body.nama, saldoAwal: body.saldoAwal, tanggalSaldoAwal: body.tanggalSaldoAwal })
  return { ok: true }
})
