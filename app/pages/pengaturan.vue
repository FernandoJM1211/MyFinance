<script setup lang="ts">
import type { Pengaturan } from '#shared/types/model'
import { PASSWORD_MIN, pinLemah } from '#shared/utils/skema'

useHead({ title: 'Pengaturan' })

const api = useApi()
const auth = useAuth()
const toast = useToast()
const { konfirmasi } = useKonfirmasi()

const email = ref('')
const profil = reactive({ nama: '', saldoAwal: null as number | null, tanggalSaldoAwal: '' })
const simpanProfil = ref(false)
const galatProfil = ref('')

const pin = reactive({ pinLama: '', pinBaru: '', konfirmasi: '' })
const simpanPin = ref(false)
const galatPin = ref('')

const pw = reactive({ passwordLama: '', passwordBaru: '', konfirmasi: '' })
const simpanPw = ref(false)
const galatPw = ref('')

onMounted(async () => {
  try {
    const r = await api<Pengaturan & { email: string }>('/api/pengaturan')
    email.value = r.email
    Object.assign(profil, { nama: r.nama, saldoAwal: r.saldoAwal, tanggalSaldoAwal: r.tanggalSaldoAwal })
  } catch (err) {
    galatProfil.value = pesanError(err)
  }
})

async function kirimProfil() {
  simpanProfil.value = true
  galatProfil.value = ''
  try {
    const r = await api<Pengaturan>('/api/pengaturan', { method: 'PUT', body: { ...profil } })
    Object.assign(profil, r)
    if (auth.status.value) auth.status.value = { ...auth.status.value, nama: r.nama }
    toast.sukses('Pengaturan tersimpan')
  } catch (err) {
    galatProfil.value = pesanError(err)
  } finally {
    simpanProfil.value = false
  }
}

const pinValid = computed(() => /^\d{6}$/.test(pin.pinLama) && /^\d{6}$/.test(pin.pinBaru) && pin.pinBaru === pin.konfirmasi)
async function kirimPin() {
  galatPin.value = ''
  if (pinLemah(pin.pinBaru)) {
    galatPin.value = 'PIN baru terlalu mudah ditebak'
    return
  }
  simpanPin.value = true
  try {
    await api('/api/pengaturan/pin', { method: 'PUT', body: { ...pin } })
    Object.assign(pin, { pinLama: '', pinBaru: '', konfirmasi: '' })
    toast.sukses('PIN diganti')
  } catch (err) {
    galatPin.value = pesanError(err)
  } finally {
    simpanPin.value = false
  }
}

const pwValid = computed(() => pw.passwordLama && pw.passwordBaru.length >= PASSWORD_MIN && pw.passwordBaru === pw.konfirmasi)
async function kirimPw() {
  simpanPw.value = true
  galatPw.value = ''
  try {
    await api('/api/pengaturan/password', { method: 'PUT', body: { ...pw } })
    Object.assign(pw, { passwordLama: '', passwordBaru: '', konfirmasi: '' })
    toast.sukses('Password diganti. Perangkat lain telah dikeluarkan.')
  } catch (err) {
    galatPw.value = pesanError(err)
  } finally {
    simpanPw.value = false
  }
}

async function kunci() {
  try {
    await api('/api/auth/kunci', { method: 'POST' })
  } finally {
    auth.setStatus('terkunci')
    await navigateTo('/pin')
  }
}
async function logout() {
  if (!(await konfirmasi({ judul: 'Keluar dari MyFinance?', pesan: 'Kamu perlu masuk lagi dengan email & password.', teksYa: 'Keluar', bahaya: true }))) return
  await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
  auth.setStatus('anonim')
  await navigateTo('/login')
}

function hanyaAngka(e: Event): string {
  const el = e.target as HTMLInputElement
  el.value = el.value.replace(/\D/g, '').slice(0, 6)
  return el.value
}
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <header class="mb-4 lg:mb-5">
      <h1 class="text-2xl lg:text-[28px] font-bold">Pengaturan</h1>
      <p v-if="email" class="text-sm text-muted mt-0.5">Masuk sebagai {{ email }}</p>
    </header>

    <div class="flex flex-col gap-3 lg:gap-4">
      <!-- Profil & saldo awal -->
      <form class="kartu flex flex-col gap-4" @submit.prevent="kirimProfil">
        <h2 class="flex items-center gap-2 font-semibold"><span class="ikon-bulat size-8"><AppIcon nama="pengguna" :ukuran="16" /></span> Profil & saldo awal</h2>
        <div class="flex flex-col gap-2">
          <label for="nama" class="label">Nama tampilan (untuk sapaan dashboard)</label>
          <input id="nama" v-model="profil.nama" type="text" class="input" maxlength="40" required />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-2">
            <label for="saldo" class="label">Saldo awal</label>
            <CurrencyInput id="saldo" v-model="profil.saldoAwal" izinkan-negatif />
          </div>
          <div class="flex flex-col gap-2">
            <label for="tsa" class="label">Tanggal saldo awal</label>
            <input id="tsa" v-model="profil.tanggalSaldoAwal" type="date" class="input" :max="hariIniWIB()" required />
          </div>
        </div>
        <p class="text-xs text-muted -mt-1 flex gap-1.5">
          <AppIcon nama="info" :ukuran="14" class="mt-px" />
          Saldo sekarang = saldo awal + pemasukan − pengeluaran sejak tanggal saldo awal.
        </p>
        <p v-if="galatProfil" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galatProfil }}</p>
        <button type="submit" class="btn-primer sm:self-end" :disabled="simpanProfil || !profil.nama || profil.saldoAwal === null">
          <AppIcon v-if="simpanProfil" nama="memuat" class="animate-spin" /> Simpan
        </button>
      </form>

      <!-- Ganti PIN -->
      <form class="kartu flex flex-col gap-4" @submit.prevent="kirimPin">
        <h2 class="flex items-center gap-2 font-semibold"><span class="ikon-bulat size-8"><AppIcon nama="kunci" :ukuran="16" /></span> Ganti PIN</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="flex flex-col gap-2">
            <label for="pl" class="label">PIN lama</label>
            <input id="pl" :value="pin.pinLama" type="password" inputmode="numeric" maxlength="6" autocomplete="off" class="input tracking-[0.4em]" @input="pin.pinLama = hanyaAngka($event)" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="pb" class="label">PIN baru</label>
            <input id="pb" :value="pin.pinBaru" type="password" inputmode="numeric" maxlength="6" autocomplete="off" class="input tracking-[0.4em]" @input="pin.pinBaru = hanyaAngka($event)" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="pk" class="label">Ulangi PIN baru</label>
            <input id="pk" :value="pin.konfirmasi" type="password" inputmode="numeric" maxlength="6" autocomplete="off" class="input tracking-[0.4em]" @input="pin.konfirmasi = hanyaAngka($event)" />
          </div>
        </div>
        <p v-if="galatPin" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galatPin }}</p>
        <button type="submit" class="btn-primer sm:self-end" :disabled="!pinValid || simpanPin">Ganti PIN</button>
      </form>

      <!-- Ganti password -->
      <form class="kartu flex flex-col gap-4" @submit.prevent="kirimPw">
        <h2 class="flex items-center gap-2 font-semibold"><span class="ikon-bulat size-8"><AppIcon nama="kunciPas" :ukuran="16" /></span> Ganti password</h2>
        <input type="email" :value="email" autocomplete="username" class="hidden" readonly tabindex="-1" aria-hidden="true" />
        <div class="flex flex-col gap-2">
          <label for="pwl" class="label">Password lama</label>
          <input id="pwl" v-model="pw.passwordLama" type="password" class="input" autocomplete="current-password" />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-2">
            <label for="pwb" class="label">Password baru (min. {{ PASSWORD_MIN }})</label>
            <input id="pwb" v-model="pw.passwordBaru" type="password" class="input" autocomplete="new-password" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="pwk" class="label">Ulangi password baru</label>
            <input id="pwk" v-model="pw.konfirmasi" type="password" class="input" autocomplete="new-password" />
          </div>
        </div>
        <p class="text-xs text-muted -mt-1">Setelah diganti, semua perangkat lain otomatis keluar.</p>
        <p v-if="galatPw" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galatPw }}</p>
        <button type="submit" class="btn-primer sm:self-end" :disabled="!pwValid || simpanPw">Ganti password</button>
      </form>

      <!-- Sesi -->
      <div class="kartu grid gap-3 sm:grid-cols-2">
        <button type="button" class="btn-sekunder" @click="kunci"><AppIcon nama="kunci" :ukuran="18" /> Kunci sekarang</button>
        <button type="button" class="btn-bahaya" @click="logout"><AppIcon nama="keluar" :ukuran="18" /> Logout</button>
      </div>
    </div>
  </div>
</template>
