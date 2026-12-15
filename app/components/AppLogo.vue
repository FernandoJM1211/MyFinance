<script setup lang="ts">
withDefaults(defineProps<{ teks?: boolean }>(), { teks: true })
</script>

<template>
  <div class="flex items-center gap-2.5">
    <span class="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-soft to-primary-deep shadow-inner">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <rect x="3" y="6" width="18" height="13" rx="3.5" stroke="#fff" stroke-width="2" />
        <path d="M3 10h13a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2H3" stroke="#fff" stroke-width="2" />
        <circle cx="15.5" cy="12" r="1.3" fill="#7EE8A2" />
      </svg>
    </span>
    <span v-if="teks" class="text-lg font-bold tracking-tight">MyFinance</span>
  </div>
</template>
