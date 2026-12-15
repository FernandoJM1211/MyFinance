<script setup lang="ts" generic="T extends string">
// Segmented control besar yang mudah di-tap (target ≥ 44px). Navigasi panah kiri/kanan didukung.
const props = defineProps<{
  opsi: { nilai: T; label: string; ikon?: string; warna?: 'primary' | 'success' | 'danger' }[]
  label: string
  kecil?: boolean
}>()
const model = defineModel<T | null>({ required: true })

const WARNA: Record<string, string> = {
  primary: 'bg-primary text-white',
  success: 'bg-success/90 text-[#0b2615]',
  danger: 'bg-danger/90 text-[#2b0b0e]',
}

function onKey(e: KeyboardEvent, i: number) {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  e.preventDefault()
  const n = props.opsi.length
  const j = (i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n
  model.value = props.opsi[j]!.nilai
  ;((e.currentTarget as HTMLElement).parentElement?.children[j] as HTMLElement | undefined)?.focus()
}
</script>

<template>
  <div role="radiogroup" :aria-label="label" class="grid gap-1 rounded-2xl bg-surface-2 p-1 border border-border" :style="{ gridTemplateColumns: `repeat(${opsi.length}, minmax(0, 1fr))` }">
    <button
      v-for="(o, i) in opsi"
      :key="o.nilai"
      type="button"
      role="radio"
      :aria-checked="model === o.nilai"
      :tabindex="model === o.nilai || (model === null && i === 0) ? 0 : -1"
      class="flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors"
      :class="[
        kecil ? 'min-h-11 text-sm' : 'min-h-12 text-[15px]',
        model === o.nilai ? WARNA[o.warna ?? 'primary'] : 'text-muted hover:text-text',
      ]"
      @click="model = o.nilai"
      @keydown="onKey($event, i)"
    >
      <AppIcon v-if="o.ikon" :nama="o.ikon" :ukuran="18" />
      {{ o.label }}
    </button>
  </div>
</template>
