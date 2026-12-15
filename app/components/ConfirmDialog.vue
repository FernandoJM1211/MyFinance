<script setup lang="ts">
const { state, jawab } = useKonfirmasi()
</script>

<template>
  <ModalSheet :buka="state.buka" :judul="state.judul" role="alertdialog" lebar="lg:max-w-md" @tutup="jawab(false)">
    <p v-if="state.pesan" class="text-muted text-[15px] leading-relaxed mb-6">{{ state.pesan }}</p>
    <div class="flex gap-3">
      <button type="button" class="btn-sekunder flex-1" @click="jawab(false)">{{ state.teksBatal ?? 'Batal' }}</button>
      <button type="button" class="flex-1" :class="state.bahaya ? 'btn-bahaya' : 'btn-primer'" @click="jawab(true)">
        {{ state.teksYa ?? 'Ya' }}
      </button>
    </div>
  </ModalSheet>
</template>
