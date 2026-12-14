<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const route = useRoute()
const isAdmin = computed(() => !!route.meta.admin)

useHead({
  meta: [{ name: 'robots', content: computed(() => (isAdmin.value ? 'noindex, nofollow' : 'index, follow')) }],
})

const { needRefresh, updateServiceWorker } = useRegisterSW()
watchEffect(() => {
  document.documentElement.classList.toggle('is-admin', isAdmin.value)
})
</script>

<template>
  <RouterView />
  <div
    v-if="needRefresh"
    role="status"
    class="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-xl"
  >
    Versi baru tersedia
    <button class="btn btn-lime !min-h-9 !py-1" @click="updateServiceWorker(true)">Muat ulang</button>
  </div>
</template>
