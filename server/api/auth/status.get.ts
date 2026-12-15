// Status sesi untuk browser: anonim | atur-pin | terkunci | terbuka.
// `?sentuh=1` menggeser batas kunci otomatis (dipanggil saat pengguna aktif berinteraksi).
import { defineHandler, getQuery } from 'nuxt/server'
import type { StatusAuthRespons } from '#shared/types/model'
import { bacaStatusAuth, geserKunci } from '../../utils/auth'
import { getPengaturan } from '../../utils/sheets'

export default defineHandler(async (event): Promise<StatusAuthRespons> => {
  const ctx = await bacaStatusAuth(event)
  if (ctx.status !== 'terbuka') return { status: ctx.status }
  const q = getQuery(event)
  const terbukaSampai = q.sentuh ? await geserKunci(event, ctx) : ctx.sesi!.unlockedUntil
  const { nama } = await getPengaturan()
  return { status: 'terbuka', terbukaSampai, nama }
})
