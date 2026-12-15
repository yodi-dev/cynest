export class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(message)
  }
}

export function str(v: unknown, field: string, opts: { max?: number; required?: boolean } = {}): string {
  const s = typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim()
  if (opts.required && !s) throw new ValidationError(field, `${field} wajib diisi`)
  if (s.length > (opts.max ?? 500)) throw new ValidationError(field, `${field} terlalu panjang (maks ${opts.max ?? 500})`)
  return s
}

export function int(v: unknown, field: string, opts: { min?: number; max?: number; fallback?: number } = {}): number {
  if ((v === undefined || v === null || v === '') && opts.fallback !== undefined) return opts.fallback
  const n = Number(v)
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new ValidationError(field, `${field} harus bilangan bulat`)
  if (n < (opts.min ?? 0)) throw new ValidationError(field, `${field} minimal ${opts.min ?? 0}`)
  if (n > (opts.max ?? 1_000_000_000)) throw new ValidationError(field, `${field} terlalu besar`)
  return n
}

export function bool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true'
}

export function strList(v: unknown, field: string, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(v)) return []
  if (v.length > maxItems) throw new ValidationError(field, `${field} maksimal ${maxItems} item`)
  return v.map((x) => str(x, field, { max: maxLen })).filter(Boolean)
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'item'
  )
}

const MEDIA_KEY_RE = /^(products|references)\/[A-Za-z0-9_\-./]+\.(webp|jpe?g|png)$/
export function mediaKey(v: unknown): string {
  const s = String(v ?? '')
  if (!MEDIA_KEY_RE.test(s) || s.includes('..')) throw new ValidationError('images', 'Key gambar tidak valid')
  return s
}
