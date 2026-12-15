<script setup lang="ts">
// Satu baris transaksi: ikon/warna tipe, keterangan (atau label jenis), nominal (+ hijau / − merah).
import type { Transaksi } from '#shared/types/model'
import { LABEL_JENIS } from '#shared/utils/skema'

const props = defineProps<{ t: Transaksi; tampilTanggal?: boolean; aksi?: boolean }>()
const emit = defineEmits<{ edit: [t: Transaksi]; hapus: [t: Transaksi] }>()

const judul = computed(() => props.t.keterangan || (props.t.jenis ? LABEL_JENIS[props.t.jenis] : 'Pemasukan'))
// Di HP, tombol aksi disembunyikan: tap baris membuka edit (hapus ada di dalam form edit).
function klikBaris() {
  if (window.matchMedia('(max-width: 639px)').matches) emit('edit', props.t)
}
const sub = computed(() => {
  const bagian = [props.t.tipe === 'pemasukan' ? 'Pemasukan' : LABEL_JENIS[props.t.jenis ?? 'primer']]
  if (props.tampilTanggal) bagian.push(formatTanggal(props.t.tanggal))
  return bagian.join(' · ')
})
</script>

<template>
  <div
    class="flex items-center gap-3 py-3 min-w-0"
    :class="aksi ? 'max-sm:cursor-pointer max-sm:active:bg-surface-2/60 max-sm:-mx-2 max-sm:px-2 max-sm:rounded-2xl' : ''"
    :role="aksi ? 'button' : undefined"
    @click="aksi && klikBaris()"
  >
    <span
      class="inline-flex items-center justify-center size-10 shrink-0 rounded-full"
      :class="t.tipe === 'pemasukan' ? 'bg-success/12 text-success' : 'bg-primary/20 text-primary-soft'"
    >
      <AppIcon :nama="t.tipe" :ukuran="18" />
    </span>
    <div class="min-w-0 flex-1">
      <div class="font-medium truncate">{{ judul }}</div>
      <div class="text-xs text-muted truncate">{{ sub }}</div>
    </div>
    <div class="nominal text-right whitespace-nowrap" :class="t.tipe === 'pemasukan' ? 'text-success' : 'text-danger'">
      {{ t.tipe === 'pemasukan' ? '+' : '−' }}{{ formatRupiah(t.nominal) }}
    </div>
    <div v-if="aksi" class="hidden sm:flex gap-1 -mr-1">
      <button type="button" class="ikon-bulat size-11 bg-transparent hover:bg-surface-2 text-muted hover:text-text" :aria-label="`Ubah ${judul}`" @click.stop="emit('edit', t)">
        <AppIcon nama="pensil" :ukuran="17" />
      </button>
      <button type="button" class="ikon-bulat size-11 bg-transparent hover:bg-danger/15 text-muted hover:text-danger" :aria-label="`Hapus ${judul}`" @click.stop="emit('hapus', t)">
        <AppIcon nama="hapus" :ukuran="17" />
      </button>
    </div>
  </div>
</template>
