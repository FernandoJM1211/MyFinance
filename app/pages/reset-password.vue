<script setup lang="ts">
import { PASSWORD_MIN } from '#shared/utils/skema'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Atur password baru' })

const route = useRoute()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))
const password = ref('')
const konfirmasi = ref('')
const memuat = ref(false)
const galat = ref('')
const berhasil = ref(false)

const valid = computed(() => password.value.length >= PASSWORD_MIN && password.value === konfirmasi.value)

async function simpan() {
  if (!valid.value) return
  memuat.value = true
  galat.value = ''
  try {
    await $fetch('/api/auth/reset-password', { method: 'POST', body: { token: token.value, password: password.value } })
    berhasil.value = true
    useAuth().setStatus('anonim')
  } catch (err) {
    galat.value = pesanError(err)
  } finally {
    memuat.value = false
  }
}
</script>

<template>
  <div class="kartu">
    <h1 class="text-2xl font-bold">Password baru</h1>
    <div v-if="!token" class="mt-4 text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">
      Tautan tidak lengkap. Minta tautan baru dari halaman Lupa password.
    </div>
    <div v-else-if="berhasil" class="mt-4 flex flex-col gap-4">
      <p class="rounded-2xl bg-success/10 text-success p-4 text-sm" role="status">
        Password berhasil diganti. Semua perangkat telah dikeluarkan; silakan masuk lagi.
      </p>
      <NuxtLink to="/login" class="btn-primer w-full">Masuk</NuxtLink>
    </div>
    <form v-else class="flex flex-col gap-4 mt-5" @submit.prevent="simpan">
      <div class="flex flex-col gap-2">
        <label for="pw" class="label">Password baru (min. {{ PASSWORD_MIN }} karakter)</label>
        <input id="pw" v-model="password" type="password" class="input" autocomplete="new-password" required />
      </div>
      <div class="flex flex-col gap-2">
        <label for="pw2" class="label">Ulangi password baru</label>
        <input id="pw2" v-model="konfirmasi" type="password" class="input" autocomplete="new-password" required />
        <span v-if="konfirmasi && konfirmasi !== password" class="text-xs text-warning">Password belum sama</span>
      </div>
      <p v-if="galat" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galat }}</p>
      <button type="submit" class="btn-primer w-full min-h-[52px]" :disabled="!valid || memuat">Simpan password</button>
    </form>
    <NuxtLink to="/login" class="mt-3 block text-center text-sm text-primary-soft hover:underline py-2">Ke halaman masuk</NuxtLink>
  </div>
</template>
