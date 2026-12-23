import { useCallback, useEffect, useState } from 'react'

export const PAGES = [
  { id: 'closet', label: 'Closet' },
  { id: 'outfits', label: 'Outfits' },
  { id: 'calendar', label: 'Calendar' },
] as const
export type Page = (typeof PAGES)[number]['id']

const current = (): Page => PAGES.find((p) => `#${p.id}` === location.hash)?.id ?? 'closet'

/** The page being shown. It lives in the address, so Back, reloads and bookmarks all work. */
export function usePage() {
  const [page, setPage] = useState(current)
  useEffect(() => {
    const follow = () => setPage(current())
    addEventListener('popstate', follow)
    return () => removeEventListener('popstate', follow)
  }, [])
  const go = useCallback((to: Page) => {
    if (to !== current()) {
      const url = to === 'closet' ? location.pathname + location.search : `#${to}`
      try {
        // An open panel already has its own history entry, so that one is reused.
        if (history.state?.panel) history.replaceState(null, '', url)
        else history.pushState(null, '', url)
      } catch {
        /* The address is only a shortcut. */
      }
    }
    setPage(to)
    scrollTo(0, 0)
  }, [])
  return [page, go] as const
}
