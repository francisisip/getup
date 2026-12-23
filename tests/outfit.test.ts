import { expect, test } from 'vitest'
import type { CategoryId } from '../src/config'
import {
  HEIGHT,
  arrange,
  dayOf,
  fuss,
  neighbor,
  recentlyWorn,
  shuffle,
  suggestName,
  wear,
  type Placed,
} from '../src/lib/outfit'
import { groups } from '../src/lib/mannequin'
import { askFor, ideasFrom, keyOf } from '../src/lib/stylist'
import type { Item } from '../src/types'

let n = 0
const make = (category: CategoryId, more: Partial<Item> = {}): Item => ({
  id: `${category}${++n}`,
  name: `${category} ${n}`,
  category,
  brand: '',
  colors: ['Black'],
  pattern: 'Plain',
  material: '',
  tags: [],
  occasions: [],
  notes: '',
  in_laundry: false,
  picture: 'original',
  original_path: '',
  shown_path: null,
  created_at: '',
  ...more,
})
const kinds = (p: Placed[]) => p.map((x) => x.item.category).sort()
/** Repeatable random numbers. */
const dice = (seed: number) => {
  seed *= 7919
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

test('a new top takes the old one’s place, and a dress replaces both halves', () => {
  let p = wear(wear([], make('top')), make('bottom'))
  const second = make('top')
  p = wear(p, second)
  expect(kinds(p)).toEqual(['bottom', 'top'])
  expect(p.some((x) => x.item === second)).toBe(true)
  p = wear(wear(p, make('shoes')), make('dress'))
  expect(kinds(p)).toEqual(['dress', 'shoes'])
  expect(kinds(wear(p, make('bottom')))).toEqual(['bottom', 'shoes'])
})
test('a replaced piece keeps the spot you dragged it to', () => {
  const moved = { x: 10, y: 20, w: 30, z: 5 }
  expect(wear([{ item: make('top'), moved }], make('top'))[0].moved).toEqual(moved)
})
test('every layout stays inside the picture, in order from head to toe', () => {
  const all: CategoryId[] = [
    'hat',
    'top',
    'layer',
    'layer',
    'bottom',
    'shoes',
    'bag',
    'accessory',
    'accessory',
    'accessory',
  ]
  for (const set of [
    all,
    all.filter((c) => c !== 'layer'),
    ['dress', 'shoes', 'bag'] as CategoryId[],
    ['top', 'bottom'] as CategoryId[],
  ]) {
    for (const ratio of [0.4, 0.9, 2.2]) {
      const placed = set.map((c) => ({ item: make(c) }))
      const spots = arrange(placed, () => ratio)
      for (const s of spots) {
        const h = s.w / ratio
        expect(s.x - s.w / 2).toBeGreaterThanOrEqual(-1)
        expect(s.x + s.w / 2).toBeLessThanOrEqual(101)
        expect(s.y - h / 2).toBeGreaterThanOrEqual(-1)
        expect(s.y + h / 2).toBeLessThanOrEqual(HEIGHT + 1)
      }
      const y = (c: CategoryId) => spots[set.indexOf(c)]?.y
      if (set.includes('top')) expect(y('top')).toBeLessThan(y('bottom'))
    }
  }
})
test('shuffle keeps locked pieces, skips the laundry and respects the occasion', () => {
  const office = { occasions: ['Office'] }
  const keep = make('top')
  const closet = [
    keep,
    make('top', office),
    make('bottom', office),
    make('bottom', { ...office, in_laundry: true }),
    make('bottom'),
    make('shoes', office),
    make('shoes'),
    make('dress', office),
    make('bag'),
  ]
  for (let seed = 1; seed < 80; seed++) {
    const { next, missing } = shuffle([{ item: keep, locked: true }], closet, 'Office', new Set(), dice(seed))
    expect(next.filter((p) => p.item.category === 'top').map((p) => p.item)).toEqual([keep])
    expect(kinds(next)).not.toContain('dress')
    for (const p of next.slice(1)) {
      expect(p.item.occasions).toContain('Office')
      expect(p.item.in_laundry).toBe(false)
    }
    expect(missing).toEqual([])
  }
})
test('shuffle never mixes a dress with a top or bottom, and wears both kinds', () => {
  const closet = [make('top'), make('bottom'), make('dress'), make('shoes')]
  const seen = new Set<string>()
  for (let seed = 1; seed < 80; seed++) {
    const k = kinds(shuffle([], closet, '', new Set(), dice(seed)).next)
    expect(k.includes('dress') && (k.includes('top') || k.includes('bottom'))).toBe(false)
    seen.add(k.includes('dress') ? 'dress' : 'pair')
  }
  expect(seen.size).toBe(2)
})
test('shuffle says what is missing', () => {
  expect(shuffle([], [make('top')], '', new Set(), dice(3)).missing).toEqual(['bottom', 'shoes'])
  expect(shuffle([], [], '', new Set(), dice(3)).next).toEqual([])
})
test('clashing mixes score worse', () => {
  const calm = [make('top', { colors: ['White'] }), make('bottom', { colors: ['Navy'] })]
  const loud = ['Red', 'Green', 'Pink'].map((c) => make('top', { colors: [c], pattern: 'Striped' }))
  expect(fuss(calm, new Set())).toBeLessThan(fuss(loud, new Set()))
  expect(fuss(calm, new Set([calm[0].id]))).toBeGreaterThan(fuss(calm, new Set()))
})
test('swapping goes around and skips the laundry', () => {
  const [a, b, c] = [make('hat'), make('hat', { in_laundry: true }), make('hat')]
  const on = [{ item: a }]
  expect(neighbor(on, a, [a, b, c], 1)).toBe(c)
  expect(neighbor(on, a, [a, b, c], -1)).toBe(c)
  expect(neighbor(on, a, [a, b], 1)).toBeUndefined()
})
test('names and days', () => {
  expect(
    suggestName([
      make('shoes', { name: 'Loafers' }),
      make('bottom', { name: 'Dark jeans' }),
      make('top', { name: 'White tee' }),
    ]),
  ).toBe('White tee and dark jeans')
  expect(dayOf(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
  const now = new Date()
  const w = (ago: number, id: string) => ({
    id,
    created_at: '',
    outfit_id: null,
    name: '',
    day: dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago)),
    pieces: [{ item_id: id, x: 0, y: 0, w: 1, z: 1 }],
  })
  expect([...recentlyWorn([w(1, 'near'), w(20, 'far'), w(-3, 'planned')])]).toEqual(['near'])
})

const nothing = { outfits: [], passes: [], wears: [], seen: [] }
test('the stylist gets words, not laundry, and must-have pieces come first', () => {
  const [a, b, c] = [
    make('top', { name: 'Tee | odd\nname' }),
    make('bottom', { in_laundry: true }),
    make('dress', { in_laundry: true }),
  ]
  const { pool, body } = askFor(' Date ', [a, b, c], [c], {
    ...nothing,
    passes: [{ id: '', created_at: '', item_ids: [a.id, 'deleted'], reason: 'Too formal' }],
  })
  expect(pool).toEqual([c, a])
  expect(body.must).toEqual([1])
  expect(body.pieces[1].split(' | ')).toHaveLength(8)
  expect(body.passed).toEqual([{ pieces: [2], reason: 'Too formal' }])
  expect(JSON.stringify(body)).not.toMatch(/path|blob|http/)
})
test('suggestions follow the outfit rules, keep must-haves and never repeat', () => {
  const pool = [make('dress'), make('top'), make('bottom'), make('shoes')]
  const [dress, top, bottom, shoes] = pool
  const say = (...pieces: number[]) => ({ name: 'n', why: 'w', pieces })
  const ideas = ideasFrom([say(1, 2, 3, 4), say(3, 2, 4), say(4, 2, 3), say(4), say(99)], pool, [], new Set())
  expect(ideas.map((i) => keyOf(i.items))).toEqual([keyOf([top, bottom, shoes])])
  expect(ideasFrom([say(2, 3, 4)], pool, [dress], new Set())[0].items).toEqual([shoes, dress])
  expect(ideasFrom([say(2, 3)], pool, [], new Set([keyOf([bottom, top])]))).toEqual([])
})

test('the mannequin gets at most four pictures, with nothing left out', () => {
  const cats = (g: Item[][]) => g.map((x) => x.map((i) => i.category))
  expect(cats(groups([make('shoes'), make('top'), make('bottom')]))).toEqual([['top'], ['bottom'], ['shoes']])
  const full = (['hat', 'top', 'layer', 'layer', 'bottom', 'shoes', 'bag', 'accessory'] as CategoryId[]).map(
    (c) => make(c),
  )
  expect(cats(groups(full))).toEqual([
    ['top'],
    ['bottom'],
    ['layer'],
    ['layer', 'shoes', 'bag', 'hat', 'accessory'],
  ])
  expect(groups(full).flat()).toHaveLength(8)
})
