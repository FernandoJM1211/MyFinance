import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

// Kurva halus "monotone cubic" (Fritsch–Carlson): mulus tanpa melampaui titik data (tidak turun di bawah 0).
export interface Titik {
  x: number
  y: number
}

export function jalurHalus(t: Titik[]): string {
  const n = t.length
  if (n === 0) return ''
  if (n === 1) return `M${t[0]!.x},${t[0]!.y}`
  if (n === 2) return `M${t[0]!.x},${t[0]!.y}L${t[1]!.x},${t[1]!.y}`

  const dx: number[] = []
  const m: number[] = []
  for (let i = 0; i < n - 1; i++) {
    dx.push(t[i + 1]!.x - t[i]!.x)
    m.push((t[i + 1]!.y - t[i]!.y) / (dx[i] || 1))
  }
  const tan: number[] = [m[0]!]
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1]! * m[i]! <= 0) tan.push(0)
    else {
      const w1 = 2 * dx[i]! + dx[i - 1]!
      const w2 = dx[i]! + 2 * dx[i - 1]!
      tan.push((w1 + w2) / (w1 / m[i - 1]! + w2 / m[i]!))
    }
  }
  tan.push(m[n - 2]!)

  let d = `M${t[0]!.x},${t[0]!.y}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i]! / 3
    d += `C${t[i]!.x + h},${t[i]!.y + tan[i]! * h} ${t[i + 1]!.x - h},${t[i + 1]!.y - tan[i + 1]! * h} ${t[i + 1]!.x},${t[i + 1]!.y}`
  }
  return d
}

/** Nilai maksimum sumbu Y yang "bulat" (1, 2, 2.5, 5 × 10^n). */
export function skalaAtas(maks: number): number {
  if (maks <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(maks))
  for (const f of [1, 2, 2.5, 5, 10]) if (f * p >= maks) return f * p
  return 10 * p
}

/** Pantau lebar elemen (responsif). */
export function useLebar(el: Ref<HTMLElement | null>) {
  const lebar = ref(0)
  let ro: ResizeObserver | null = null
  onMounted(() => {
    if (!el.value) return
    lebar.value = el.value.clientWidth
    ro = new ResizeObserver(([e]) => {
      if (e) lebar.value = Math.floor(e.contentRect.width)
    })
    ro.observe(el.value)
  })
  onBeforeUnmount(() => ro?.disconnect())
  return lebar
}
