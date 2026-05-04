export type SearchRadius = '25' | '50' | '100'

const RADIUS_KEY = 'vinie_search_radius'

export function getSearchRadius(): SearchRadius {
  if (typeof window === 'undefined') return '25'
  return (window.localStorage.getItem(RADIUS_KEY) as SearchRadius) || '25'
}

export function setSearchRadius(radius: SearchRadius): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(RADIUS_KEY, radius)
}
