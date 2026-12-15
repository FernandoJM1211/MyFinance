<script setup lang="ts">
// Bar vertikal membulat; bulan aktif ungu + tooltip (gaya "Monthly income" di referensi).
const props = defineProps<{ data: { bulan: string; label: string; total: number; aktif: boolean }[] }>()

const maks = computed(() => Math.max(1, ...props.data.map((d) => d.total)))
const pilih = ref<number | null>(null)
const kecil = ref(false)
onMounted(() => {
  // 6 bulan saat kolom sempit (HP & desktop 3 kolom), 12 bulan saat lebar
  const mq = window.matchMedia('(max-width: 639px), (min-width: 1024px) and (max-width: 1535px)')
  kecil.value = mq.matches
  mq.addEventListener('change', (e) => (kecil.value = e.matches))
})
const tampil = computed(() => {
  const i = pilih.value ?? props.data.findIndex((d) => d.aktif)
  return i >= 0 ? { i, d: props.data[i]! } : null
})
</script>

<template>
  <div class="relative">
    <div class="flex items-end gap-1.5 sm:gap-2 h-44 pt-14" role="list" aria-label="Pengeluaran per bulan">
      <button
        v-for="(d, i) in data"
        :key="d.bulan"
        type="button"
        role="listitem"
        class="group relative flex-1 h-full flex-col justify-end items-center min-w-0"
        :class="i < data.length - 6 ? 'hidden sm:flex lg:hidden 2xl:flex' : 'flex'"
        :aria-label="`${formatBulan(d.bulan)}: ${formatRupiah(d.total)}`"
        @pointerenter="pilih = i"
        @pointerleave="pilih = null"
        @focus="pilih = i"
        @blur="pilih = null"
        @click="pilih = i"
      >
        <span class="arsir absolute inset-x-0 bottom-0 top-0 rounded-full opacity-60" />
        <span
          class="relative w-full rounded-full transition-all duration-300"
          :class="
            d.aktif
              ? 'bg-gradient-to-b from-primary-soft to-primary'
              : tampil?.i === i
                ? 'bg-surface-3'
                : 'bg-gradient-to-b from-[#2e2e38] to-surface-2'
          "
          :style="{ height: `${Math.max(8, (d.total / maks) * 100)}%` }"
        />
      </button>
    </div>
    <div class="flex gap-1.5 sm:gap-2 mt-2">
      <span
        v-for="(d, i) in data"
        :key="d.bulan"
        class="flex-1 text-center text-[11px] truncate"
        :class="[d.aktif ? 'text-text font-semibold' : 'text-muted', i < data.length - 6 ? 'hidden sm:block lg:hidden 2xl:block' : '']"
      >
        {{ d.label }}
      </span>
    </div>
    <div
      v-if="tampil"
      class="pointer-events-none absolute top-0 rounded-2xl bg-surface-2 border border-border-strong px-3 py-2 text-xs shadow-lg shadow-black/40 whitespace-nowrap"
      :style="{
        left: `clamp(0px, calc(${((tampil.i + 0.5) / data.length) * 100}% - 60px), calc(100% - 130px))`,
        ...(kecil ? { left: `clamp(0px, calc(${((tampil.i - (data.length - 6) + 0.5) / 6) * 100}% - 60px), calc(100% - 130px))` } : {}),
      }"
    >
      <div class="flex items-center gap-1.5 font-semibold tabular-nums">
        <span class="size-2 rounded-full" :class="tampil.d.aktif ? 'bg-primary-soft' : 'bg-muted'" />
        {{ formatRupiah(tampil.d.total) }}
      </div>
      <div class="text-muted mt-0.5">{{ formatBulan(tampil.d.bulan) }}</div>
    </div>
  </div>
</template>
