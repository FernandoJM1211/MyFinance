<script setup lang="ts">
// 6 titik indikator + keypad angka besar. Mendukung keyboard fisik (angka, Backspace).
const props = withDefaults(defineProps<{ panjang?: number; nonaktif?: boolean; galat?: boolean }>(), {
  panjang: 6,
  nonaktif: false,
  galat: false,
})
const emit = defineEmits<{ selesai: [pin: string] }>()
const pin = ref('')

function tekan(d: string) {
  if (props.nonaktif || pin.value.length >= props.panjang) return
  pin.value += d
  if (pin.value.length === props.panjang) emit('selesai', pin.value)
}
function hapus() {
  if (!props.nonaktif) pin.value = pin.value.slice(0, -1)
}
function reset() {
  pin.value = ''
}
function onKey(e: KeyboardEvent) {
  if (/^\d$/.test(e.key)) tekan(e.key)
  else if (e.key === 'Backspace') hapus()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
defineExpose({ reset })

const TOMBOL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'hapus']
</script>

<template>
  <div class="flex flex-col items-center gap-8">
    <div
      class="flex gap-3.5"
      :class="galat ? 'animate-[getar_0.35s_ease]' : ''"
      role="status"
      :aria-label="`${pin.length} dari ${panjang} digit diisi`"
    >
      <span
        v-for="i in panjang"
        :key="i"
        class="size-3.5 rounded-full transition-all duration-150"
        :class="
          i <= pin.length ? (galat ? 'bg-danger scale-110' : 'bg-primary-soft scale-110') : 'bg-surface-3 border border-border-strong'
        "
      />
    </div>
    <div class="grid grid-cols-3 gap-3 sm:gap-4">
      <template v-for="t in TOMBOL" :key="t || 'kosong'">
        <span v-if="t === ''" />
        <button
          v-else-if="t === 'hapus'"
          type="button"
          class="size-[72px] rounded-full flex items-center justify-center text-muted hover:text-text active:bg-surface-2 disabled:opacity-40"
          aria-label="Hapus satu digit"
          :disabled="nonaktif || !pin.length"
          @click="hapus"
        >
          <AppIcon nama="hapusAngka" :ukuran="26" />
        </button>
        <button
          v-else
          type="button"
          class="size-[72px] rounded-full bg-surface border border-border text-2xl font-semibold tabular-nums hover:bg-surface-2 active:bg-surface-3 active:scale-95 transition disabled:opacity-40"
          :disabled="nonaktif"
          @click="tekan(t)"
        >
          {{ t }}
        </button>
      </template>
    </div>
  </div>
</template>

<style>
@keyframes getar {
  0%,
  100% {
    transform: translateX(0);
  }
  20%,
  60% {
    transform: translateX(-8px);
  }
  40%,
  80% {
    transform: translateX(8px);
  }
}
</style>
