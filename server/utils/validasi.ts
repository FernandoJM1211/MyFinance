// Validasi input server. Semua input dari browser bertipe `unknown` sampai lolos skema.
import { createError, getRouterParam, readBody, type RequestEvent } from 'nuxt/server'
import type { z } from 'zod'
import { pesanZod } from '#shared/utils/skema'

export async function bacaBodyValid<S extends z.ZodType>(event: RequestEvent, skema: S): Promise<z.output<S>> {
  let body: unknown
  try {
    body = await readBody(event)
  } catch {
    throw createError({ status: 400, message: 'Format data tidak valid' })
  }
  const hasil = skema.safeParse(body ?? {})
  if (!hasil.success) throw createError({ status: 400, message: pesanZod(hasil.error) })
  return hasil.data
}

export function validasiData<S extends z.ZodType>(skema: S, data: unknown): z.output<S> {
  const hasil = skema.safeParse(data)
  if (!hasil.success) throw createError({ status: 400, message: pesanZod(hasil.error) })
  return hasil.data
}

// UUID (buatan server) atau ULID/ID lain yang wajar bila baris diisi manual.
const POLA_ID = /^[A-Za-z0-9-]{6,64}$/

/** Parameter `id` transaksi dari URL. */
export function paramId(event: RequestEvent): string {
  const id = getRouterParam(event, 'id', { decode: true }) ?? ''
  if (!POLA_ID.test(id)) throw createError({ status: 404, message: 'Transaksi tidak ditemukan' })
  return id
}
