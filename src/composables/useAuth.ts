import { ref } from 'vue'
import { api, ApiError } from '@/lib/api'

const authed = ref<boolean | null>(null)
const KEY = 'cyn_was_authed'

// Ingat saya -> localStorage (persisten); tidak -> sessionStorage (hilang saat browser ditutup)
function markAuthed(remember: boolean) {
  if (remember) localStorage.setItem(KEY, '1')
  else sessionStorage.setItem(KEY, '1')
}
function wasAuthed() {
  return localStorage.getItem(KEY) === '1' || sessionStorage.getItem(KEY) === '1'
}

export async function checkSession(force = false): Promise<boolean> {
  if (authed.value !== null && !force) return authed.value
  try {
    await api.get('/api/admin/me')
    authed.value = true
  } catch (e) {
    // Offline: percaya sesi terakhir yang diketahui agar dashboard tetap terbuka dari cache
    if (!(e instanceof ApiError) && wasAuthed()) authed.value = true
    else authed.value = false
  }
  if (authed.value) markAuthed(localStorage.getItem(KEY) === '1')
  return authed.value
}

export async function login(password: string, remember = false) {
  await api.post('/api/admin/login', { password, remember })
  authed.value = true
  markAuthed(remember)
}

export async function logout() {
  try {
    await api.post('/api/admin/logout')
  } finally {
    authed.value = false
    localStorage.removeItem(KEY)
    sessionStorage.removeItem(KEY)
  }
}
