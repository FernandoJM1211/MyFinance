// Verifikasi PIN dengan batas percobaan di server (K-26).
// - Percobaan dicatat di sheet `percobaan` SEBELUM PIN diperiksa (aman untuk permintaan paralel).
// - Dihitung global (sejak PIN benar terakhir) DAN per sesi (sid): PIN benar dari perangkat lain
//   tidak mereset jatah sesi yang sedang menebak.
// - Melewati batas → session_version naik (semua perangkat keluar) + penguncian PIN berlipat
//   (15 mnt, 30 mnt, 1 jam, ... maks. 24 jam) yang tetap berlaku walau login ulang.
import { BATAS_GAGAL_PIN, durasiPenguncian, sisaMenitKunci, type Sesi } from './auth'
import { catatPercobaan, daftarPercobaan, getKeamanan, ubahKeamanan } from './sheets'

export type HasilPin =
  | { ok: true; pinSejak: number }
  | { keluar: true; menit: number }
  | { terkunci: number }
  | { sisa: number }

export async function verifikasiPin(sesi: Sesi, pin: string): Promise<HasilPin> {
  const k = await getKeamanan(true)
  const menit = sisaMenitKunci(k.pin_terkunci_sampai)
  if (menit) return { terkunci: menit }
  if (k.session_version !== sesi.sv) return { keluar: true, menit: 0 }

  await catatPercobaan('pin', sesi.sid)
  const semua = await daftarPercobaan('pin', Math.min(k.pin_hitung_sejak, sesi.pinSejak))
  const global = semua.filter((p) => p.waktu >= k.pin_hitung_sejak).length
  const perSesi = semua.filter((p) => p.kunci === sesi.sid && p.waktu >= sesi.pinSejak).length
  const jumlah = Math.max(global, perSesi)
  if (jumlah > BATAS_GAGAL_PIN) return { keluar: true, menit: await kunciPin() }

  const benar = !!k.pin_hash && /^\d{6}$/.test(pin) && (await verifyPassword(k.pin_hash, pin))
  if (benar) {
    const sejak = Date.now() + 1
    await ubahKeamanan(() => ({ perubahan: { pin_hitung_sejak: sejak, pin_penguncian: 0 }, hasil: null }))
    return { ok: true, pinSejak: sejak }
  }
  if (jumlah >= BATAS_GAGAL_PIN) return { keluar: true, menit: await kunciPin() }
  return { sisa: BATAS_GAGAL_PIN - jumlah }
}

/** Cabut semua sesi + kunci PIN berlipat. Bila instance lain sudah mengunci, tidak dinaikkan lagi. */
async function kunciPin(): Promise<number> {
  return ubahKeamanan((kk) => {
    const now = Date.now()
    const sisa = sisaMenitKunci(kk.pin_terkunci_sampai, now)
    if (sisa) return { perubahan: {}, hasil: sisa }
    const ke = kk.pin_penguncian + 1
    const sampai = now + durasiPenguncian(ke)
    return {
      perubahan: {
        pin_penguncian: ke,
        pin_terkunci_sampai: new Date(sampai).toISOString(),
        pin_hitung_sejak: sampai,
        session_version: kk.session_version + 1,
      },
      hasil: Math.ceil((sampai - now) / 60_000),
    }
  })
}

/** Pesan untuk browser dari hasil PIN yang gagal. */
export function pesanPinGagal(h: Exclude<HasilPin, { ok: true }>, awalan = 'PIN salah'): string {
  if ('terkunci' in h) return `PIN terkunci karena terlalu banyak percobaan. Coba lagi dalam ${h.terkunci} menit.`
  if ('keluar' in h) {
    return h.menit
      ? `PIN salah ${BATAS_GAGAL_PIN} kali. Demi keamanan semua perangkat dikeluarkan dan PIN terkunci ${h.menit} menit.`
      : 'Sesi berakhir. Silakan masuk lagi.'
  }
  return `${awalan}. Sisa percobaan: ${h.sisa}`
}
