// Agregasi dashboard per periode: ?periode=bulan-ini | bulan:YYYY-MM | 3-bulan | 12-bulan
import { defineHandler, getQuery } from 'nuxt/server'
import type { Dashboard } from '#shared/types/model'
import { hitungDashboard } from '../utils/analitik'
import { getPengaturan, listTransaksi } from '../utils/sheets'

export default defineHandler(async (event): Promise<Dashboard> => {
  const q = getQuery(event)
  const periode = typeof q.periode === 'string' ? q.periode.slice(0, 20) : 'bulan-ini'
  const [trx, p] = await Promise.all([listTransaksi(), getPengaturan()])
  return hitungDashboard(trx, p, periode)
})
