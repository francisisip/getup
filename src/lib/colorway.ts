/** Color themes. The colors themselves are in styles/tokens.css. `bar` tints the browser around the page. */
export const COLORWAYS = [
  { id: 'chalk', label: 'Chalk', bar: '#ffffff' },
  { id: 'flannel', label: 'Flannel', bar: '#d6d5d1' },
  { id: 'midnight', label: 'Midnight', bar: '#12151d' },
] as const
export type Colorway = (typeof COLORWAYS)[number]['id']

const KEY = 'closet:colorway'

export function savedColorway(): Colorway {
  try {
    const saved = localStorage.getItem(KEY)
    return COLORWAYS.find((c) => c.id === saved)?.id ?? 'chalk'
  } catch {
    return 'chalk'
  }
}

export function wearColorway(id: Colorway) {
  document.documentElement.dataset.colorway = id
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', COLORWAYS.find((c) => c.id === id)!.bar)
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* It still applies until the page is closed. */
  }
}
