<script setup lang="ts">
// Pemilih periode (pill dengan ikon kalender): Bulan ini · bulan tertentu · 3 bulan · 12 bulan.
import type { KodePeriode } from '#shared/types/model'
import { bulanDari, hariIniWIB, tambahBulan } from '#shared/utils/waktu'

const model = defineModel<KodePeriode>({ required: true })
const buka = ref(false)
const akar = ref<HTMLElement | null>(null)
const bulanIni = bulanDari(hariIniWIB())
const pilihanBulan = ref(model.value.startsWith('bulan:') ? model.value.slice(6) : bulanIni)

const label = computed(() => {
  if (model.value === 'bulan-ini') return 'Bulan ini'
  if (model.value === '3-bulan') return '3 bulan'
  if (model.value === '12-bulan') return '12 bulan'
  return formatBulan(model.value.slice(6), true)
})

function pilih(k: KodePeriode) {
  model.value = k
  buka.value = false
}
function geserBulan(n: number) {
  const b = tambahBulan(pilihanBulan.value, n)
  if (b > bulanIni) return
  pilihanBulan.value = b
}
function terapkanBulan() {
  pilih(pilihanBulan.value === bulanIni ? 'bulan-ini' : (`bulan:${pilihanBulan.value}` as KodePeriode))
}

function klikLuar(e: MouseEvent) {
  if (akar.value && !akar.value.contains(e.target as Node)) buka.value = false
}
function esc(e: KeyboardEvent) {
  if (e.key === 'Escape') buka.value = false
}
onMounted(() => {
  document.addEventListener('click', klikLuar)
  document.addEventListener('keydown', esc)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', klikLuar)
  document.removeEventListener('keydown', esc)
})
</script>

<template>
  <div ref="akar" class="relative">
    <button
      type="button"
      class="flex items-center gap-2 rounded-full bg-surface border border-border pl-2 pr-4 min-h-11 font-medium text-sm hover:bg-surface-2"
      :aria-expanded="buka"
      aria-haspopup="dialog"
      @click="buka = !buka"
    >
      <span class="ikon-bulat size-8"><AppIcon nama="kalender" :ukuran="16" /></span>
      {{ label }}
      <AppIcon nama="bawah" :ukuran="16" class="text-muted" />
    </button>

    <Transition name="fade">
      <div
        v-if="buka"
        role="dialog"
        aria-label="Pilih periode"
        class="absolute right-0 z-40 mt-2 w-72 rounded-3xl bg-surface-2 border border-border-strong p-3 shadow-2xl shadow-black/50"
      >
        <div class="grid grid-cols-3 gap-1.5">
          <button
            v-for="o in [
              { k: 'bulan-ini', l: 'Bulan ini' },
              { k: '3-bulan', l: '3 bulan' },
              { k: '12-bulan', l: '12 bulan' },
            ] as const"
            :key="o.k"
            type="button"
            class="rounded-2xl min-h-11 text-sm font-semibold"
            :class="model === o.k ? 'bg-primary text-white' : 'bg-surface-3 hover:bg-surface text-text'"
            @click="pilih(o.k)"
          >
            {{ o.l }}
          </button>
        </div>
        <div class="mt-3 rounded-2xl bg-surface p-2">
          <div class="label px-1 pb-2">Bulan tertentu</div>
          <div class="flex items-center gap-1">
            <button type="button" class="ikon-bulat size-11" aria-label="Bulan sebelumnya" @click="geserBulan(-1)">
              <AppIcon nama="kiri" :ukuran="18" />
            </button>
            <div class="flex-1 text-center font-semibold text-sm">{{ formatBulan(pilihanBulan) }}</div>
            <button
              type="button"
              class="ikon-bulat size-11 disabled:opacity-30"
              aria-label="Bulan berikutnya"
              :disabled="pilihanBulan >= bulanIni"
              @click="geserBulan(1)"
            >
              <AppIcon nama="kanan" :ukuran="18" />
            </button>
          </div>
          <button type="button" class="btn-primer w-full mt-2 min-h-11 text-sm" @click="terapkanBulan">Tampilkan</button>
        </div>
      </div>
    </Transition>
  </div>
</template>
