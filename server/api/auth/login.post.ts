// Login email + password. Pesan error selalu generik.
// 5x gagal berturut-turut → terkunci 15 menit, berlipat ganda tiap penguncian berikutnya (maks. 24 jam).
import { createError, defineHandler } from 'nuxt/server'
import { z } from 'zod'
import { BATAS_GAGAL_LOGIN, durasiKunciLogin, samaAman, simpanSesi } from '../../utils/auth'
import { bacaBodyValid } from '../../utils/validasi'
import { getKeamanan, ubahKeamanan } from '../../utils/sheets'

const skema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().max(128),
})

const PESAN_SALAH = 'Email atau password salah'
// Hash dummy agar waktu respons sama walau akun belum ada / email salah.
let hashDummy: Promise<string> | null = null

export default defineHandler(async (event) => {
  const body = await bacaBodyValid(event, skema)
  const k = await getKeamanan(true)

  const terkunciSampai = k.login_terkunci_sampai ? Date.parse(k.login_terkunci_sampai) : 0
  if (terkunciSampai > Date.now()) {
    const menit = Math.ceil((terkunciSampai - Date.now()) / 60_000)
    throw createError({ status: 429, message: `Terlalu banyak percobaan. Coba lagi dalam ${menit} menit.` })
  }

  const emailCocok = !!k.email && samaAman(body.email, k.email)
  hashDummy ??= hashPassword('dummy-password-untuk-penyamaan-waktu')
  const hash = emailCocok && k.password_hash ? k.password_hash : await hashDummy
  const passwordCocok = (await verifyPassword(hash, body.password)) && emailCocok

  if (!passwordCocok) {
    if (k.email) {
      await ubahKeamanan((kk) => {
        const gagal = kk.login_gagal + 1
        if (gagal < BATAS_GAGAL_LOGIN) return { perubahan: { login_gagal: gagal }, hasil: null }
        const ke = kk.login_penguncian + 1
        return {
          perubahan: {
            login_gagal: 0,
            login_penguncian: ke,
            login_terkunci_sampai: new Date(Date.now() + durasiKunciLogin(ke)).toISOString(),
          },
          hasil: null,
        }
      })
    }
    throw createError({ status: 401, message: PESAN_SALAH })
  }

  const sv = await ubahKeamanan((kk) => ({
    perubahan:
      kk.login_gagal || kk.login_penguncian || kk.login_terkunci_sampai
        ? { login_gagal: 0, login_penguncian: 0, login_terkunci_sampai: '' }
        : {},
    hasil: kk.session_version,
  }))

  // Login password belum membuka aplikasi: PIN tetap wajib.
  await simpanSesi(event, { sv, loginAt: Date.now(), unlockedUntil: 0 })
  return { lanjut: k.pin_hash ? '/pin' : '/atur-pin' }
})
