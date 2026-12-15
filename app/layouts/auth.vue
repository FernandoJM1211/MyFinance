<template>
  <div class="min-h-dvh flex flex-col items-center justify-center px-4 py-10 pt-[calc(env(safe-area-inset-top)+24px)] relative overflow-hidden">
    <div
      class="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 size-[520px] rounded-full bg-primary/20 blur-[120px]"
      aria-hidden="true"
    />
    <AppLogo class="mb-8 relative" />
    <div class="w-full max-w-sm relative">
      <slot />
    </div>
  </div>
</template>
