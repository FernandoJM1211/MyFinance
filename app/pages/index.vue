<script setup lang="ts">
// Halaman utama: Input transaksi. Target: mencatat satu transaksi < 15 detik di HP.
import type { RingkasanBeranda } from '#shared/types/model'

useHead({ title: 'Catat' })

const api = useApi()
const ringkasan = ref<RingkasanBeranda | null>(null)
const galat = ref('')

async function muat() {
  try {
    ringkasan.value = await api<RingkasanBeranda>('/api/ringkasan')
    galat.value = ''
  } catch (err) {
    galat.value = pesanError(err)
  }
}
onMounted(muat)
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <header class="mb-4 lg:mb-6 flex items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl lg:text-[28px] font-bold">Catat transaksi</h1>
        <p class="text-sm text-muted mt-0.5">{{ formatTanggalPanjang(hariIniWIB()) }}</p>
      </div>
      <AppLogo :teks="false" class="lg:hidden" />
    </header>

    <div class="grid gap-3 lg:gap-4 lg:grid-cols-12">
      <!-- Ringkasan: di mobile tampil di atas form -->
      <div class="grid grid-cols-2 gap-3 lg:gap-4 lg:col-span-5 lg:order-2 lg:grid-cols-1 content-start">
        <div class="kartu-sorot flex flex-col gap-2 min-w-0">
          <span class="flex items-center gap-2 text-[13px] text-white/75">
            <AppIcon nama="dompet" :ukuran="16" /> Saldo sekarang
          </span>
          <span
            v-if="ringkasan"
            class="nominal text-lg sm:text-2xl lg:text-3xl break-all"
            :class="ringkasan.saldo < 0 ? 'text-danger' : 'text-white'"
          >
            <span class="sm:hidden">{{ formatRupiahRingkas(ringkasan.saldo) }}</span>
            <span class="hidden sm:inline">{{ formatRupiah(ringkasan.saldo) }}</span>
          </span>
          <span v-else class="h-8 w-28 rounded-lg bg-white/10 animate-pulse" />
        </div>
        <div class="kartu flex flex-col gap-2 min-w-0">
          <span class="label flex items-center gap-2"><AppIcon nama="pengeluaran" :ukuran="16" /> Pengeluaran hari ini</span>
          <span v-if="ringkasan" class="nominal text-lg sm:text-2xl lg:text-3xl break-all" :class="ringkasan.pengeluaranHariIni ? 'text-danger' : 'text-text'">
            <span class="sm:hidden">{{ formatRupiahRingkas(ringkasan.pengeluaranHariIni) }}</span>
            <span class="hidden sm:inline">{{ formatRupiah(ringkasan.pengeluaranHariIni) }}</span>
          </span>
          <span v-else class="h-8 w-24 rounded-lg bg-surface-2 animate-pulse" />
        </div>

        <!-- Transaksi terakhir (desktop: kolom kanan) -->
        <section class="kartu col-span-2 lg:col-span-1 hidden lg:block" aria-labelledby="terakhir-d">
          <div class="flex items-center justify-between mb-1">
            <h2 id="terakhir-d" class="font-semibold">Transaksi terakhir</h2>
            <NuxtLink to="/riwayat" class="text-sm text-primary-soft hover:underline">Lihat semua</NuxtLink>
          </div>
          <div v-if="ringkasan?.terakhir.length" class="divide-y divide-border">
            <TransaksiItem v-for="t in ringkasan.terakhir" :key="t.id" :t="t" tampil-tanggal />
          </div>
          <EmptyState v-else-if="ringkasan" judul="Belum ada transaksi" pesan="Catatan pertamamu akan muncul di sini." />
        </section>
      </div>

      <section class="kartu lg:col-span-7 lg:order-1" aria-label="Form transaksi">
        <TransaksiForm tombol-menempel @tersimpan="muat" />
      </section>

      <!-- Transaksi terakhir (mobile: di bawah form) -->
      <section class="kartu lg:hidden" aria-labelledby="terakhir-m">
        <div class="flex items-center justify-between mb-1">
          <h2 id="terakhir-m" class="font-semibold">Transaksi terakhir</h2>
          <NuxtLink to="/riwayat" class="text-sm text-primary-soft py-2">Lihat semua</NuxtLink>
        </div>
        <div v-if="ringkasan?.terakhir.length" class="divide-y divide-border">
          <TransaksiItem v-for="t in ringkasan.terakhir" :key="t.id" :t="t" tampil-tanggal />
        </div>
        <EmptyState v-else-if="ringkasan" judul="Belum ada transaksi" pesan="Catatan pertamamu akan muncul di sini." />
      </section>
      <p v-if="galat" class="text-sm text-danger">{{ galat }}</p>
      <!-- ruang untuk tombol Simpan yang menempel di mobile -->
      <div class="h-20 lg:hidden" aria-hidden="true" />
    </div>
  </div>
</template>
