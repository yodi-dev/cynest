<script setup lang="ts">
import { computed, onMounted, onUnmounted, watchEffect } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const route = useRoute()
const isAdmin = computed(() => !!route.meta.admin)

useHead({
  meta: [{ name: 'robots', content: computed(() => (isAdmin.value ? 'noindex, nofollow' : 'index, follow')) }],
})

let swReg: ServiceWorkerRegistration | undefined
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_swUrl, r) {
    swReg = r
  },
})

function onVisibilityChange() {
  if (document.visibilityState === 'visible') {
    void swReg?.update().catch(() => {})
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange)
})
onUnmounted(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
watchEffect(() => {
  document.documentElement.classList.toggle('is-admin', isAdmin.value)
})
</script>

<template>
  <RouterView />
  <div
    v-if="needRefresh"
    role="status"
    class="fixed left-1/2 z-[100] flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-xl"
    :class="isAdmin ? 'bottom-[calc(env(safe-area-inset-bottom)+5rem)] lg:bottom-[calc(env(safe-area-inset-bottom)+1rem)]' : 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]'"
  >
    Versi baru tersedia
    <button class="btn btn-lime !min-h-9 !py-1" @click="updateServiceWorker(true)">Muat ulang</button>
  </div>
</template>
