<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '@/composables/useAuth'
import { ApiError } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const password = ref('')
const showPw = ref(false)
const busy = ref(false)
const error = ref('')
const remember = ref(true)

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await login(password.value, remember.value)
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
  <main class="grid min-h-dvh place-items-center bg-surface px-4 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)] sm:px-6">
    <div class="grid w-full max-w-[820px] overflow-hidden rounded-[20px] border border-ink/[0.08] bg-card md:min-h-[460px] md:grid-cols-[340px_1fr]">
      <!-- Left Pine Panel (ADM-01) -->
      <div class="flex flex-col bg-primary p-7 text-white md:p-9">
        <div class="flex items-center gap-3">
          <img src="/brand/cynest-logo-lime-white.svg" alt="Cynest" class="h-[60px] w-auto" />
          <div>
            <p class="font-display text-base font-extrabold leading-tight">Cynest Studio</p>
            <p class="eyebrow !text-[11px] text-highlight">ADMIN</p>
          </div>
        </div>
        <div class="mt-6">
          <h1 class="text-[26px] font-extrabold leading-tight">Kelola Studio dari Satu perangkat.</h1>
          <p class="mt-3 text-sm leading-relaxed text-white/80">
            Order keranjang, katalog bento, arus kas, dan konten web publik tersinkron otomatis.
          </p>
        </div>
      </div>

      <!-- Right Login Form -->
      <form class="flex flex-col justify-center p-7 md:p-11" @submit.prevent="submit">
        <p class="eyebrow text-primary">Single-owner access</p>
        <h2 class="mt-1 text-[26px] font-extrabold text-ink">Masuk Owner Studio</h2>
        <div class="mt-5 rounded-[10px] border border-ink/10 bg-surface px-3.5 py-2 transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/20">
          <label for="pw" class="block text-xs font-semibold text-muted">Kata Sandi Studio</label>
          <div class="mt-0.5 flex items-center gap-2">
            <input id="pw" v-model="password" :type="showPw ? 'text' : 'password'" autocomplete="current-password" required class="block min-w-0 flex-1 bg-transparent text-base tracking-wider !outline-none" placeholder="••••••••••••" />
            <button
              type="button"
              class="min-h-10 shrink-0 rounded-lg px-2.5 text-xs font-bold text-primary hover:bg-primary/10"
              :aria-label="showPw ? 'Sembunyikan sandi' : 'Tampilkan sandi'"
              @click="showPw = !showPw"
            >
              {{ showPw ? 'Sembunyikan' : 'Tampilkan' }}
            </button>
          </div>
        </div>
        <label class="mt-4 flex items-center gap-2 text-xs text-muted">
          <input v-model="remember" type="checkbox" class="size-[18px] accent-primary" /> Ingat saya
        </label>
        <p v-if="error" role="alert" class="mt-3 rounded-xl bg-red-50 p-3 text-sm text-danger">{{ error }}</p>
        <button class="btn btn-primary mt-4 w-full !min-h-12 !rounded-xl" :disabled="busy || !password">
          {{ busy ? 'Memeriksa…' : 'Masuk ke Dashboard →' }}
        </button>
      </form>
    </div>
  </main>
</template>
