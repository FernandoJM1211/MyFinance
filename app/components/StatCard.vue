<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    ikon: string
    nilai: number
    perubahan?: number | null
    naikBuruk?: boolean
    keterangan?: string
    merahJikaNegatif?: boolean
  }>(),
  { perubahan: undefined, keterangan: 'vs periode sebelumnya' },
)
</script>

<template>
  <div class="kartu flex flex-col gap-3 min-w-0 justify-between lg:p-5">
    <div class="flex flex-col gap-3 min-w-0">
      <div class="flex items-center gap-2 min-w-0">
        <span class="ikon-bulat size-8"><AppIcon :nama="ikon" :ukuran="16" /></span>
        <span class="label leading-tight">{{ label }}</span>
      </div>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
        <span
          class="nominal text-xl sm:text-2xl lg:text-[28px] leading-tight break-all"
          :class="merahJikaNegatif && nilai < 0 ? 'text-danger' : ''"
          :title="formatRupiah(nilai)"
        >
          <span class="sm:hidden">{{ formatRupiahRingkas(nilai) }}</span>
          <span class="hidden sm:inline">{{ formatRupiah(nilai) }}</span>
        </span>
        <ChipPerubahan v-if="perubahan !== undefined" :nilai="perubahan" :naik-buruk="naikBuruk" />
      </div>
    </div>
    <span class="text-xs text-muted">{{ keterangan }}</span>
  </div>
</template>
