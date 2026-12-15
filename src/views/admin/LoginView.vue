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
  <main class="safe-top safe-bottom grid min-h-dvh place-items-center bg-surface px-4 py-8 sm:px-6">
    <div class="grid w-full max-w-[820px] overflow-hidden rounded-3xl border border-ink/10 bg-card shadow-xl md:grid-cols-[0.95fr_1.05fr]">
      <!-- Left Pine Panel (ADM-01) -->
      <div class="flex flex-col justify-between bg-primary p-7 text-white md:p-10">
        <div class="flex items-center gap-3">
          <img src="/brand/cynest-logo-lime-white.svg" alt="Cynest" class="h-12 w-auto" />
          <div>
            <p class="font-display text-lg font-extrabold leading-tight">Cynest Studio</p>
            <p class="eyebrow text-highlight">ADMIN</p>
          </div>
        </div>
        <div class="mt-8 md:mt-12">
          <h1 class="text-2xl font-extrabold leading-tight md:text-3xl">Kelola Studio dari Satu perangkat.</h1>
          <p class="mt-3 text-sm leading-relaxed text-white/80">
            Order keranjang, katalog bento, arus kas, dan konten web publik tersinkron otomatis.
          </p>
        </div>
      </div>

      <!-- Right Login Form -->
      <form class="flex flex-col justify-center p-7 md:p-10" @submit.prevent="submit">
        <p class="eyebrow text-primary">Single-owner access</p>
        <h2 class="mt-2 text-2xl font-extrabold text-ink">Masuk Owner Studio</h2>
        <div class="mt-6">
          <label for="pw" class="block text-xs font-semibold text-muted">Kata Sandi Studio</label>
          <input id="pw" v-model="password" type="password" autocomplete="current-password" required class="input mt-1.5" placeholder="••••••••••••" autofocus />
        </div>
        <p v-if="error" role="alert" class="mt-3 rounded-xl bg-red-50 p-3 text-sm text-danger">{{ error }}</p>
        <button class="btn btn-primary mt-5 w-full !min-h-12 !rounded-2xl" :disabled="busy || !password">
          {{ busy ? 'Memeriksa…' : 'Masuk ke Dashboard →' }}
        </button>
      </form>
    </div>
  </main>
</template>
