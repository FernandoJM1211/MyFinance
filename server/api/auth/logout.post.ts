// Logout perangkat ini: sesi dicabut di server (sid masuk daftar `sesi_dicabut`) lalu cookie dihapus.
// Salinan cookie yang sama (mis. dicuri sebelumnya) ikut tidak berlaku. Perangkat lain tetap masuk (K-26).
import { defineHandler } from 'nuxt/server'
import { bacaSesiDicabut, bacaStatusAuth, SESI_MAKS_MS } from '../../utils/auth'
import { ubahKeamanan } from '../../utils/sheets'

export default defineHandler(async (event) => {
  const ctx = await bacaStatusAuth(event)
  const sesi = ctx.sesi
  if (sesi) {
    await ubahKeamanan((k) => {
      const daftar = bacaSesiDicabut(k)
      daftar[sesi.sid] = sesi.loginAt + SESI_MAKS_MS
      return { perubahan: { sesi_dicabut: JSON.stringify(daftar) }, hasil: null }
    })
  }
  await clearUserSession(event)
  return { ok: true }
})
