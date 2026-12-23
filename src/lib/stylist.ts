import type { CategoryId } from '../config'
import type { Item, Outfit, Pass, Wear } from '../types'
import { today, wear, type Placed } from './outfit'

export interface Idea {
  id: string
  name: string
  why: string
  items: Item[]
}

/** Commas would run into the next piece, and the bar separates the columns. */
const plain = (s: string) => s.replace(/[|\n]/g, ' ').trim()

const ago = (days: string[]) => {
  const last = days
    .filter((d) => d <= today())
    .sort()
    .at(-1)
  if (!last) return 'never'
  const n = Math.round((Date.parse(today()) - Date.parse(last)) / 86_400_000)
  return n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`
}

export const keyOf = (items: { id: string }[]) =>
  items
    .map((i) => i.id)
    .sort()
    .join()

/** What is sent to the stylist: descriptions only, never photos. Laundry is left out unless it was asked for. */
export function askFor(
  wish: string,
  closet: Item[],
  must: Item[],
  data: { outfits: Outfit[]; passes: Pass[]; wears: Wear[]; seen: Item[][] },
) {
  const pool = [...must, ...closet.filter((i) => !i.in_laundry && !must.includes(i))].slice(0, 400)
  const place = new Map(pool.map((i, n) => [i.id, n + 1]))
  const days = new Map<string, string[]>()
  for (const w of data.wears)
    for (const p of w.pieces) days.set(p.item_id, [...(days.get(p.item_id) ?? []), w.day])
  const nums = (ids: string[]) => ids.flatMap((id) => place.get(id) ?? [])
  return {
    pool,
    body: {
      wish: wish.trim(),
      pieces: pool.map((i) =>
        [
          i.category,
          i.name,
          i.colors.join(', '),
          i.pattern,
          i.material,
          i.tags.join(', '),
          i.occasions.join(', '),
          ago(days.get(i.id) ?? []),
        ]
          .map(plain)
          .join(' | '),
      ),
      must: must.map((_, n) => n + 1),
      liked: data.outfits
        .slice(0, 12)
        .map((o) => nums(o.pieces.map((p) => p.item_id)))
        .filter((x) => x.length > 1),
      passed: data.passes
        .map((p) => ({ pieces: nums(p.item_ids), reason: p.reason }))
        .filter((p) => p.pieces.length),
      seen: data.seen.slice(-24).map((s) => nums(s.map((i) => i.id))),
    },
  }
}

/** Turns the answer into outfits that follow the same rules as the maker, without repeats. */
export function ideasFrom(
  answer: { name: string; why: string; pieces: number[] }[],
  pool: Item[],
  must: Item[],
  known: Set<string>,
): Idea[] {
  const used = new Set(known)
  return answer.flatMap(({ name, why, pieces }) => {
    // Must-have pieces go last, so nothing the stylist picked can push them out.
    const picked = pieces.flatMap((n) => pool[n - 1] ?? []).filter((i) => !must.includes(i))
    const items = [...picked, ...must].reduce<Placed[]>(wear, []).map((p) => p.item)
    const has = (c: CategoryId) => items.some((i) => i.category === c)
    const key = keyOf(items)
    if (items.length < 2 || !(has('dress') || has('top') || has('bottom') || has('layer')) || used.has(key))
      return []
    used.add(key)
    return [{ id: crypto.randomUUID(), name, why, items }]
  })
}
