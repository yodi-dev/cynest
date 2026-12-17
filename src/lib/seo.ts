export const SITE_URL = 'https://cynest.my.id'
export const SITE_NAME = 'Cynest Creative Studio'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/img/hero-workshop.webp`

export function absoluteUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return SITE_URL
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${SITE_URL}${normalized}`
}
