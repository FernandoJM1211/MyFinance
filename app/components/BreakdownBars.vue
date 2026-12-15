<script setup lang="ts">
// Komposisi pengeluaran Primer/Sekunder/Tersier (gaya "Expense Breakdown"):
// 3 bar membulat berdampingan di atas track arsir, label nominal di atas dengan tiang penanda.
import type { Jenis } from '#shared/utils/skema'
import { LABEL_JENIS } from '#shared/utils/skema'

const props = defineProps<{ data: { jenis: Jenis; nominal: number; persen: number }[] }>()

const WARNA: Record<Jenis, string> = {
  primer: 'bg-gradient-to-b from-primary-soft to-primary',
  sekunder: 'bg-[#3b3b47]',
  tersier: 'bg-surface-3 border border-border-strong',
}
const TITIK: Record<Jenis, string> = {
  primer: 'bg-primary-soft',
  sekunder: 'bg-[#6b6b78]',
  tersier: 'bg-surface-3 border border-border-strong',
}
// Lebar segmen proporsional dengan batas minimum agar label tetap terbaca.
const lebar = computed(() => {
  const total = props.data.reduce((s, d) => s + d.nominal, 0)
  return props.data.map((d) => (total ? 12 + (d.persen / 100) * 64 : 100 / 3))
})
</script>

<template>
  <div>
    <div class="flex gap-2 items-end">
      <div v-for="(d, i) in data" :key="d.jenis" class="min-w-0 flex flex-col" :style="{ flexGrow: lebar[i], flexBasis: 0 }">
        <div class="flex flex-col items-start mb-2">
          <span class="chip bg-surface-2 border border-border text-text text-[11px] sm:text-xs whitespace-nowrap">
            {{ formatRupiahRingkas(d.nominal) }}
          </span>
          <span class="ml-1.5 w-px h-5 bg-text/60" />
          <span class="ml-[3px] size-1.5 rounded-full bg-text -mt-0.5" />
        </div>
        <div class="arsir rounded-2xl p-1">
          <div class="h-9 rounded-xl" :class="WARNA[d.jenis]" />
        </div>
      </div>
    </div>
    <ul class="mt-4 grid grid-cols-3 gap-2">
      <li v-for="d in data" :key="d.jenis" class="min-w-0">
        <div class="flex items-center gap-1.5 text-sm font-medium">
          <span class="size-2.5 rounded-full shrink-0" :class="TITIK[d.jenis]" />
          {{ LABEL_JENIS[d.jenis] }}
        </div>
        <div class="text-xs text-muted tabular-nums mt-0.5">{{ formatPersen(d.persen, false) }}</div>
      </li>
    </ul>
  </div>
</template>
