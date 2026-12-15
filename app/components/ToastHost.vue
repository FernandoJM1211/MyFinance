<script setup lang="ts">
const { daftar, tutup } = useToast()
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 top-[calc(env(safe-area-inset-top)+12px)] lg:top-auto lg:bottom-6 lg:items-end lg:right-6 lg:left-auto"
    aria-live="polite"
  >
    <TransitionGroup name="naik">
      <div
        v-for="t in daftar"
        :key="t.id"
        role="status"
        class="pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl shadow-black/50 backdrop-blur max-w-sm"
        :class="
          t.jenis === 'sukses'
            ? 'bg-[#13261b]/95 border-success/30 text-success'
            : t.jenis === 'error'
              ? 'bg-[#2a1316]/95 border-danger/30 text-danger'
              : 'bg-surface-2/95 border-border-strong text-text'
        "
        @click="tutup(t.id)"
      >
        <AppIcon :nama="t.jenis === 'sukses' ? 'centang' : t.jenis === 'error' ? 'peringatan' : 'info'" :ukuran="18" />
        {{ t.pesan }}
      </div>
    </TransitionGroup>
  </div>
</template>
