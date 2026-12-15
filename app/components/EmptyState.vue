<script setup lang="ts">
withDefaults(defineProps<{ judul?: string; pesan?: string; ikon?: string }>(), {
  judul: 'Belum ada transaksi di periode ini',
  pesan: undefined,
  ikon: 'struk',
})
</script>

<template>
  <div class="flex flex-col items-center justify-center text-center py-10 px-4 gap-3">
    <span class="ikon-bulat size-14 text-muted"><AppIcon :nama="ikon" :ukuran="26" /></span>
    <p class="font-semibold">{{ judul }}</p>
    <p v-if="pesan" class="text-sm text-muted max-w-xs">{{ pesan }}</p>
    <slot />
  </div>
</template>
