<script setup lang="ts">
// Chip % perubahan vs periode sebelumnya. Hijau = membaik, merah = memburuk.
// `naikBuruk` untuk pengeluaran (naik = merah).
const props = defineProps<{ nilai: number | null; naikBuruk?: boolean }>()
const membaik = computed(() => {
  if (props.nilai === null || props.nilai === 0) return null
  return props.naikBuruk ? props.nilai < 0 : props.nilai > 0
})
</script>

<template>
  <span
    class="chip"
    :class="membaik === null ? 'bg-surface-3 text-muted' : membaik ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'"
    :title="nilai === null ? 'Tidak ada data periode sebelumnya' : 'Dibanding periode sebelumnya'"
  >
    <template v-if="nilai === null">–</template>
    <template v-else>
      <span aria-hidden="true">{{ nilai > 0 ? '▲' : nilai < 0 ? '▼' : '' }}</span>
      {{ formatPersen(nilai) }}
    </template>
  </span>
</template>
