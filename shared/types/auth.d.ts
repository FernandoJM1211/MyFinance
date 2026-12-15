// Isi sesi (cookie tersegel nuxt-auth-utils). `secure` tidak pernah diekspos ke browser.
declare module '#auth-utils' {
  interface User {
    pemilik: true
  }
  interface SecureSessionData {
    /** Harus sama dengan `session_version` di sheet keamanan. */
    sv: number
    /** epoch ms saat login password; sesi berakhir absolut 7 hari setelahnya. */
    loginAt: number
    /** epoch ms; PIN wajib dimasukkan lagi setelah lewat. */
    unlockedUntil: number
  }
}

export {}
