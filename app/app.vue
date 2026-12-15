<script setup lang="ts">
useHead({
  titleTemplate: (judul?: string) => (judul ? `${judul} · MyFinance` : 'MyFinance'),
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <ToastHost />
  <ConfirmDialog />
</template>
