<script setup lang="ts">
// Sparkline saldo dari waktu ke waktu (garis hijau halus + titik akhir).
import { jalurHalus, useLebar } from '~/utils/kurva'

const props = withDefaults(defineProps<{ data: { kunci: string; label: string; saldo: number | null }[]; tinggi?: number }>(), {
  tinggi: 96,
})
const wadah = ref<HTMLElement | null>(null)
const lebar = useLebar(wadah)
const uid = useId()
const aktif = ref<number | null>(null)

const titik = computed(() => {
  const ada = props.data.map((d, i) => ({ ...d, i })).filter((d) => d.saldo !== null) as {
    i: number
    label: string
    saldo: number
  }[]
  if (!ada.length || lebar.value <= 0) return []
  const nilai = ada.map((d) => d.saldo)
  const min = Math.min(...nilai)
  const max = Math.max(...nilai)
  const rentang = max - min || Math.abs(max) || 1
  const n = props.data.length
  const pad = 8
  return ada.map((d) => ({
    ...d,
    x: pad + (n <= 1 ? (lebar.value - 2 * pad) / 2 : (d.i / (n - 1)) * (lebar.value - 2 * pad)),
    y: pad + (1 - (d.saldo - min) / rentang) * (props.tinggi - 2 * pad),
  }))
})
const garis = computed(() => jalurHalus(titik.value))
const area = computed(() => {
  const t = titik.value
  if (t.length < 2) return ''
  return `${garis.value}L${t[t.length - 1]!.x},${props.tinggi}L${t[0]!.x},${props.tinggi}Z`
})
const terakhir = computed(() => titik.value[titik.value.length - 1])
const sorot = computed(() => (aktif.value === null ? null : titik.value[aktif.value]))

function arahkan(e: PointerEvent) {
  const t = titik.value
  if (!t.length) return
  const r = (e.currentTarget as SVGElement).getBoundingClientRect()
  const px = e.clientX - r.left
  let best = 0
  t.forEach((p, i) => {
    if (Math.abs(p.x - px) < Math.abs(t[best]!.x - px)) best = i
  })
  aktif.value = best
}
</script>

<template>
  <div ref="wadah" class="relative w-full" :style="{ height: `${tinggi}px` }">
    <svg
      v-if="lebar > 0 && titik.length"
      :width="lebar"
      :height="tinggi"
      class="block overflow-visible touch-pan-y"
      role="img"
      aria-label="Grafik saldo"
      @pointermove="arahkan"
      @pointerdown="arahkan"
      @pointerleave="aktif = null"
    >
      <defs>
        <linearGradient :id="`${uid}-g`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7EE8A2" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#7EE8A2" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path :d="area" :fill="`url(#${uid}-g)`" />
      <path :d="garis" fill="none" stroke="#7EE8A2" stroke-width="2" stroke-linecap="round" />
      <circle v-if="terakhir && !sorot" :cx="terakhir.x" :cy="terakhir.y" r="4" fill="#F4F4F6" />
      <g v-if="sorot">
        <line :x1="sorot.x" :x2="sorot.x" y1="0" :y2="tinggi" stroke="rgb(255 255 255 / 0.25)" />
        <circle :cx="sorot.x" :cy="sorot.y" r="4.5" fill="#7EE8A2" stroke="#17171D" stroke-width="2" />
      </g>
    </svg>
    <div
      v-if="sorot"
      class="pointer-events-none absolute -top-2 -translate-y-full rounded-xl bg-surface-2 border border-border-strong px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg"
      :style="{ left: `clamp(0px, ${sorot.x - 60}px, calc(100% - 130px))` }"
    >
      <span class="text-muted">{{ sorot.label }}</span>
      <div class="font-semibold tabular-nums" :class="sorot.saldo < 0 ? 'text-danger' : ''">{{ formatRupiah(sorot.saldo) }}</div>
    </div>
  </div>
</template>
