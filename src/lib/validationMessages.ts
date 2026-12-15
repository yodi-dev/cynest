/** Terjemahkan notifikasi validasi bawaan browser (form native) ke Bahasa Indonesia. */
function message(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const v = el.validity
  if (v.valueMissing) {
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) return 'Centang kolom ini untuk melanjutkan.'
    if (el instanceof HTMLSelectElement) return 'Pilih salah satu opsi.'
    return 'Kolom ini wajib diisi.'
  }
  if (v.typeMismatch) return el instanceof HTMLInputElement && el.type === 'email' ? 'Masukkan alamat email yang valid.' : 'Format isian tidak valid.'
  if (v.patternMismatch) return el.title || 'Format isian tidak sesuai.'
  if (v.tooShort) return `Minimal ${(el as HTMLInputElement).minLength} karakter.`
  if (v.tooLong) return `Maksimal ${(el as HTMLInputElement).maxLength} karakter.`
  if (v.rangeUnderflow) return `Nilai minimal ${(el as HTMLInputElement).min}.`
  if (v.rangeOverflow) return `Nilai maksimal ${(el as HTMLInputElement).max}.`
  if (v.stepMismatch || v.badInput) return 'Nilai tidak valid.'
  return ''
}

export function installValidationMessages() {
  document.addEventListener(
    'invalid',
    (e) => {
      const el = e.target as HTMLInputElement
      if (!el.setCustomValidity || el.dataset.customValidity) return
      el.setCustomValidity('')
      el.setCustomValidity(message(el))
      // hapus pesan kustom begitu pengguna mengubah isian agar validasi dihitung ulang
      const clear = () => {
        el.setCustomValidity('')
        el.removeEventListener('input', clear)
        el.removeEventListener('change', clear)
      }
      el.addEventListener('input', clear)
      el.addEventListener('change', clear)
    },
    true,
  )
}
