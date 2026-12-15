<script setup lang="ts">
import { pinLemah } from '#shared/utils/skema'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Buat PIN' })

const auth = useAuth()
const pad = ref<{ reset: () => void } | null>(null)
const pertama = ref('')
const memuat = ref(false)
const galat = ref('')
const getar = ref(false)

function gagal(pesan: string, ulangDariAwal = false) {
  galat.value = pesan
  getar.value = true
  setTimeout(() => {
    getar.value = false
    pad.value?.reset()
    if (ulangDariAwal) pertama.value = ''
  }, 450)
}

async function selesai(pin: string) {
  galat.value = ''
  if (!pertama.value) {
    if (pinLemah(pin)) return gagal('PIN terlalu mudah ditebak. Pilih kombinasi lain.')
    pertama.value = pin
    pad.value?.reset()
    return
  }
  if (pin !== pertama.value) return gagal('PIN tidak sama. Ulangi dari awal.', true)
  memuat.value = true
  try {
    const r = await $fetch<{ terbukaSampai: number }>('/api/auth/atur-pin', {
      method: 'POST',
      body: { pin: pertama.value, konfirmasi: pin },
    })
    auth.setStatus('terbuka', { terbukaSampai: r.terbukaSampai })
    await auth.segarkan().catch(() => undefined)
    useToast().sukses('PIN dibuat')
    await navigateTo('/')
  } catch (err) {
    gagal(pesanError(err), true)
  } finally {
    memuat.value = false
  }
}
</script>

<template>
  <div class="flex flex-col items-center text-center">
    <span class="ikon-bulat size-14 mb-4 bg-primary/20 text-primary-soft"><AppIcon nama="perisai" :ukuran="24" /></span>
    <h1 class="text-xl font-bold">{{ pertama ? 'Ulangi PIN' : 'Buat PIN 6 digit' }}</h1>
    <p class="text-sm text-muted mt-1 mb-8 max-w-xs">
      {{ pertama ? 'Masukkan PIN yang sama sekali lagi.' : 'PIN diminta setiap membuka aplikasi. Hindari 123456 atau tanggal lahir.' }}
    </p>
    <PinPad ref="pad" :nonaktif="memuat" :galat="getar" @selesai="selesai" />
    <p class="min-h-6 mt-6 text-sm text-danger" role="alert">{{ galat }}</p>
  </div>
</template>
