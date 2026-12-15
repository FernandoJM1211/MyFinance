<script setup lang="ts">
// Layout aplikasi: sidebar kiri (≥1024px) & bottom navigation (<1024px).
const route = useRoute()
const auth = useAuth()
const api = useApi()
const { konfirmasi } = useKonfirmasi()

const MENU = [
  { ke: '/', label: 'Catat', ikon: 'plus' },
  { ke: '/dashboard', label: 'Dashboard', ikon: 'dashboard' },
  { ke: '/riwayat', label: 'Riwayat', ikon: 'riwayat' },
  { ke: '/pengaturan', label: 'Pengaturan', ikon: 'pengaturan' },
]
const aktif = (ke: string) => route.path === ke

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
</script>

<template>
  <div class="min-h-dvh lg:flex lg:gap-4 lg:p-4">
    <!-- Sidebar desktop -->
    <aside class="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] gap-4">
      <nav class="kartu flex-1 flex flex-col gap-1 p-4" aria-label="Menu utama">
        <AppLogo class="px-2 pt-1 pb-5" />
        <NuxtLink
          v-for="m in MENU"
          :key="m.ke"
          :to="m.ke"
          class="flex items-center gap-3 rounded-2xl px-2 py-2 font-medium transition-colors"
          :class="aktif(m.ke) ? 'bg-surface-2 text-text' : 'text-muted hover:text-text hover:bg-surface-2/60'"
          :aria-current="aktif(m.ke) ? 'page' : undefined"
        >
          <span
            class="inline-flex size-9 items-center justify-center rounded-full"
            :class="aktif(m.ke) ? 'bg-text text-bg' : 'bg-surface-2'"
          >
            <AppIcon :nama="m.ikon" :ukuran="18" />
          </span>
          {{ m.label }}
        </NuxtLink>
      </nav>
      <div class="kartu p-4 flex items-center gap-3">
        <span class="ikon-bulat size-10 bg-primary/25 text-primary-soft font-bold">
          {{ (auth.status.value?.nama ?? 'P').slice(0, 1).toUpperCase() }}
        </span>
        <div class="min-w-0 flex-1">
          <div class="font-semibold truncate">{{ auth.status.value?.nama ?? 'Pemilik' }}</div>
          <div class="text-xs text-muted">Pemilik</div>
        </div>
        <button type="button" class="ikon-bulat size-10 hover:bg-surface-3" aria-label="Kunci sekarang" title="Kunci sekarang" @click="kunci">
          <AppIcon nama="kunci" :ukuran="17" />
        </button>
        <button type="button" class="ikon-bulat size-10 hover:bg-danger/20 hover:text-danger" aria-label="Keluar" title="Keluar" @click="logout">
          <AppIcon nama="keluar" :ukuran="17" />
        </button>
      </div>
    </aside>

    <!-- Konten -->
    <main class="flex-1 min-w-0 px-4 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(96px+env(safe-area-inset-bottom))] lg:p-0 lg:pb-4">
      <slot />
    </main>

    <!-- Bottom navigation mobile -->
    <nav
      class="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur pb-aman"
      aria-label="Menu utama"
    >
      <div class="grid grid-cols-4 h-[72px] max-w-xl mx-auto px-2">
        <NuxtLink
          v-for="m in MENU"
          :key="m.ke"
          :to="m.ke"
          class="flex flex-col items-center justify-center gap-1 text-[11px] font-medium"
          :class="aktif(m.ke) ? 'text-text' : 'text-muted'"
          :aria-current="aktif(m.ke) ? 'page' : undefined"
        >
          <span
            v-if="m.ke === '/'"
            class="inline-flex size-11 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30 -mt-1"
            :class="aktif(m.ke) ? 'ring-2 ring-primary-soft/60' : ''"
          >
            <AppIcon nama="plus" :ukuran="22" :tebal="2.4" />
          </span>
          <span v-else class="inline-flex size-8 items-center justify-center rounded-full" :class="aktif(m.ke) ? 'bg-surface-3' : ''">
            <AppIcon :nama="m.ikon" :ukuran="20" />
          </span>
          {{ m.label }}
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>
