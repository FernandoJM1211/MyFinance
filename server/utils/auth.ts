// Logika autentikasi: status sesi, buka kunci PIN, penguncian, pembanding constant-time.
// Detail alur: docs/blueprint/04-auth-security.md dan docs/01-gambaran-sistem.md.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createError, getRequestHeader, type RequestEvent } from 'nuxt/server'
import type { StatusAuth } from '#shared/types/model'
import { getKeamanan, type Keamanan } from './sheets'

export const SESI_MAKS_MS = 7 * 24 * 60 * 60 * 1000
export const KUNCI_OTOMATIS_MS = 15 * 60 * 1000
export const BATAS_GAGAL_LOGIN = 5
export const BATAS_GAGAL_PIN = 5
export const KUNCI_DASAR_MS = 15 * 60 * 1000
export const KUNCI_MAKS_MS = 24 * 60 * 60 * 1000
export const RESET_TOKEN_MS = 30 * 60 * 1000
export const RESET_MAKS_PER_JAM = 3
export const SETUP_MAKS_PER_JAM = 10

/** Isi sesi tersegel (lihat shared/types/auth.d.ts). */
export interface Sesi {
  sv: number
  sid: string
  loginAt: number
  unlockedUntil: number
  pinSejak: number
}

export interface KonteksAuth {
  status: StatusAuth
  keamanan: Keamanan
  sesi: Sesi | null
}

/** Perbandingan string constant-time (panjang berbeda tetap dibandingkan lewat hash). */
export function samaAman(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function buatSid(): string {
  return randomBytes(16).toString('base64url')
}

/** Daftar sesi yang sudah logout: {sid: kedaluwarsa}. Yang lewat kedaluwarsa dibuang. */
export function bacaSesiDicabut(k: Keamanan, now = Date.now()): Record<string, number> {
  try {
    const obj = JSON.parse(k.sesi_dicabut || '{}') as Record<string, unknown>
    const hasil: Record<string, number> = {}
    for (const [sid, exp] of Object.entries(obj)) if (typeof exp === 'number' && exp > now) hasil[sid] = exp
    return hasil
  } catch {
    return {}
  }
}

/** Membaca sesi dan menentukan status: anonim | atur-pin | terkunci | terbuka. */
export async function bacaStatusAuth(event: RequestEvent): Promise<KonteksAuth> {
  const keamanan = await getKeamanan()
  const session = await getUserSession(event)
  const s = session.secure
  const now = Date.now()
  const anonim: KonteksAuth = { status: 'anonim', keamanan, sesi: null }
  if (!s || typeof s.sv !== 'number' || !keamanan.email) return anonim
  if (s.sv !== keamanan.session_version) return anonim
  if (!s.loginAt || now - s.loginAt > SESI_MAKS_MS || s.loginAt > now + 60_000) return anonim
  // Sesi tanpa sid (format lama) atau yang sudah logout tidak berlaku lagi.
  if (typeof s.sid !== 'string' || !s.sid || bacaSesiDicabut(keamanan, now)[s.sid]) return anonim
  const sesi: Sesi = {
    sv: s.sv,
    sid: s.sid,
    loginAt: s.loginAt,
    unlockedUntil: s.unlockedUntil || 0,
    pinSejak: s.pinSejak || s.loginAt,
  }
  if (!keamanan.pin_hash) return { status: 'atur-pin', keamanan, sesi }
  if (sesi.unlockedUntil > now) return { status: 'terbuka', keamanan, sesi }
  return { status: 'terkunci', keamanan, sesi }
}

/** Menyimpan sesi. maxAge cookie tidak pernah melewati batas absolut 7 hari sejak login. */
export async function simpanSesi(event: RequestEvent, sesi: Sesi) {
  const sisaDetik = Math.max(60, Math.floor((sesi.loginAt + SESI_MAKS_MS - Date.now()) / 1000))
  await replaceUserSession(event, { user: { pemilik: true }, secure: sesi }, { maxAge: sisaDetik })
}

/**
 * Aktivitas hanya dihitung dari aplikasi sendiri. Browser modern selalu mengirim Sec-Fetch-Site;
 * navigasi dari situs lain (mis. halaman jahat membuka /api/ringkasan) tidak boleh menunda kunci otomatis.
 */
export function dariAplikasiSendiri(event: RequestEvent): boolean {
  const situs = getRequestHeader(event, 'sec-fetch-site')
  return !situs || situs === 'same-origin'
}

/** Geser batas kunci 15 menit ke depan (sliding). Dibatasi agar cookie tidak ditulis di setiap request. */
export async function geserKunci(event: RequestEvent, ctx: KonteksAuth, paksa = false): Promise<number> {
  if (!ctx.sesi) return 0
  if (!paksa && !dariAplikasiSendiri(event)) return ctx.sesi.unlockedUntil
  const target = Date.now() + KUNCI_OTOMATIS_MS
  if (!paksa && target - ctx.sesi.unlockedUntil < 60_000) return ctx.sesi.unlockedUntil
  ctx.sesi.unlockedUntil = target
  await simpanSesi(event, ctx.sesi)
  return target
}

export function errorAuth(status: 401 | 423, kode: 'login' | 'pin' | 'atur-pin') {
  return createError({
    status,
    message: status === 401 ? 'Sesi berakhir. Silakan masuk lagi.' : 'Aplikasi terkunci. Masukkan PIN.',
    data: { kode },
  })
}

/** Ambil konteks auth yang sudah diisi server middleware. */
export function konteksAuth(event: RequestEvent): KonteksAuth {
  const ctx = (event.context as { auth?: KonteksAuth }).auth
  if (!ctx) throw errorAuth(401, 'login')
  return ctx
}

/** Untuk endpoint yang cukup "sudah login" (PIN belum tentu terbuka). */
export async function wajibLogin(event: RequestEvent): Promise<KonteksAuth> {
  const ctx = await bacaStatusAuth(event)
  if (ctx.status === 'anonim') throw errorAuth(401, 'login')
  return ctx
}

/** Durasi penguncian ke-n (login atau PIN), berlipat ganda: 15 mnt, 30 mnt, 1 jam, ... maks. 24 jam. */
export function durasiPenguncian(ke: number): number {
  return Math.min(KUNCI_DASAR_MS * 2 ** Math.max(0, ke - 1), KUNCI_MAKS_MS)
}

/** Sisa menit sebuah penguncian (ISO), 0 bila tidak terkunci. */
export function sisaMenitKunci(sampaiIso: string, now = Date.now()): number {
  const sampai = sampaiIso ? Date.parse(sampaiIso) : 0
  return sampai > now ? Math.ceil((sampai - now) / 60_000) : 0
}
