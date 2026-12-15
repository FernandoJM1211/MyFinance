<script setup lang="ts">
// Input rupiah: ketik `1250000` → tampil `1.250.000` dengan prefix Rp; emit integer (atau null bila kosong).
// Hanya menerima digit; posisi kursor dipertahankan relatif terhadap jumlah digit di kirinya.
import { NOMINAL_MAKS } from '#shared/utils/skema'

const props = withDefaults(
  defineProps<{
    id?: string
    placeholder?: string
    besar?: boolean
    izinkanNegatif?: boolean
    disabled?: boolean
    ariaLabel?: string
  }>(),
  { id: undefined, ariaLabel: undefined, placeholder: '0', besar: false, izinkanNegatif: false },
)
const model = defineModel<number | null>({ required: true })
const el = ref<HTMLInputElement | null>(null)
const negatif = ref(false)

function format(n: number | null): string {
  if (n === null || Number.isNaN(n)) return ''
  return new Intl.NumberFormat('id-ID').format(Math.abs(n))
}

const tampilan = ref(format(model.value))
negatif.value = (model.value ?? 0) < 0

watch(model, (v) => {
  // Sinkron dari luar (mis. form direset / data edit dimuat)
  const sekarang = parse(tampilan.value)
  if (v !== sekarang) {
    tampilan.value = format(v)
    negatif.value = (v ?? 0) < 0
  }
})

function parse(s: string): number | null {
  const digit = s.replace(/\D/g, '')
  if (!digit) return null
  const n = Number(digit)
  return negatif.value && props.izinkanNegatif ? -n : n
}

function onInput(e: Event) {
  const input = e.target as HTMLInputElement
  const mentah = input.value
  if (props.izinkanNegatif && mentah.includes('-')) negatif.value = !negatif.value
  const kursor = input.selectionStart ?? mentah.length
  const digitKiri = mentah.slice(0, kursor).replace(/\D/g, '').length

  let digit = mentah.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  const maksDigit = String(NOMINAL_MAKS).length
  if (digit.length > maksDigit) digit = digit.slice(0, maksDigit)
  if (Number(digit) > NOMINAL_MAKS) digit = String(NOMINAL_MAKS)

  const baru = digit ? new Intl.NumberFormat('id-ID').format(Number(digit)) : ''
  tampilan.value = baru
  input.value = baru
  model.value = parse(baru)

  // Kembalikan kursor setelah digit ke-`digitKiri`
  let pos = 0
  let hitung = 0
  while (pos < baru.length && hitung < digitKiri) {
    if (/\d/.test(baru[pos]!)) hitung++
    pos++
  }
  requestAnimationFrame(() => {
    if (document.activeElement === input) input.setSelectionRange(pos, pos)
  })
}

function toggleNegatif() {
  negatif.value = !negatif.value
  model.value = parse(tampilan.value)
}

defineExpose({ fokus: () => el.value?.focus() })
</script>

<template>
  <div
    class="input flex items-center gap-2 focus-within:border-primary-soft focus-within:ring-2 focus-within:ring-primary/30"
    :class="[besar ? 'min-h-[64px]' : '', disabled ? 'opacity-50' : '']"
  >
    <button
      v-if="izinkanNegatif"
      type="button"
      class="chip bg-surface-3 min-h-8 px-2.5"
      :aria-pressed="negatif"
      aria-label="Ubah tanda plus/minus"
      @click="toggleNegatif"
    >
      {{ negatif ? '−' : '+' }}
    </button>
    <span class="text-muted font-semibold" :class="besar ? 'text-xl' : ''">Rp</span>
    <input
      :id="id"
      ref="el"
      :value="tampilan"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      enterkeyhint="done"
      :placeholder="placeholder"
      :disabled="disabled"
      :aria-label="ariaLabel"
      class="nominal w-full min-w-0 bg-transparent outline-none placeholder:text-muted/50"
      :class="besar ? 'text-3xl' : 'text-base'"
      @input="onInput"
    />
  </div>
</template>
