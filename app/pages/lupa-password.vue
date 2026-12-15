<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Lupa password' })

const email = ref('')
const memuat = ref(false)
const pesan = ref('')
const galat = ref('')

async function kirim() {
  memuat.value = true
  galat.value = ''
  try {
    const r = await $fetch<{ pesan: string }>('/api/auth/lupa-password', { method: 'POST', body: { email: email.value } })
    pesan.value = r.pesan
  } catch (err) {
    galat.value = pesanError(err)
  } finally {
    memuat.value = false
  }
}
</script>

<template>
  <div class="kartu">
    <h1 class="text-2xl font-bold">Lupa password</h1>
    <template v-if="!pesan">
      <p class="text-sm text-muted mt-1 mb-5">Masukkan email akunmu. Kami kirim tautan untuk mengatur password baru.</p>
      <form class="flex flex-col gap-4" @submit.prevent="kirim">
        <div class="flex flex-col gap-2">
          <label for="email" class="label">Email</label>
          <input id="email" v-model="email" type="email" class="input" autocomplete="email" inputmode="email" required />
        </div>
        <p v-if="galat" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galat }}</p>
        <button type="submit" class="btn-primer w-full min-h-[52px]" :disabled="memuat || !email">
          <AppIcon v-if="memuat" nama="memuat" class="animate-spin" />
          Kirim tautan
        </button>
      </form>
    </template>
    <div v-else class="mt-4 flex gap-3 rounded-2xl bg-success/10 text-success p-4 text-sm" role="status">
      <AppIcon nama="surat" class="mt-0.5" />
      <p>{{ pesan }} Tautan berlaku 30 menit.</p>
    </div>
    <NuxtLink to="/login" class="mt-4 flex items-center justify-center gap-1 text-sm text-primary-soft hover:underline py-2">
      <AppIcon nama="kiri" :ukuran="16" /> Kembali ke halaman masuk
    </NuxtLink>
  </div>
</template>
