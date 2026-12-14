import { ref } from 'vue'
import { api, ApiError } from '@/lib/api'

const authed = ref<boolean | null>(null)

export async function checkSession(force = false): Promise<boolean> {
  if (authed.value !== null && !force) return authed.value
  try {
    await api.get('/api/admin/me')
    authed.value = true
  } catch (e) {
    // Offline: percaya sesi terakhir yang diketahui agar dashboard tetap terbuka dari cache
    if (!(e instanceof ApiError) && localStorage.getItem('cyn_was_authed') === '1') authed.value = true
    else authed.value = false
  }
  if (authed.value) localStorage.setItem('cyn_was_authed', '1')
  return authed.value
}

export async function login(password: string) {
  await api.post('/api/admin/login', { password })
  authed.value = true
  localStorage.setItem('cyn_was_authed', '1')
}

export async function logout() {
  try {
    await api.post('/api/admin/logout')
  } finally {
    authed.value = false
    localStorage.removeItem('cyn_was_authed')
  }
}
