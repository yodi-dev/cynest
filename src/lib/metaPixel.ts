export const META_PIXEL_ID = '1680406850233003'
export const ALLOWED_PIXEL_HOSTS = new Set(['cynest.my.id', 'www.cynest.my.id'])

const PIXEL_SCRIPT_SRC = 'https://connect.facebook.net/en_US/fbevents.js'

export interface FbqFunction {
  (...args: unknown[]): void
  callMethod?: (...args: unknown[]) => void
  queue: unknown[][]
  push: (...args: unknown[]) => number
  loaded: boolean
  version: string
  disablePushState?: boolean
}

declare global {
  interface Window {
    fbq?: FbqFunction
    _fbq?: FbqFunction
  }
}

export interface PixelRuntimeEnv {
  isProd: boolean
  hostname: string
  pathname: string
  pixelId: string
}

let initialized = false
let runtimeEnvOverride: (() => PixelRuntimeEnv) | null = null

export function isAdminPath(path: string): boolean {
  return path === '/admin' || path.startsWith('/admin/')
}

export function shouldEnablePixel(env: PixelRuntimeEnv): boolean {
  return (
    env.isProd &&
    Boolean(env.pixelId) &&
    ALLOWED_PIXEL_HOSTS.has(env.hostname.toLowerCase()) &&
    !isAdminPath(env.pathname)
  )
}

export function __setRuntimeEnvForTests(fn: (() => PixelRuntimeEnv) | null): void {
  runtimeEnvOverride = fn
}

export function __resetMetaPixelForTests(): void {
  initialized = false
  runtimeEnvOverride = null
}

function getRuntimeEnv(): PixelRuntimeEnv {
  if (runtimeEnvOverride) return runtimeEnvOverride()
  const metaEnv = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env
  const envPixelId = typeof metaEnv?.VITE_META_PIXEL_ID === 'string' ? metaEnv.VITE_META_PIXEL_ID : ''
  return {
    isProd: Boolean(metaEnv?.PROD),
    hostname: typeof window !== 'undefined' ? window.location.hostname : '',
    pathname: typeof window !== 'undefined' ? window.location.pathname : '',
    pixelId: (envPixelId || META_PIXEL_ID).trim(),
  }
}

function cleanParams(params?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!params) return undefined
  const out: Record<string, unknown> = {}
  let hasKeys = false
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) {
      out[k] = v
      hasKeys = true
    }
  }
  return hasKeys ? out : undefined
}

export function initMetaPixel(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const env = getRuntimeEnv()
  if (!shouldEnablePixel(env)) return false
  if (initialized) return true

  initialized = true

  if (!window.fbq) {
    const fbq: FbqFunction = function (...args: unknown[]) {
      if (fbq.callMethod) {
        fbq.callMethod(...args)
      } else {
        fbq.queue.push(args)
      }
    } as FbqFunction
    fbq.queue = []
    fbq.push = (...args: unknown[]) => fbq.queue.push(args)
    fbq.loaded = true
    fbq.version = '2.0'
    fbq.disablePushState = true
    window.fbq = fbq
    if (!window._fbq) window._fbq = fbq
  } else {
    window.fbq.disablePushState = true
  }

  const existingScript = document.querySelector?.(`script[src="${PIXEL_SCRIPT_SRC}"]`)
  if (!existingScript && document.head) {
    const script = document.createElement('script')
    script.async = true
    script.src = PIXEL_SCRIPT_SRC
    script.setAttribute('fetchpriority', 'low')
    document.head.appendChild(script)
  }

  try {
    window.fbq('init', env.pixelId)
    window.fbq.disablePushState = true
  } catch {
    /* ignore blocked pixel script */
  }

  return true
}

function trackStandard(event: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return
  if (isAdminPath(getRuntimeEnv().pathname)) return
  if (!initMetaPixel() || typeof window.fbq !== 'function') return
  try {
    const cleaned = cleanParams(params)
    if (cleaned) window.fbq('track', event, cleaned)
    else window.fbq('track', event)
  } catch {
    /* ignore blocked pixel call */
  }
}

function trackCustom(event: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return
  if (isAdminPath(getRuntimeEnv().pathname)) return
  if (!initMetaPixel() || typeof window.fbq !== 'function') return
  try {
    const cleaned = cleanParams(params)
    if (cleaned) window.fbq('trackCustom', event, cleaned)
    else window.fbq('trackCustom', event)
  } catch {
    /* ignore blocked pixel call */
  }
}

export function trackPageView(): void {
  trackStandard('PageView')
}

export function trackViewContent(params: {
  content_name: string
  content_ids?: string[]
  content_type: 'product' | 'product_group'
  content_category?: string
  value?: number
  currency?: 'IDR'
}): void {
  trackStandard('ViewContent', params)
}

export function trackAddToCart(params: {
  content_name: string
  content_ids: string[]
  content_type: 'product'
  content_category?: string
  value: number
  currency: 'IDR'
  num_items: number
}): void {
  trackStandard('AddToCart', params)
}

export function trackInitiateCheckout(params: {
  content_ids: string[]
  num_items: number
  value: number
  currency: 'IDR'
}): void {
  trackStandard('InitiateCheckout', params)
}

export function trackLead(params: {
  content_name: string
  content_category?: string
  content_ids?: string[]
  num_items?: number
  value?: number
  currency?: 'IDR'
}): void {
  trackStandard('Lead', params)
}

export function trackContact(source: string): void {
  trackStandard('Contact', { content_name: source })
}

export function trackShopeeClick(source: string): void {
  trackCustom('ShopeeClick', { content_name: source })
}
