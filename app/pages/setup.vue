<script setup lang="ts">
// Setup akun pertama (sekali pakai). Butuh NUXT_SETUP_TOKEN. Lihat docs/09-setup-deploy.md.
import { PASSWORD_MIN } from '#shared/utils/skema'
import { hariIniWIB } from '#shared/utils/waktu'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Setup akun' })

const f = reactive({
  token: '',
  nama: '',
  email: '',
  password: '',
  konfirmasi: '',
  saldoAwal: null as number | null,
  tanggalSaldoAwal: hariIniWIB(),
})
const memuat = ref(false)
const galat = ref('')
const berhasil = ref(false)
const valid = computed(
  () =>
    f.token &&
    f.nama.trim() &&
    f.email &&
    f.password.length >= PASSWORD_MIN &&
    f.password === f.konfirmasi &&
    f.saldoAwal !== null,
)

async function kirim() {
  if (!valid.value) return
  memuat.value = true
  galat.value = ''
  try {
    const { konfirmasi: _k, ...body } = f
    await $fetch('/api/setup', { method: 'POST', body })
    berhasil.value = true
  } catch (err) {
    galat.value = pesanError(err)
  } finally {
    memuat.value = false
  }
}
</script>

<template>
  <div class="kartu">
    <h1 class="text-2xl font-bold">Setup akun pertama</h1>
    <div v-if="berhasil" class="mt-4 flex flex-col gap-4">
      <p class="rounded-2xl bg-success/10 text-success p-4 text-sm">
        Akun dibuat. Hapus env <code>NUXT_SETUP_TOKEN</code> lalu masuk untuk membuat PIN.
      </p>
      <NuxtLink to="/login" class="btn-primer w-full">Masuk</NuxtLink>
    </div>
    <form v-else class="flex flex-col gap-4 mt-5" @submit.prevent="kirim">
      <div class="flex flex-col gap-2">
        <label for="tk" class="label">Token setup (NUXT_SETUP_TOKEN)</label>
        <input id="tk" v-model="f.token" type="password" class="input" autocomplete="off" required />
      </div>
      <div class="flex flex-col gap-2">
        <label for="nm" class="label">Nama tampilan</label>
        <input id="nm" v-model="f.nama" type="text" class="input" maxlength="40" required />
      </div>
      <div class="flex flex-col gap-2">
        <label for="em" class="label">Email</label>
        <input id="em" v-model="f.email" type="email" class="input" autocomplete="username" required />
      </div>
      <div class="flex flex-col gap-2">
        <label for="pw" class="label">Password (min. {{ PASSWORD_MIN }} karakter)</label>
        <input id="pw" v-model="f.password" type="password" class="input" autocomplete="new-password" required />
      </div>
      <div class="flex flex-col gap-2">
        <label for="pw2" class="label">Ulangi password</label>
        <input id="pw2" v-model="f.konfirmasi" type="password" class="input" autocomplete="new-password" required />
      </div>
      <div class="flex flex-col gap-2">
        <label for="sa" class="label">Saldo awal (tabungan saat ini)</label>
        <CurrencyInput id="sa" v-model="f.saldoAwal" izinkan-negatif />
      </div>
      <div class="flex flex-col gap-2">
        <label for="tsa" class="label">Tanggal saldo awal</label>
        <input id="tsa" v-model="f.tanggalSaldoAwal" type="date" class="input" :max="hariIniWIB()" required />
      </div>
      <p v-if="galat" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galat }}</p>
      <button type="submit" class="btn-primer w-full min-h-[52px]" :disabled="!valid || memuat">Buat akun</button>
    </form>
  </div>
</template>
