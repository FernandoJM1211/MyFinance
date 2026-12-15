// Verifikasi PIN dengan counter gagal yang disimpan di server (sheet `keamanan`), bukan di cookie.
import { BATAS_GAGAL_PIN } from './auth'
import { getKeamanan, ubahKeamanan } from './sheets'

export type HasilPin = 'benar' | 'keluar' | { sisa: number }

export async function verifikasiPin(pin: string): Promise<HasilPin> {
  const k = await getKeamanan(true)
  const benar = !!k.pin_hash && /^\d{6}$/.test(pin) && (await verifyPassword(k.pin_hash, pin))
  if (benar) {
    if (k.pin_gagal) await ubahKeamanan(() => ({ perubahan: { pin_gagal: 0 }, hasil: null }))
    return 'benar'
  }
  return ubahKeamanan<HasilPin>((kk) => {
    const gagal = kk.pin_gagal + 1
    if (gagal >= BATAS_GAGAL_PIN) {
      return { perubahan: { pin_gagal: 0, session_version: kk.session_version + 1 }, hasil: 'keluar' }
    }
    return { perubahan: { pin_gagal: gagal }, hasil: { sisa: BATAS_GAGAL_PIN - gagal } }
  })
}
