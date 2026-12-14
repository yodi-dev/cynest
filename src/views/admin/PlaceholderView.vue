<script setup lang="ts">
defineProps<{ title: string; note: string }>()
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold">{{ title }}</h1>
    <div class="mt-6 rounded-3xl border border-dashed border-ink/25 bg-card p-10 text-center text-muted">{{ note }}</div>
  </div>
</template>
