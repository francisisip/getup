import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { IS_PREVIEW } from '../config'
import { NeedsUpdate } from '../store/supabase'
import type { Item, Outfit, Pass, Store, Wear } from '../types'

const STALE = 5 * 60_000

/** Puts a new or changed row in a list, keeping the place of one that was already there. */
const upsert = <T extends { id: string }>(all: T[], row: T) =>
  all.some((x) => x.id === row.id) ? all.map((x) => (x.id === row.id ? row : x)) : [row, ...all]
const without = <T extends { id: string }>(all: T[], id: string) => all.filter((x) => x.id !== id)

/** Everything saved in the closet, and the ways the screens change it after saving. */
export function useCloset(store: Store | null) {
  const [items, setItems] = useState<Item[]>()
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [wears, setWears] = useState<Wear[]>([])
  const [passes, setPasses] = useState<Pass[]>([])
  /** Set when outfits could not be loaded, with what to do about it. */
  const [outfitsNote, setOutfitsNote] = useState('')
  /** False while the clothes are in but outfits, the calendar and the stylist's memory are still coming. */
  const [settled, setSettled] = useState(false)
  const [error, setError] = useState('')
  const loadedAt = useRef(0)

  const load = useCallback(
    async (quiet = false) => {
      if (!store) return
      if (!quiet) setError('')
      try {
        if (IS_PREVIEW && !(await store.list()).length) {
          await (await import('../preview/samples')).addSamples(store)
        }
        // Everything is asked for at once, and the clothes are shown without waiting for the rest.
        const rest = Promise.allSettled([Promise.all([store.outfits(), store.wears()]), store.passes()])
        setItems(await store.list())
        // Outfits arrive separately, so a problem there never hides your clothes.
        const [looks, passed] = await rest
        if (looks.status === 'fulfilled') {
          setOutfits(looks.value[0])
          setWears(looks.value[1])
          setOutfitsNote('')
        } else if (!quiet) {
          setOutfitsNote(
            looks.reason instanceof NeedsUpdate
              ? 'The database needs one more table. In Supabase, open SQL Editor, paste in supabase/outfits.sql and press Run. Then reload this page.'
              : 'They could not be loaded. Check your internet and reload this page.',
          )
        }
        // Only a memory aid for the stylist, so the app is fine without it.
        setPasses(passed.status === 'fulfilled' ? passed.value : [])
        setSettled(true)
        loadedAt.current = Date.now()
      } catch (e) {
        // A failed background refresh keeps showing what is already here.
        if (!quiet) setError(e instanceof Error ? e.message : 'Unknown problem')
      }
    },
    [store],
  )

  useEffect(() => {
    setItems(undefined)
    setSettled(false)
    void load()
  }, [load])

  // Coming back to the app later picks up what was changed on another device.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== 'visible' || !loadedAt.current) return
      // Never under an open panel, where someone may be halfway through a change.
      if (document.querySelector('dialog[open]') || Date.now() - loadedAt.current < STALE) return
      void load(true)
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [load])

  const change = useMemo(
    () => ({
      item: (i: Item) => setItems((all) => upsert(all ?? [], i)),
      dropItem: (id: string) => setItems((all) => without(all ?? [], id)),
      outfit: (o: Outfit) => setOutfits((all) => upsert(all, o)),
      dropOutfit(id: string) {
        setOutfits((all) => without(all, id))
        setWears((all) => all.map((w) => (w.outfit_id === id ? { ...w, outfit_id: null } : w)))
      },
      wear: (w: Wear) => setWears((all) => upsert(all, w)),
      dropWear: (id: string) => setWears((all) => without(all, id)),
      pass: (p: Pass) => setPasses((all) => [p, ...all].slice(0, 20)),
    }),
    [],
  )
  return { items, outfits, wears, passes, outfitsNote, settled, error, reload: load, change }
}
export type Closet = ReturnType<typeof useCloset> & { items: Item[] }
