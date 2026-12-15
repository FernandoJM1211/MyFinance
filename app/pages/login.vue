<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Masuk' })

const auth = useAuth()
const email = ref('')
const password = ref('')
const lihat = ref(false)
const memuat = ref(false)
const galat = ref('')

async function masuk() {
  if (memuat.value) return
  memuat.value = true
  galat.value = ''
  try {
    const r = await $fetch<{ lanjut: string }>('/api/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value },
    })
    auth.setStatus(r.lanjut === '/atur-pin' ? 'atur-pin' : 'terkunci')
    password.value = ''
    await navigateTo(r.lanjut)
  } catch (err) {
    galat.value = pesanError(err)
  } finally {
    memuat.value = false
  }
}
</script>

<template>
  <form class="kartu flex flex-col gap-4" @submit.prevent="masuk">
    <div class="mb-1">
      <h1 class="text-2xl font-bold">Masuk</h1>
      <p class="text-sm text-muted mt-1">Catatan keuangan pribadimu.</p>
    </div>
    <div class="flex flex-col gap-2">
      <label for="email" class="label">Email</label>
      <input id="email" v-model="email" type="email" class="input" autocomplete="username" inputmode="email" required />
    </div>
    <div class="flex flex-col gap-2">
      <label for="password" class="label">Password</label>
      <div class="relative">
        <input
          id="password"
          v-model="password"
          :type="lihat ? 'text' : 'password'"
          class="input pr-14"
          autocomplete="current-password"
          required
        />
        <button
          type="button"
          class="absolute right-1.5 top-1/2 -translate-y-1/2 ikon-bulat size-11 bg-transparent text-muted hover:text-text"
          :aria-label="lihat ? 'Sembunyikan password' : 'Tampilkan password'"
          @click="lihat = !lihat"
        >
          <AppIcon :nama="lihat ? 'mataTutup' : 'mata'" :ukuran="18" />
        </button>
      </div>
    </div>
    <p v-if="galat" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galat }}</p>
    <button type="submit" class="btn-primer w-full min-h-[52px]" :disabled="memuat || !email || !password">
      <AppIcon v-if="memuat" nama="memuat" class="animate-spin" />
      {{ memuat ? 'Memeriksa…' : 'Masuk' }}
    </button>
    <NuxtLink to="/lupa-password" class="text-sm text-primary-soft hover:underline text-center py-2">Lupa password?</NuxtLink>
  </form>
</template>
