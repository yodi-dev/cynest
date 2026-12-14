<script setup lang="ts">
defineProps<{ title: string; text?: string }>()
</script>

<template>
  <div class="rounded-3xl border border-dashed border-ink/25 bg-card p-8 text-center">
    <p class="font-display text-xl font-bold">{{ title }}</p>
    <p v-if="text" class="mx-auto mt-2 max-w-sm text-muted">{{ text }}</p>
    <div class="mt-4 flex justify-center"><slot /></div>
  </div>
</template>
