// Logika autentikasi: status sesi, buka kunci PIN, penguncian, pembanding constant-time.
// Detail alur: docs/blueprint/04-auth-security.md dan docs/01-gambaran-sistem.md.
import { createHash, timingSafeEqual } from 'node:crypto'
import { createError, type RequestEvent } from 'nuxt/server'
import type { StatusAuth } from '#shared/types/model'
import { getKeamanan, type Keamanan } from './sheets'

export const SESI_MAKS_MS = 7 * 24 * 60 * 60 * 1000
export const KUNCI_OTOMATIS_MS = 15 * 60 * 1000
export const BATAS_GAGAL_LOGIN = 5
export const BATAS_GAGAL_PIN = 5
export const KUNCI_LOGIN_DASAR_MS = 15 * 60 * 1000
export const KUNCI_LOGIN_MAKS_MS = 24 * 60 * 60 * 1000
export const RESET_TOKEN_MS = 30 * 60 * 1000
export const RESET_MAKS_PER_JAM = 3

export interface KonteksAuth {
  status: StatusAuth
  keamanan: Keamanan
  sesi: { sv: number; loginAt: number; unlockedUntil: number } | null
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
  const sesi = { sv: s.sv, loginAt: s.loginAt, unlockedUntil: s.unlockedUntil || 0 }
  if (!keamanan.pin_hash) return { status: 'atur-pin', keamanan, sesi }
  if (sesi.unlockedUntil > now) return { status: 'terbuka', keamanan, sesi }
  return { status: 'terkunci', keamanan, sesi }
}

/** Menyimpan sesi. maxAge cookie tidak pernah melewati batas absolut 7 hari sejak login. */
export async function simpanSesi(event: RequestEvent, sesi: { sv: number; loginAt: number; unlockedUntil: number }) {
  const sisaDetik = Math.max(60, Math.floor((sesi.loginAt + SESI_MAKS_MS - Date.now()) / 1000))
  await replaceUserSession(event, { user: { pemilik: true }, secure: sesi }, { maxAge: sisaDetik })
}

/** Geser batas kunci 15 menit ke depan (sliding). Dibatasi agar cookie tidak ditulis di setiap request. */
export async function geserKunci(event: RequestEvent, ctx: KonteksAuth, paksa = false): Promise<number> {
  if (!ctx.sesi) return 0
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

/** Durasi penguncian login ke-n (berlipat ganda), maks. 24 jam. */
export function durasiKunciLogin(ke: number): number {
  return Math.min(KUNCI_LOGIN_DASAR_MS * 2 ** Math.max(0, ke - 1), KUNCI_LOGIN_MAKS_MS)
}
