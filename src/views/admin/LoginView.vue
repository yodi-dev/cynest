<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '@/composables/useAuth'
import { ApiError } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await login(password.value)
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/admin') ? route.query.next : '/admin'
    router.replace(next)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Tidak bisa terhubung ke server.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="safe-top safe-bottom grid min-h-dvh place-items-center bg-primary px-5">
    <form class="w-full max-w-sm rounded-3xl bg-surface p-8 shadow-2xl" @submit.prevent="submit">
      <img src="/brand/cynest-logo-pine.svg" alt="Cynest" class="mx-auto h-20 w-auto" />
      <h1 class="mt-5 text-center text-2xl font-bold">Cynest Admin</h1>
      <p class="mt-1 text-center text-sm text-muted">Masuk untuk mengelola katalog, order & keuangan.</p>
      <label for="pw" class="mt-6 block text-sm font-semibold">Password</label>
      <input id="pw" v-model="password" type="password" autocomplete="current-password" required class="input mt-1" autofocus />
      <p v-if="error" role="alert" class="mt-3 rounded-xl bg-red-50 p-3 text-sm text-danger">{{ error }}</p>
      <button class="btn btn-primary mt-5 w-full !min-h-12" :disabled="busy || !password">{{ busy ? 'Memeriksa…' : 'Masuk' }}</button>
    </form>
  </main>
</template>
