import { afterEach, describe, expect, it } from 'vitest'
import {
  __resetMetaPixelForTests,
  __setRuntimeEnvForTests,
  initMetaPixel,
  isAdminPath,
  META_PIXEL_ID,
  shouldEnablePixel,
  trackAddToCart,
  trackContact,
  trackInitiateCheckout,
  trackLead,
  trackPageView,
  trackShopeeClick,
  trackViewContent,
} from '../src/lib/metaPixel'

const origWindow = globalThis.window
const origDocument = globalThis.document

interface MockScriptEl {
  async: boolean
  src: string
  attrs: Record<string, string>
  setAttribute: (k: string, v: string) => void
}

function setupMockDom(opts: { throwOnFbq?: boolean } = {}) {
  const appended: MockScriptEl[] = []
  const mockWindow: Record<string, unknown> = {}

  if (opts.throwOnFbq) {
    mockWindow.fbq = () => {
      throw new Error('blocked')
    }
  }

  const mockDocument = {
    head: {
      appendChild: (el: MockScriptEl) => {
        appended.push(el)
        return el
      },
    },
    querySelector: (selector: string) => {
      const m = selector.match(/^script\[src="([^"]+)"\]$/)
      if (!m) return null
      return appended.find((s) => s.src === m[1]) ?? null
    },
    createElement: () => {
      const el: MockScriptEl = {
        async: false,
        src: '',
        attrs: {},
        setAttribute: (k, v) => {
          el.attrs[k] = v
        },
      }
      return el
    },
  }

  Object.defineProperty(globalThis, 'window', { value: mockWindow, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'document', { value: mockDocument, configurable: true, writable: true })

  return { mockWindow, appended }
}

afterEach(() => {
  __resetMetaPixelForTests()
  Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'document', { value: origDocument, configurable: true, writable: true })
})

describe('metaPixel', () => {
  it('detects admin routes accurately', () => {
    expect(isAdminPath('/admin')).toBe(true)
    expect(isAdminPath('/admin/')).toBe(true)
    expect(isAdminPath('/admin/login')).toBe(true)
    expect(isAdminPath('/admin/order/123')).toBe(true)

    expect(isAdminPath('/')).toBe(false)
    expect(isAdminPath('/katalog')).toBe(false)
    expect(isAdminPath('/custom')).toBe(false)
    expect(isAdminPath('/tentang')).toBe(false)
    expect(isAdminPath('/administrator')).toBe(false)
  })

  it('enables pixel only on production cynest.my.id outside /admin', () => {
    expect(shouldEnablePixel({ isProd: true, hostname: 'cynest.my.id', pathname: '/', pixelId: META_PIXEL_ID })).toBe(true)
    expect(shouldEnablePixel({ isProd: true, hostname: 'www.cynest.my.id', pathname: '/katalog', pixelId: META_PIXEL_ID })).toBe(true)

    expect(shouldEnablePixel({ isProd: false, hostname: 'cynest.my.id', pathname: '/', pixelId: META_PIXEL_ID })).toBe(false)
    expect(shouldEnablePixel({ isProd: true, hostname: 'localhost', pathname: '/', pixelId: META_PIXEL_ID })).toBe(false)
    expect(shouldEnablePixel({ isProd: true, hostname: 'cynest-studio.pages.dev', pathname: '/', pixelId: META_PIXEL_ID })).toBe(false)
    expect(shouldEnablePixel({ isProd: true, hostname: 'cynest.my.id', pathname: '/admin', pixelId: META_PIXEL_ID })).toBe(false)
    expect(shouldEnablePixel({ isProd: true, hostname: 'cynest.my.id', pathname: '/admin/order', pixelId: META_PIXEL_ID })).toBe(false)
  })

  it('initializes once with disablePushState=true and does not fire PageView during init', () => {
    const { mockWindow, appended } = setupMockDom()
    __setRuntimeEnvForTests(() => ({
      isProd: true,
      hostname: 'cynest.my.id',
      pathname: '/',
      pixelId: META_PIXEL_ID,
    }))

    expect(initMetaPixel()).toBe(true)
    expect(initMetaPixel()).toBe(true)
    expect(appended).toHaveLength(1)
    expect(appended[0].async).toBe(true)
    expect(appended[0].src).toBe('https://connect.facebook.net/en_US/fbevents.js')
    expect(appended[0].attrs.fetchpriority).toBe('low')

    const fbq = mockWindow.fbq as { disablePushState?: boolean; queue: unknown[][] }
    expect(fbq.disablePushState).toBe(true)
    expect(fbq.queue).toEqual([['init', META_PIXEL_ID]])
  })

  it('never initializes or tracks on /admin paths', () => {
    const { mockWindow, appended } = setupMockDom()
    __setRuntimeEnvForTests(() => ({
      isProd: true,
      hostname: 'cynest.my.id',
      pathname: '/admin/order',
      pixelId: META_PIXEL_ID,
    }))

    expect(initMetaPixel()).toBe(false)
    trackPageView()
    trackContact('header_wa')
    expect(appended).toHaveLength(0)
    expect(mockWindow.fbq).toBeUndefined()
  })

  it('dispatches all standard and custom events cleanly and swallows errors', () => {
    const { mockWindow } = setupMockDom()
    __setRuntimeEnvForTests(() => ({
      isProd: true,
      hostname: 'cynest.my.id',
      pathname: '/katalog/ganci-akrilik',
      pixelId: META_PIXEL_ID,
    }))

    trackPageView()
    trackViewContent({
      content_name: 'Ganci Akrilik',
      content_ids: ['p1'],
      content_type: 'product',
      content_category: 'Hobby & Merchandise',
      value: 6000,
      currency: 'IDR',
    })
    trackAddToCart({
      content_name: 'Ganci Akrilik',
      content_ids: ['p1'],
      content_type: 'product',
      content_category: undefined,
      value: 60000,
      currency: 'IDR',
      num_items: 10,
    })
    trackInitiateCheckout({
      content_ids: ['p1'],
      num_items: 10,
      value: 60000,
      currency: 'IDR',
    })
    trackLead({
      content_name: 'Custom Order',
      content_category: 'Hobby & Merchandise',
      num_items: 35,
    })
    trackContact('footer_wa')
    trackShopeeClick('footer_shopee')

    const fbq = mockWindow.fbq as { queue: unknown[][] }
    expect(fbq.queue).toEqual([
      ['init', META_PIXEL_ID],
      ['track', 'PageView'],
      [
        'track',
        'ViewContent',
        {
          content_name: 'Ganci Akrilik',
          content_ids: ['p1'],
          content_type: 'product',
          content_category: 'Hobby & Merchandise',
          value: 6000,
          currency: 'IDR',
        },
      ],
      [
        'track',
        'AddToCart',
        {
          content_name: 'Ganci Akrilik',
          content_ids: ['p1'],
          content_type: 'product',
          value: 60000,
          currency: 'IDR',
          num_items: 10,
        },
      ],
      [
        'track',
        'InitiateCheckout',
        {
          content_ids: ['p1'],
          num_items: 10,
          value: 60000,
          currency: 'IDR',
        },
      ],
      [
        'track',
        'Lead',
        {
          content_name: 'Custom Order',
          content_category: 'Hobby & Merchandise',
          num_items: 35,
        },
      ],
      ['track', 'Contact', { content_name: 'footer_wa' }],
      ['trackCustom', 'ShopeeClick', { content_name: 'footer_shopee' }],
    ])

    __resetMetaPixelForTests()
    setupMockDom({ throwOnFbq: true })
    __setRuntimeEnvForTests(() => ({
      isProd: true,
      hostname: 'cynest.my.id',
      pathname: '/',
      pixelId: META_PIXEL_ID,
    }))
    expect(() => trackPageView()).not.toThrow()
    expect(() => trackShopeeClick('hero_shopee')).not.toThrow()
  })
})
