<script setup lang="ts">
// Form transaksi — dipakai di halaman Input, Catat cepat (dashboard), dan Edit (riwayat).
import type { Transaksi } from '#shared/types/model'
import {
  KETERANGAN_MAKS,
  LABEL_JENIS,
  JENIS,
  pesanZod,
  skemaTransaksiInput,
  type Jenis,
  type Tipe,
} from '#shared/utils/skema'
import { hariIniWIB } from '#shared/utils/waktu'

const props = withDefaults(
  defineProps<{
    /** Bila diisi: mode edit. */
    transaksi?: Transaksi | null
    /** Tampilan ringkas (kartu Catat cepat). */
    ringkas?: boolean
    /** Tombol Simpan menempel di bawah layar (mobile, halaman Input). */
    tombolMenempel?: boolean
  }>(),
  { transaksi: null, ringkas: false, tombolMenempel: false },
)
const emit = defineEmits<{ tersimpan: [t: Transaksi]; batal: [] }>()

const api = useApi()
const toast = useToast()
const uid = useId()

function buatRequestId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return crypto.randomUUID()
  // Cadangan untuk konteks non-HTTPS
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  b[6] = (b[6]! & 0x0f) | 0x40
  b[8] = (b[8]! & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const tipe = ref<Tipe>(props.transaksi?.tipe ?? 'pengeluaran')
const jenis = ref<Jenis | null>(props.transaksi?.jenis ?? null)
const nominal = ref<number | null>(props.transaksi?.nominal ?? null)
const keterangan = ref(props.transaksi?.keterangan ?? '')
const tanggal = ref(props.transaksi?.tanggal ?? hariIniWIB())
const requestId = ref(buatRequestId())
const mengirim = ref(false)
const pesanGagal = ref('')
const hariIni = ref(hariIniWIB())

watch(tipe, (t) => {
  if (t === 'pemasukan') jenis.value = null
})

const data = computed(() => ({
  tipe: tipe.value,
  ...(tipe.value === 'pengeluaran' ? { jenis: jenis.value } : {}),
  nominal: nominal.value ?? 0,
  keterangan: keterangan.value,
  tanggal: tanggal.value,
}))
const validasi = computed(() => skemaTransaksiInput.safeParse(data.value))
const valid = computed(() => validasi.value.success && tanggal.value <= hariIni.value)
const pesanValidasi = computed(() => {
  if (tanggal.value > hariIni.value) return 'Tanggal tidak boleh di masa depan'
  if (!validasi.value.success && keterangan.value && /^[=+\-@]/.test(keterangan.value.trim())) {
    return pesanZod(validasi.value.error)
  }
  return ''
})

const opsiTipe = [
  { nilai: 'pengeluaran' as const, label: 'Pengeluaran', ikon: 'pengeluaran', warna: 'danger' as const },
  { nilai: 'pemasukan' as const, label: 'Pemasukan', ikon: 'pemasukan', warna: 'success' as const },
]
const opsiJenis = JENIS.map((j) => ({ nilai: j, label: LABEL_JENIS[j] }))

async function simpan() {
  if (!valid.value || mengirim.value) return
  mengirim.value = true
  pesanGagal.value = ''
  try {
    let hasil: Transaksi
    if (props.transaksi) {
      const r = await api<{ transaksi: Transaksi }>(`/api/transaksi/${props.transaksi.id}`, {
        method: 'PUT',
        body: data.value,
      })
      hasil = r.transaksi
      toast.sukses('Perubahan tersimpan')
    } else {
      const r = await api<{ transaksi: Transaksi }>('/api/transaksi', {
        method: 'POST',
        body: { ...data.value, requestId: requestId.value },
      })
      hasil = r.transaksi
      toast.sukses('Tersimpan')
      // Reset: tipe & jenis dipertahankan; nominal, keterangan dikosongkan; tanggal kembali ke hari ini.
      nominal.value = null
      keterangan.value = ''
      hariIni.value = hariIniWIB()
      tanggal.value = hariIni.value
      requestId.value = buatRequestId()
    }
    emit('tersimpan', hasil)
  } catch (err) {
    // Isi form TIDAK hilang saat gagal.
    pesanGagal.value = pesanError(err)
  } finally {
    mengirim.value = false
  }
}
</script>

<template>
  <form class="flex flex-col" :class="ringkas ? 'gap-3' : 'gap-4'" novalidate @submit.prevent="simpan">
    <SegmentedToggle v-model="tipe" :opsi="opsiTipe" label="Tipe transaksi" :kecil="ringkas" />

    <Transition name="fade">
      <div v-if="tipe === 'pengeluaran'" class="flex flex-col gap-2">
        <span :id="`${uid}-jenis`" class="label">Jenis pengeluaran</span>
        <SegmentedToggle
          v-model="jenis"
          :opsi="opsiJenis"
          label="Jenis pengeluaran"
          :aria-labelledby="`${uid}-jenis`"
          kecil
        />
      </div>
    </Transition>

    <div class="flex flex-col gap-2">
      <label :for="`${uid}-nominal`" class="label">Nominal</label>
      <CurrencyInput :id="`${uid}-nominal`" v-model="nominal" :besar="!ringkas" />
    </div>

    <div class="flex flex-col gap-2">
      <div class="flex items-baseline justify-between">
        <label :for="`${uid}-ket`" class="label">Keterangan <span class="text-muted/70">(opsional)</span></label>
        <span class="text-xs text-muted tabular-nums">{{ keterangan.length }}/{{ KETERANGAN_MAKS }}</span>
      </div>
      <input
        :id="`${uid}-ket`"
        v-model="keterangan"
        type="text"
        class="input"
        :maxlength="KETERANGAN_MAKS"
        placeholder="cth. beli jajanan, gaji, beli motor"
        autocomplete="off"
        enterkeyhint="done"
      />
    </div>

    <div class="flex flex-col gap-2">
      <label :for="`${uid}-tgl`" class="label">Tanggal</label>
      <input :id="`${uid}-tgl`" v-model="tanggal" type="date" class="input" :max="hariIni" required />
    </div>

    <p v-if="pesanValidasi" class="text-sm text-warning flex items-center gap-2">
      <AppIcon nama="peringatan" :ukuran="16" /> {{ pesanValidasi }}
    </p>
    <p v-if="pesanGagal" role="alert" class="text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3 flex items-start gap-2">
      <AppIcon nama="peringatan" :ukuran="18" class="mt-0.5" /> {{ pesanGagal }}
    </p>

    <div
      :class="
        tombolMenempel
          ? 'max-lg:fixed max-lg:inset-x-0 max-lg:z-30 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] max-lg:px-4 max-lg:pb-3 max-lg:pt-3 max-lg:bg-gradient-to-t max-lg:from-bg max-lg:via-bg/95 max-lg:to-transparent'
          : ''
      "
    >
      <div class="flex gap-3">
        <button v-if="transaksi" type="button" class="btn-sekunder flex-1" @click="emit('batal')">Batal</button>
        <button type="submit" class="btn-primer flex-[2] w-full" :class="ringkas ? '' : 'min-h-[56px] text-base'" :disabled="!valid || mengirim">
          <AppIcon v-if="mengirim" nama="memuat" class="animate-spin" />
          <AppIcon v-else nama="centang" />
          {{ mengirim ? 'Menyimpan…' : transaksi ? 'Simpan perubahan' : 'Simpan' }}
        </button>
      </div>
    </div>
  </form>
</template>
