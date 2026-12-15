<script setup lang="ts">
import type { DaftarTransaksiRespons, Transaksi } from '#shared/types/model'
import { JENIS, LABEL_JENIS } from '#shared/utils/skema'

useHead({ title: 'Riwayat' })

const api = useApi()
const toast = useToast()
const { konfirmasi } = useKonfirmasi()

const BATAS = 50
const filter = reactive({ bulan: '', tipe: '', jenis: '', q: '' })
const items = ref<Transaksi[]>([])
const totalHarian = ref<DaftarTransaksiRespons['totalHarian']>({})
const total = ref(0)
const adaLagi = ref(false)
const memuat = ref(false)
const galat = ref('')
const sedangEdit = ref<Transaksi | null>(null)
const bulanIni = hariIniWIB().slice(0, 7)
const daftarBulanFilter = Array.from({ length: 36 }, (_, i) => tambahBulan(bulanIni, -i))

async function muat(tambah = false) {
  memuat.value = true
  try {
    const r = await api<DaftarTransaksiRespons>('/api/transaksi', {
      query: { ...filter, offset: tambah ? items.value.length : 0, limit: BATAS },
    })
    items.value = tambah ? [...items.value, ...r.items] : r.items
    totalHarian.value = tambah ? { ...totalHarian.value, ...r.totalHarian } : r.totalHarian
    total.value = r.total
    adaLagi.value = r.adaLagi
    galat.value = ''
  } catch (err) {
    galat.value = pesanError(err)
  } finally {
    memuat.value = false
  }
}

let tunda: ReturnType<typeof setTimeout> | undefined
watch(
  () => ({ ...filter }),
  (baru, lama) => {
    if (baru.tipe === 'pemasukan' && filter.jenis) filter.jenis = ''
    clearTimeout(tunda)
    tunda = setTimeout(() => muat(), baru.q !== lama.q ? 350 : 0)
  },
)
onMounted(() => muat())

const grup = computed(() => {
  const g: { tanggal: string; items: Transaksi[] }[] = []
  for (const t of items.value) {
    const akhir = g[g.length - 1]
    if (akhir && akhir.tanggal === t.tanggal) akhir.items.push(t)
    else g.push({ tanggal: t.tanggal, items: [t] })
  }
  return g
})
const adaFilter = computed(() => !!(filter.bulan || filter.tipe || filter.jenis || filter.q))
function resetFilter() {
  Object.assign(filter, { bulan: '', tipe: '', jenis: '', q: '' })
}

async function hapus(t: Transaksi) {
  const ok = await konfirmasi({
    judul: 'Hapus transaksi ini?',
    pesan: `${t.keterangan || (t.jenis ? LABEL_JENIS[t.jenis] : 'Pemasukan')} · ${formatRupiah(t.nominal)} · ${formatTanggal(t.tanggal)}`,
    teksYa: 'Hapus',
    bahaya: true,
  })
  if (!ok) return
  try {
    await api(`/api/transaksi/${t.id}`, { method: 'DELETE' })
    toast.sukses('Transaksi dihapus')
    await muat()
  } catch (err) {
    toast.error(pesanError(err))
  }
}
async function hapusDariEdit() {
  const t = sedangEdit.value
  if (!t) return
  sedangEdit.value = null
  await hapus(t)
}
async function setelahEdit() {
  sedangEdit.value = null
  await muat()
}
</script>

<template>
  <div class="mx-auto max-w-4xl">
    <header class="mb-4 lg:mb-5">
      <h1 class="text-2xl lg:text-[28px] font-bold">Riwayat</h1>
      <p class="text-sm text-muted mt-0.5">{{ total }} transaksi{{ adaFilter ? ' sesuai filter' : '' }}</p>
    </header>

    <!-- Filter -->
    <div class="kartu p-3 lg:p-4 mb-3 lg:mb-4 flex flex-col gap-2.5">
      <div class="relative">
        <AppIcon nama="cari" :ukuran="18" class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          v-model="filter.q"
          type="search"
          class="input pl-11 min-h-12"
          placeholder="Cari keterangan…"
          aria-label="Cari keterangan"
          maxlength="100"
        />
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <select v-model="filter.bulan" class="input min-h-12 text-sm px-3 col-span-2 sm:col-span-1" aria-label="Filter bulan">
          <option value="">Semua bulan</option>
          <option v-for="b in daftarBulanFilter" :key="b" :value="b">{{ formatBulan(b) }}</option>
        </select>
        <select v-model="filter.tipe" class="input min-h-12 text-sm px-3" aria-label="Filter tipe">
          <option value="">Semua tipe</option>
          <option value="pengeluaran">Pengeluaran</option>
          <option value="pemasukan">Pemasukan</option>
        </select>
        <select v-model="filter.jenis" class="input min-h-12 text-sm px-3" aria-label="Filter jenis" :disabled="filter.tipe === 'pemasukan'">
          <option value="">Semua jenis</option>
          <option v-for="j in JENIS" :key="j" :value="j">{{ LABEL_JENIS[j] }}</option>
        </select>
      </div>
      <button v-if="adaFilter" type="button" class="self-start text-sm text-primary-soft py-1 px-1 hover:underline" @click="resetFilter">
        Hapus filter
      </button>
    </div>

    <p v-if="galat" role="alert" class="mb-3 text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galat }}</p>

    <div v-if="memuat && !items.length" class="flex flex-col gap-3" aria-busy="true">
      <div v-for="i in 3" :key="i" class="kartu h-36 animate-pulse" />
    </div>

    <div v-else-if="!items.length" class="kartu">
      <EmptyState
        :judul="adaFilter ? 'Tidak ada transaksi yang cocok' : 'Belum ada transaksi'"
        :pesan="adaFilter ? 'Coba ubah atau hapus filter.' : 'Mulai catat dari halaman Catat.'"
      >
        <NuxtLink v-if="!adaFilter" to="/" class="btn-primer mt-2">Catat transaksi</NuxtLink>
      </EmptyState>
    </div>

    <div v-else class="flex flex-col gap-3" :class="memuat ? 'opacity-70' : ''">
      <section v-for="g in grup" :key="g.tanggal" class="kartu py-3 lg:py-4">
        <div class="flex items-center justify-between gap-2 pb-1 border-b border-border">
          <h2 class="text-sm font-semibold">{{ formatTanggalPanjang(g.tanggal) }}</h2>
          <div class="flex gap-3 text-xs tabular-nums font-semibold">
            <span v-if="totalHarian[g.tanggal]?.pemasukan" class="text-success">+{{ formatRupiahRingkas(totalHarian[g.tanggal]!.pemasukan) }}</span>
            <span v-if="totalHarian[g.tanggal]?.pengeluaran" class="text-danger">−{{ formatRupiahRingkas(totalHarian[g.tanggal]!.pengeluaran) }}</span>
          </div>
        </div>
        <div class="divide-y divide-border">
          <TransaksiItem v-for="t in g.items" :key="t.id" :t="t" aksi @edit="sedangEdit = $event" @hapus="hapus" />
        </div>
      </section>
      <button v-if="adaLagi" type="button" class="btn-sekunder w-full" :disabled="memuat" @click="muat(true)">
        <AppIcon v-if="memuat" nama="memuat" class="animate-spin" />
        Muat lebih banyak
      </button>
    </div>

    <ModalSheet :buka="!!sedangEdit" judul="Ubah transaksi" @tutup="sedangEdit = null">
      <TransaksiForm v-if="sedangEdit" :key="sedangEdit.id" :transaksi="sedangEdit" @tersimpan="setelahEdit" @batal="sedangEdit = null" />
      <button v-if="sedangEdit" type="button" class="btn-bahaya w-full mt-3" @click="hapusDariEdit">
        <AppIcon nama="hapus" :ukuran="18" /> Hapus transaksi
      </button>
    </ModalSheet>
  </div>
</template>
