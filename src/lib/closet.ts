import { CATEGORIES, type CategoryId } from '../config'
import type { Item, Wear } from '../types'
import { today } from './outfit'
import { TRAITS, hasTrait, type Trait } from './traits'

export const SORTS = [
  { id: 'type', label: 'By type' },
  { id: 'new', label: 'Newest first' },
  { id: 'most', label: 'Most worn' },
  { id: 'least', label: 'Least worn' },
] as const
export type Sort = (typeof SORTS)[number]['id']

export interface Filter extends Record<Trait, string> {
  query: string
  type: CategoryId | ''
  occasion: string
  /** Leaves out what is in the laundry. */
  clean: boolean
  sort: Sort
}
export const NO_FILTER: Filter = {
  query: '',
  type: '',
  occasion: '',
  color: '',
  design: '',
  fabric: '',
  clean: false,
  sort: 'type',
}

const words = (i: Item) =>
  [i.name, i.brand, i.pattern, i.material, i.notes, i.category, ...i.colors, ...i.tags, ...i.occasions]
    .join(' ')
    .toLowerCase()

/** On how many days each piece was worn, not counting planned days. */
export function timesWorn(wears: Wear[]): Map<string, number> {
  const days = new Map<string, Set<string>>()
  for (const w of wears) {
    if (w.day > today()) continue
    for (const p of w.pieces) days.set(p.item_id, (days.get(p.item_id) ?? new Set()).add(w.day))
  }
  return new Map([...days].map(([id, d]) => [id, d.size]))
}

const PLACE = new Map(CATEGORIES.map((c, i) => [c.id as CategoryId, i]))

/** The pieces that match, in order. The list comes in newest first, and ties keep that order. */
export function browse(items: Item[], f: Filter, worn: Map<string, number>): Item[] {
  const asked = f.query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = items.filter((i) => {
    if (f.type && i.category !== f.type) return false
    if (f.occasion && !i.occasions.includes(f.occasion)) return false
    if (TRAITS.some((t) => f[t] && !hasTrait(i, t, f[t]))) return false
    if (f.clean && i.in_laundry) return false
    const all = words(i)
    return asked.every((w) => all.includes(w))
  })
  const times = (i: Item) => worn.get(i.id) ?? 0
  if (f.sort === 'type') return found.sort((a, b) => PLACE.get(a.category)! - PLACE.get(b.category)!)
  if (f.sort === 'most') return found.sort((a, b) => times(b) - times(a))
  if (f.sort === 'least') return found.sort((a, b) => times(a) - times(b))
  return found
}
