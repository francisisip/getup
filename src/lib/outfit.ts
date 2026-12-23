import type { CategoryId } from '../config'
import type { Item, Spot, Wear } from '../types'

export const HEIGHT = 400 / 3

/** Which pieces can be worn together. Anything not listed is one at a time. */
const MOST: Partial<Record<CategoryId, number>> = { layer: 2, accessory: 3 }
const CLASH: Partial<Record<CategoryId, CategoryId[]>> = {
  dress: ['top', 'bottom'],
  top: ['dress'],
  bottom: ['dress'],
}

/** A piece in the maker. Its place follows the layout until someone moves it. */
export interface Placed {
  item: Item
  locked?: boolean
  moved?: Omit<Spot, 'item_id'>
}

export function wear(placed: Placed[], item: Item): Placed[] {
  const clash = CLASH[item.category] ?? []
  const kept = placed.filter((p) => !clash.includes(p.item.category))
  const same = kept.filter((p) => p.item.category === item.category)
  const out = same.length >= (MOST[item.category] ?? 1) ? same[0] : undefined
  if (!out) return [...kept, { item }]
  // The new piece takes over the spot of the one it replaces.
  return kept.map((p) => (p === out ? { item, locked: false, moved: p.moved } : p))
}

/** The next or previous piece of the same type, skipping the laundry and anything already on. */
export function neighbor(placed: Placed[], item: Item, closet: Item[], step: 1 | -1): Item | undefined {
  const on = new Set(placed.map((p) => p.item.id))
  const row = closet.filter(
    (i) => i.category === item.category && (i.id === item.id || (!i.in_laundry && !on.has(i.id))),
  )
  if (row.length < 2) return undefined
  return row[(row.findIndex((i) => i.id === item.id) + step + row.length) % row.length]
}

type Box = [cx: number, cy: number, w: number, h: number]
const DEPTH: Record<CategoryId, number> = {
  layer: 1,
  bottom: 2,
  dress: 2,
  top: 3,
  shoes: 4,
  hat: 5,
  bag: 6,
  accessory: 7,
}

/** Lays the pieces out from head to toe, with the layer beside them. `ratio` is width divided by height. */
export function arrange(placed: Placed[], ratio: (i: Item) => number): Spot[] {
  const has = (c: CategoryId) => placed.some((p) => p.item.category === c)
  const beside = has('layer')
  const right = has('bag') || has('accessory')
  const mid = beside ? 66 : right ? 42 : 50
  const roomy = !beside && !right
  const boxes: Record<CategoryId, Box> = {
    hat: [mid, 10, 24, 16],
    top: [mid, 40, roomy ? 58 : 52, 44],
    dress: [mid, 65, 56, 92],
    bottom: [mid, 84, 42, 52],
    shoes: [mid, 122, 30, 17],
    layer: [24, 42, 46, 50],
    bag: beside ? [21, 88, 32, 34] : [84, 72, 28, 36],
    accessory: beside ? [16, 116, 16, 14] : [84, 42, 20, 15],
  }
  const seen: Partial<Record<CategoryId, number>> = {}
  return placed.map(({ item, moved }) => {
    const nth = seen[item.category] ?? 0
    seen[item.category] = nth + 1
    if (moved) return { item_id: item.id, ...moved }
    const [cx, cy, w, h] = boxes[item.category]
    const step: [number, number] = item.category === 'layer' ? [6, 38] : beside ? [15, 0] : [0, -16]
    return {
      item_id: item.id,
      x: cx + nth * step[0],
      y: cy + nth * step[1],
      w: Math.min(w, h * ratio(item)),
      z: DEPTH[item.category] * 10 + nth,
    }
  })
}

const NEUTRAL = new Set([
  'black',
  'white',
  'gray',
  'grey',
  'cream',
  'beige',
  'navy',
  'brown',
  'tan',
  'khaki',
  'denim',
])

/** Lower is better: too many colors, clashing patterns and pieces worn this week count against a mix. */
export function fuss(items: Item[], recent: Set<string>): number {
  const colors = new Set(
    items.map((i) => (i.colors[0] ?? '').toLowerCase()).filter((c) => c && !NEUTRAL.has(c)),
  )
  const patterns = items.filter((i) => i.pattern && !/^(plain|solid|none)$/i.test(i.pattern)).length
  return (
    Math.max(0, colors.size - 2) * 2 +
    Math.max(0, patterns - 1) * 3 +
    items.filter((i) => recent.has(i.id)).length * 0.7
  )
}

const ALWAYS = 1
const CHANCE: Record<CategoryId, number> = {
  hat: 0.25,
  top: ALWAYS,
  layer: 0.4,
  dress: 0,
  bottom: ALWAYS,
  shoes: ALWAYS,
  bag: 0.6,
  accessory: 0.35,
}

/** Mixes a new outfit around the locked pieces. Returns the types it found nothing for. */
export function shuffle(
  placed: Placed[],
  closet: Item[],
  occasion: string,
  recent: Set<string>,
  random = Math.random,
) {
  const locked = placed.filter((p) => p.locked)
  const before = new Set(placed.map((p) => p.item.id))
  const pool = (c: CategoryId) =>
    closet.filter((i) => i.category === c && !i.in_laundry && (!occasion || i.occasions.includes(occasion)))
  const isLocked = (c: CategoryId) => locked.some((p) => p.item.category === c)
  const pick = (from: Item[]) => {
    const fresh = from.filter((i) => !before.has(i.id))
    const list = fresh.length ? fresh : from
    return list[Math.floor(random() * list.length)]
  }
  const dresses = pool('dress').length
  const pairs = Math.min(pool('top').length, pool('bottom').length)
  const mix = () => {
    const split = isLocked('top') || isLocked('bottom')
    const dress = isLocked('dress') || (!split && dresses > 0 && random() < dresses / (dresses + pairs * 2))
    const out: Item[] = []
    for (const c of Object.keys(CHANCE) as CategoryId[]) {
      if (isLocked(c) || (dress && (c === 'top' || c === 'bottom'))) continue
      const wanted = c === 'dress' ? dress : random() < CHANCE[c]
      const item = wanted ? pick(pool(c)) : undefined
      if (item) out.push(item)
    }
    return out
  }
  const all = Array.from({ length: 14 }, mix)
  const score = (m: Item[]) => fuss([...locked.map((p) => p.item), ...m], recent)
  const best = all.reduce((a, b) => (score(b) < score(a) ? b : a))
  const next: Placed[] = [...locked, ...best.map((item) => ({ item }))]
  const worn = new Set(next.map((p) => p.item.category))
  const missing = (['top', 'bottom', 'shoes'] as CategoryId[]).filter(
    (c) => !worn.has(c) && !(worn.has('dress') && c !== 'shoes'),
  )
  return { next, missing }
}

/** The date where the person is, not in UTC. */
export const dayOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => dayOf(new Date())
export const readDay = (
  day: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, options)
}

export function recentlyWorn(wears: Wear[], days = 7) {
  const now = new Date()
  const from = dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days))
  const until = dayOf(now)
  return new Set(
    wears.filter((w) => w.day >= from && w.day <= until).flatMap((w) => w.pieces.map((p) => p.item_id)),
  )
}

/** "Worn twice, last on Monday, December 21" */
export function wornLine(days: string[], format?: Intl.DateTimeFormatOptions) {
  const past = days.filter((d) => d <= today()).sort()
  if (!past.length) return 'Not worn yet'
  const times = past.length === 1 ? 'once' : past.length === 2 ? 'twice' : `${past.length} times`
  const last = past[past.length - 1]
  return `Worn ${times}, last ${last === today() ? 'today' : `on ${readDay(last, format)}`}`
}

/** A starting name such as "White tee and dark jeans". */
export function suggestName(items: Item[]) {
  const main = (['dress', 'top', 'bottom', 'layer', 'shoes'] as CategoryId[])
    .flatMap((c) => items.filter((i) => i.category === c))
    .slice(0, 2)
  const [a, b] = main.length ? main : items
  if (!a) return ''
  return (b ? `${a.name} and ${b.name.charAt(0).toLowerCase()}${b.name.slice(1)}` : a.name).slice(0, 80)
}
