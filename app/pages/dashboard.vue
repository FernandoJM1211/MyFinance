<script setup lang="ts">
import type { Dashboard, KodePeriode } from '#shared/types/model'

useHead({ title: 'Dashboard' })

const api = useApi()
const auth = useAuth()
const route = useRoute()
const router = useRouter()

const periode = ref<KodePeriode>((typeof route.query.periode === 'string' ? route.query.periode : 'bulan-ini') as KodePeriode)
const data = ref<Dashboard | null>(null)
const memuat = ref(false)
const galat = ref('')

async function muat() {
  memuat.value = true
  try {
    data.value = await api<Dashboard>('/api/dashboard', { query: { periode: periode.value } })
    galat.value = ''
  } catch (err) {
    galat.value = pesanError(err)
    if (periode.value !== 'bulan-ini' && (err as ApiError).status === 400) periode.value = 'bulan-ini'
  } finally {
    memuat.value = false
  }
}
watch(periode, (p) => {
  router.replace({ query: p === 'bulan-ini' ? {} : { periode: p } })
  muat()
})
onMounted(muat)

const sapaan = computed(() => {
  const jam = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }).format(new Date()))
  return jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam'
})
const labelSaldo = computed(() =>
  !data.value || data.value.periode.mencakupHariIni ? 'Saldo sekarang' : `Saldo akhir ${formatBulan(data.value.periode.akhir.slice(0, 7), true)}`,
)
const labelX = (d: { kunci: string; label: string }) => (data.value?.periode.granularitas === 'hari' ? String(Number(d.kunci.slice(8))) : d.label.split(' ')[0]!)
</script>

<template>
  <div class="mx-auto max-w-[1400px]">
    <!-- Header -->
    <header class="flex flex-wrap items-end justify-between gap-3 mb-4 lg:mb-5">
      <div class="min-w-0">
        <h1 class="text-2xl lg:text-[28px] font-bold truncate">Halo, {{ auth.status.value?.nama ?? 'kamu' }}!</h1>
        <p class="text-sm text-muted mt-0.5">{{ sapaan }} · {{ formatTanggalPanjang(hariIniWIB()) }}</p>
      </div>
      <PeriodPicker v-model="periode" />
    </header>

    <p v-if="galat" role="alert" class="mb-4 text-sm text-danger bg-danger/10 rounded-2xl px-4 py-3">{{ galat }}</p>

    <div v-if="!data" class="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4" aria-busy="true">
      <div v-for="i in 4" :key="i" class="kartu h-32 animate-pulse" />
      <div class="kartu h-72 col-span-2 lg:col-span-4 animate-pulse" />
    </div>

    <div v-else class="grid grid-cols-2 lg:grid-cols-12 gap-3 lg:gap-4 transition-opacity" :class="memuat ? 'opacity-60' : ''">
      <!-- Catat cepat (kartu sorotan) — desktop saja -->
      <section class="kartu-sorot hidden lg:block lg:col-span-4 lg:row-span-2" aria-labelledby="catat-cepat">
        <div class="flex items-center gap-2 mb-4">
          <span class="ikon-bulat size-8 bg-white/10"><AppIcon nama="plus" :ukuran="16" /></span>
          <h2 id="catat-cepat" class="font-semibold">Catat cepat</h2>
        </div>
        <TransaksiForm ringkas @tersimpan="muat" />
      </section>

      <!-- Kartu statistik -->
      <div class="col-span-2 lg:col-span-8 grid grid-cols-2 gap-3 lg:gap-4">
        <StatCard
          :label="labelSaldo"
          ikon="dompet"
          :nilai="data.kartu.saldo.nilai"
          :perubahan="data.kartu.saldo.perubahan"
          merah-jika-negatif
        />
        <StatCard label="Pemasukan" ikon="pemasukan" :nilai="data.kartu.pemasukan.nilai" :perubahan="data.kartu.pemasukan.perubahan" />
        <StatCard
          label="Pengeluaran"
          ikon="pengeluaran"
          :nilai="data.kartu.pengeluaran.nilai"
          :perubahan="data.kartu.pengeluaran.perubahan"
          naik-buruk
        />
        <StatCard
          label="Arus kas"
          ikon="arus"
          :nilai="data.kartu.arusKas.nilai"
          :perubahan="data.kartu.arusKas.perubahan"
          merah-jika-negatif
          :keterangan="data.kartu.rasioTabungan === null ? 'Rasio tabungan –' : `Rasio tabungan ${formatPersen(data.kartu.rasioTabungan, false)}`"
        />
      </div>

      <!-- Grafik tren -->
      <section class="kartu col-span-2 lg:col-span-8" aria-labelledby="tren">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 id="tren" class="flex items-center gap-2 font-semibold">
            <span class="ikon-bulat size-8"><AppIcon nama="tren" :ukuran="16" /></span> Tren {{ data.periode.label.toLowerCase() }}
          </h2>
          <div class="flex items-center gap-4 text-xs text-muted">
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-full bg-success" />Pemasukan</span>
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-full bg-primary-soft" />Pengeluaran</span>
          </div>
        </div>
        <EmptyState v-if="data.kosong" />
        <TrendChart v-else :data="data.tren" :label-x="labelX" />
      </section>

      <!-- Grafik saldo -->
      <section class="kartu col-span-2 lg:col-span-4 max-lg:order-1" aria-labelledby="saldo-g">
        <h2 id="saldo-g" class="flex items-center gap-2 font-semibold mb-3">
          <span class="ikon-bulat size-8"><AppIcon nama="dompet" :ukuran="16" /></span> Perjalanan saldo
        </h2>
        <div class="rounded-2xl bg-surface-2 border border-border p-4">
          <div class="flex items-center gap-2 mb-1">
            <span class="nominal text-xl" :class="data.kartu.saldo.nilai < 0 ? 'text-danger' : ''">{{ formatRupiah(data.kartu.saldo.nilai) }}</span>
            <ChipPerubahan :nilai="data.kartu.saldo.perubahan" />
          </div>
          <p class="text-xs text-muted mb-4">{{ labelSaldo }}</p>
          <SaldoChart :data="data.saldoSeri" />
        </div>
      </section>

      <!-- Komposisi pengeluaran -->
      <section class="kartu col-span-2 lg:col-span-4" aria-labelledby="komposisi">
        <h2 id="komposisi" class="flex items-center gap-2 font-semibold mb-4">
          <span class="ikon-bulat size-8"><AppIcon nama="pie" :ukuran="16" /></span> Komposisi pengeluaran
        </h2>
        <EmptyState v-if="!data.kartu.pengeluaran.nilai" judul="Belum ada pengeluaran di periode ini" ikon="pie" />
        <BreakdownBars v-else :data="data.komposisi" />
      </section>

      <!-- Pengeluaran per bulan -->
      <section class="kartu col-span-2 lg:col-span-4" aria-labelledby="per-bulan">
        <div class="flex items-start justify-between gap-2 mb-1">
          <h2 id="per-bulan" class="flex items-center gap-2 font-semibold">
            <span class="ikon-bulat size-8"><AppIcon nama="batang" :ukuran="16" /></span> Pengeluaran per bulan
          </h2>
        </div>
        <div class="flex items-center gap-2 mb-2">
          <span class="nominal text-2xl">{{ formatRupiah(data.perBulan.find((b) => b.aktif)?.total ?? 0) }}</span>
          <span class="text-xs text-muted">{{ formatBulan(data.perBulan.find((b) => b.aktif)?.bulan ?? '', true) }}</span>
        </div>
        <MonthlyBars :data="data.perBulan" />
      </section>

      <!-- Rata-rata & terbesar -->
      <section class="kartu col-span-2 lg:col-span-12 max-lg:order-2 grid gap-4 lg:grid-cols-12" aria-label="Rincian pengeluaran">
        <div class="lg:col-span-4 rounded-2xl bg-surface-2 border border-border p-4 flex flex-col justify-center">
          <span class="label">Rata-rata pengeluaran per hari</span>
          <span class="nominal text-2xl mt-1">{{ formatRupiah(data.rataRataHarian) }}</span>
          <span class="text-xs text-muted mt-1">dari {{ data.jumlahHari }} hari · {{ data.periode.label.toLowerCase() }}</span>
        </div>
        <div class="lg:col-span-8 min-w-0">
          <h2 class="font-semibold mb-1">5 pengeluaran terbesar</h2>
          <div v-if="data.terbesar.length" class="divide-y divide-border">
            <TransaksiItem v-for="t in data.terbesar" :key="t.id" :t="t" tampil-tanggal />
          </div>
          <EmptyState v-else judul="Belum ada pengeluaran di periode ini" />
        </div>
      </section>
    </div>
  </div>
</template>
