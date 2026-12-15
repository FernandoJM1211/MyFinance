// Isi sesi (cookie tersegel nuxt-auth-utils). `secure` tidak pernah diekspos ke browser.
declare module '#auth-utils' {
  interface User {
    pemilik: true
  }
  interface SecureSessionData {
    /** Harus sama dengan `session_version` di sheet keamanan. */
    sv: number
    /** id acak per login; dipakai untuk mencabut sesi saat logout dan menghitung percobaan PIN per sesi. */
    sid: string
    /** epoch ms saat login password; sesi berakhir absolut 7 hari setelahnya. */
    loginAt: number
    /** epoch ms; PIN wajib dimasukkan lagi setelah lewat. */
    unlockedUntil: number
    /** epoch ms; percobaan PIN sesi ini sebelum waktu ini tidak dihitung (diperbarui saat PIN benar). */
    pinSejak: number
  }
}

export {}
