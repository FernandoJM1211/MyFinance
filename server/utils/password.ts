// Verifikasi password dengan batas percobaan (dipakai login dan pembuatan PIN pertama). K-26.
// Percobaan dicatat di sheet `percobaan` SEBELUM password diperiksa, sehingga permintaan paralel
// (juga antar-instance) tidak mendapat lebih dari BATAS_GAGAL_LOGIN tebakan per jendela.
import { BATAS_GAGAL_LOGIN, durasiPenguncian, samaAman, sisaMenitKunci } from './auth'
import { catatPercobaan, daftarPercobaan, getKeamanan, ubahKeamanan } from './sheets'

export type HasilPassword = 'benar' | 'salah' | { terkunci: number }

// Hash dummy agar waktu respons sama walau akun belum ada / email salah.
let hashDummy: Promise<string> | null = null

/**
 * @param email email yang diketik (login), atau `null` bila hanya password yang diperiksa (atur PIN).
 * @returns 'benar' | 'salah' | { terkunci: sisa menit }
 */
export async function verifikasiPasswordTerbatas(email: string | null, password: string): Promise<HasilPassword> {
  const k = await getKeamanan(true)
  const menit = sisaMenitKunci(k.login_terkunci_sampai)
  if (menit) return { terkunci: menit }

  hashDummy ??= hashPassword('dummy-password-untuk-penyamaan-waktu')
  if (!k.email || !k.password_hash) {
    await verifyPassword(await hashDummy, password)
    return 'salah'
  }

  await catatPercobaan('login')
  const jumlah = (await daftarPercobaan('login', k.login_hitung_sejak)).length
  if (jumlah > BATAS_GAGAL_LOGIN) return { terkunci: await kunciLogin() }

  const emailCocok = email === null || samaAman(email, k.email)
  const hash = emailCocok ? k.password_hash : await hashDummy
  const cocok = (await verifyPassword(hash, password)) && emailCocok

  if (cocok) {
    // Percobaan sebelum login berhasil tidak dihitung lagi; penguncian berlipat direset.
    await ubahKeamanan(() => ({
      perubahan: { login_hitung_sejak: Date.now() + 1, login_penguncian: 0, login_terkunci_sampai: '' },
      hasil: null,
    }))
    return 'benar'
  }
  if (jumlah >= BATAS_GAGAL_LOGIN) await kunciLogin()
  return 'salah'
}

/** Kunci login (berlipat ganda). Bila instance lain sudah mengunci, tidak menaikkan tingkat lagi. */
async function kunciLogin(): Promise<number> {
  return ubahKeamanan((kk) => {
    const now = Date.now()
    const sisa = sisaMenitKunci(kk.login_terkunci_sampai, now)
    if (sisa) return { perubahan: {}, hasil: sisa }
    const ke = kk.login_penguncian + 1
    const sampai = now + durasiPenguncian(ke)
    return {
      perubahan: {
        login_penguncian: ke,
        login_terkunci_sampai: new Date(sampai).toISOString(),
        login_hitung_sejak: sampai,
      },
      hasil: Math.ceil((sampai - now) / 60_000),
    }
  })
}
