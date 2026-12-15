<script setup lang="ts">
// Modal: bottom sheet di mobile, dialog di tengah di desktop. Esc / klik latar menutup.
const props = withDefaults(defineProps<{ buka: boolean; judul: string; lebar?: string; role?: 'dialog' | 'alertdialog' }>(), {
  lebar: 'lg:max-w-lg',
  role: 'dialog',
})
const emit = defineEmits<{ tutup: [] }>()
const panel = ref<HTMLElement | null>(null)
const uid = useId()
let fokusSebelum: HTMLElement | null = null

function esc(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.buka) emit('tutup')
}
watch(
  () => props.buka,
  async (b) => {
    if (b) {
      fokusSebelum = document.activeElement as HTMLElement | null
      document.body.style.overflow = 'hidden'
      await nextTick()
      panel.value?.querySelector<HTMLElement>('input, button:not([data-tutup]), select')?.focus()
    } else {
      document.body.style.overflow = ''
      fokusSebelum?.focus?.()
    }
  },
)
onMounted(() => document.addEventListener('keydown', esc))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', esc)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="buka" class="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" @click="emit('tutup')" />
    </Transition>
    <Transition name="naik">
      <div
        v-if="buka"
        ref="panel"
        :role="role"
        aria-modal="true"
        :aria-labelledby="`${uid}-judul`"
        class="fixed z-50 inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-4xl bg-surface border border-border-strong p-5 pb-[calc(20px+env(safe-area-inset-bottom))] lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-full lg:rounded-4xl lg:p-6"
        :class="lebar"
      >
        <div class="mx-auto mb-4 h-1.5 w-10 rounded-full bg-surface-3 lg:hidden" aria-hidden="true" />
        <div class="flex items-center justify-between gap-3 mb-4">
          <h2 :id="`${uid}-judul`" class="text-lg font-semibold">{{ judul }}</h2>
          <button type="button" data-tutup class="ikon-bulat size-10" aria-label="Tutup" @click="emit('tutup')">
            <AppIcon nama="x" :ukuran="18" />
          </button>
        </div>
        <slot />
      </div>
    </Transition>
  </Teleport>
</template>
