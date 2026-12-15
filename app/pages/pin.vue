<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Buka kunci' })

const auth = useAuth()
const pad = ref<{ reset: () => void } | null>(null)
const memuat = ref(false)
const galat = ref('')
const getar = ref(false)

async function cek(pin: string) {
  memuat.value = true
  galat.value = ''
  try {
    const r = await $fetch<{ terbukaSampai: number }>('/api/auth/pin', { method: 'POST', body: { pin } })
    auth.setStatus('terbuka', { terbukaSampai: r.terbukaSampai })
    await auth.segarkan().catch(() => undefined)
    const tujuan = useState<string | null>('tujuan-setelah-pin')
    await navigateTo(tujuan.value || '/')
    tujuan.value = null
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    galat.value = pesanError(err)
    getar.value = true
    setTimeout(() => {
      getar.value = false
      pad.value?.reset()
    }, 450)
    if (status === 401) {
      auth.setStatus('anonim')
      setTimeout(() => navigateTo('/login'), 1800)
    }
  } finally {
    memuat.value = false
  }
}

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
  auth.setStatus('anonim')
  await navigateTo('/login')
}
</script>

<template>
  <div class="flex flex-col items-center text-center">
    <span class="ikon-bulat size-14 mb-4 bg-primary/20 text-primary-soft"><AppIcon nama="kunci" :ukuran="24" /></span>
    <h1 class="text-xl font-bold">Masukkan PIN</h1>
    <p class="text-sm text-muted mt-1 mb-8">Aplikasi terkunci untuk menjaga datamu.</p>
    <PinPad ref="pad" :nonaktif="memuat" :galat="getar" @selesai="cek" />
    <p class="min-h-6 mt-6 text-sm" :class="galat ? 'text-danger' : 'text-muted'" role="alert">
      <span v-if="memuat">Memeriksa…</span>
      <span v-else>{{ galat }}</span>
    </p>
    <button type="button" class="mt-2 text-sm text-muted hover:text-text underline-offset-4 hover:underline py-3 px-4" @click="logout">
      Bukan kamu? Logout
    </button>
  </div>
</template>
