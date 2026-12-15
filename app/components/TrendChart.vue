<script setup lang="ts">
// Area chart halus 2 seri (pemasukan vs pengeluaran) + garis vertikal penanda & tooltip kartu gelap.
import { jalurHalus, skalaAtas, useLebar } from '~/utils/kurva'

const props = defineProps<{
  data: { kunci: string; label: string; pemasukan: number; pengeluaran: number }[]
  /** Label sumbu X singkat (mis. tanggal saja). */
  labelX?: (d: { kunci: string; label: string }, i: number) => string
}>()

const wadah = ref<HTMLElement | null>(null)
const lebar = useLebar(wadah)
const TINGGI = 240
const PAD = { kiri: 48, kanan: 12, atas: 16, bawah: 28 }
const aktif = ref<number | null>(null)
const uid = useId()

const maks = computed(() => skalaAtas(Math.max(0, ...props.data.flatMap((d) => [d.pemasukan, d.pengeluaran]))))
const lebarPlot = computed(() => Math.max(10, lebar.value - PAD.kiri - PAD.kanan))
const tinggiPlot = TINGGI - PAD.atas - PAD.bawah

function x(i: number) {
  const n = props.data.length
  return PAD.kiri + (n <= 1 ? lebarPlot.value / 2 : (i / (n - 1)) * lebarPlot.value)
}
function y(v: number) {
  return PAD.atas + tinggiPlot - (v / maks.value) * tinggiPlot
}

function seri(k: 'pemasukan' | 'pengeluaran') {
  const t = props.data.map((d, i) => ({ x: x(i), y: y(d[k]) }))
  const garis = jalurHalus(t)
  const dasar = PAD.atas + tinggiPlot
  const area = t.length ? `${garis}L${t[t.length - 1]!.x},${dasar}L${t[0]!.x},${dasar}Z` : ''
  return { garis, area }
}
const masuk = computed(() => seri('pemasukan'))
const keluar = computed(() => seri('pengeluaran'))

const gridY = computed(() => [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: maks.value * f, y: y(maks.value * f) })))

const labelSumbuX = computed(() => {
  const n = props.data.length
  const muat = Math.max(2, Math.floor(lebarPlot.value / 52))
  const langkah = Math.max(1, Math.ceil(n / muat))
  return props.data
    .map((d, i) => ({ i, teks: props.labelX ? props.labelX(d, i) : d.label }))
    .filter(({ i }) => i % langkah === 0 || i === n - 1)
    .filter(({ i }, j, arr) => !(i === n - 1 && j > 0 && i - arr[j - 1]!.i < langkah * 0.6))
})

function arahkan(e: PointerEvent) {
  const r = (e.currentTarget as SVGElement).getBoundingClientRect()
  const px = e.clientX - r.left
  const n = props.data.length
  if (!n) return
  const i = n <= 1 ? 0 : Math.round(((px - PAD.kiri) / lebarPlot.value) * (n - 1))
  aktif.value = Math.min(n - 1, Math.max(0, i))
}

const tooltip = computed(() => {
  if (aktif.value === null) return null
  const d = props.data[aktif.value]
  if (!d) return null
  const px = x(aktif.value)
  const kiri = px > lebar.value - 170
  return { d, px, kiri }
})
</script>

<template>
  <div ref="wadah" class="relative w-full select-none" :style="{ height: `${TINGGI}px` }">
    <svg
      v-if="lebar > 0"
      :width="lebar"
      :height="TINGGI"
      class="block touch-pan-y"
      role="img"
      aria-label="Grafik tren pemasukan dan pengeluaran"
      @pointermove="arahkan"
      @pointerdown="arahkan"
      @pointerleave="aktif = null"
    >
      <defs>
        <pattern :id="`${uid}-arsir`" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="rgb(139 124 246 / 0.35)" stroke-width="1.5" />
        </pattern>
        <linearGradient :id="`${uid}-gu`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5B4BE8" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#5B4BE8" stop-opacity="0.02" />
        </linearGradient>
        <linearGradient :id="`${uid}-gh`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7EE8A2" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#7EE8A2" stop-opacity="0" />
        </linearGradient>
      </defs>

      <g>
        <template v-for="g in gridY" :key="g.v">
          <line :x1="PAD.kiri" :x2="lebar - PAD.kanan" :y1="g.y" :y2="g.y" stroke="rgb(255 255 255 / 0.05)" />
          <text :x="PAD.kiri - 8" :y="g.y + 4" text-anchor="end" class="fill-muted text-[11px]">
            {{ formatRupiahRingkas(g.v, false) }}
          </text>
        </template>
      </g>

      <!-- Pengeluaran: area arsir ungu -->
      <path :d="keluar.area" :fill="`url(#${uid}-gu)`" />
      <path :d="keluar.area" :fill="`url(#${uid}-arsir)`" />
      <path :d="keluar.garis" fill="none" stroke="#8B7CF6" stroke-width="2.5" stroke-linecap="round" />
      <!-- Pemasukan: garis hijau -->
      <path :d="masuk.area" :fill="`url(#${uid}-gh)`" />
      <path :d="masuk.garis" fill="none" stroke="#7EE8A2" stroke-width="2.5" stroke-linecap="round" />

      <text
        v-for="l in labelSumbuX"
        :key="l.i"
        :x="x(l.i)"
        :y="TINGGI - 8"
        text-anchor="middle"
        class="text-[11px]"
        :class="aktif === l.i ? 'fill-text font-semibold' : 'fill-muted'"
      >
        {{ l.teks }}
      </text>

      <g v-if="tooltip">
        <line :x1="tooltip.px" :x2="tooltip.px" :y1="PAD.atas - 6" :y2="PAD.atas + tinggiPlot" stroke="#F4F4F6" stroke-width="1.5" />
        <circle :cx="tooltip.px" :cy="y(tooltip.d.pemasukan)" r="5" fill="#7EE8A2" stroke="#17171D" stroke-width="2" />
        <circle :cx="tooltip.px" :cy="y(tooltip.d.pengeluaran)" r="5" fill="#8B7CF6" stroke="#17171D" stroke-width="2" />
      </g>
    </svg>

    <div
      v-if="tooltip"
      class="pointer-events-none absolute top-2 z-10 rounded-2xl bg-surface-2/95 border border-border-strong px-3 py-2.5 text-xs shadow-xl shadow-black/40 backdrop-blur"
      :style="tooltip.kiri ? { right: `${lebar - tooltip.px + 12}px` } : { left: `${tooltip.px + 12}px` }"
    >
      <div class="text-muted mb-1.5">{{ tooltip.d.label }}</div>
      <div class="flex items-center gap-2 font-semibold tabular-nums">
        <span class="size-2 rounded-full bg-success" />{{ formatRupiah(tooltip.d.pemasukan) }}
      </div>
      <div class="flex items-center gap-2 font-semibold tabular-nums mt-1">
        <span class="size-2 rounded-full bg-primary-soft" />{{ formatRupiah(tooltip.d.pengeluaran) }}
      </div>
    </div>
  </div>
</template>
