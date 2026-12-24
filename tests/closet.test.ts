import { expect, test } from 'vitest'
import { NO_FILTER, browse, timesWorn } from '../src/lib/closet'
import { dayOf } from '../src/lib/outfit'
import { MISSING, choices } from '../src/lib/traits'
import { EMPTY, type Item, type Wear } from '../src/types'

const item = (id: string, more: Partial<Item> = {}): Item => ({
  ...EMPTY,
  id,
  name: id,
  in_laundry: false,
  picture: 'original',
  original_path: id,
  shown_path: null,
  created_at: '',
  ...more,
})
const closet = [
  item('jeans', { category: 'bottom', brand: 'Uniqlo', colors: ['Navy'], occasions: ['Everyday'] }),
  item('tee', { category: 'top', colors: ['White'], in_laundry: true, occasions: ['Everyday'] }),
  item('cap', { category: 'hat', colors: ['Navy'] }),
]
const ids = (filter: Partial<typeof NO_FILTER>, worn = new Map<string, number>()) =>
  browse(closet, { ...NO_FILTER, ...filter }, worn).map((i) => i.id)

test('the closet runs from head to toe, or newest first', () => {
  expect(ids({})).toEqual(['cap', 'tee', 'jeans'])
  expect(ids({ sort: 'new' })).toEqual(['jeans', 'tee', 'cap'])
})
test('every search word has to match, in any order', () => {
  expect(ids({ query: 'navy' })).toEqual(['cap', 'jeans'])
  expect(ids({ query: ' UNIQLO  navy ' })).toEqual(['jeans'])
  expect(ids({ query: 'uniqlo white' })).toEqual([])
})
test('filters work together', () => {
  expect(ids({ occasion: 'Everyday' })).toEqual(['tee', 'jeans'])
  expect(ids({ occasion: 'Everyday', clean: true })).toEqual(['jeans'])
  expect(ids({ type: 'hat', occasion: 'Everyday' })).toEqual([])
})
test('filters by color, design and fabric', () => {
  const pieces = [
    item('Blouse', { colors: ['Light blue'], material: 'Cotton blend', tags: ['ruffles', 'boxy'] }),
    item('Navy frilly linen top'),
    item('Lace-up boots', { colors: ['Oxblood', 'Neon'], material: 'raffia', pattern: 'plain' }),
    item('Thing'),
  ]
  const found = (f: Partial<typeof NO_FILTER>) =>
    browse(pieces, { ...NO_FILTER, ...f }, new Map()).map((i) => pieces.indexOf(i))
  expect(found({ color: 'Blue' })).toEqual([0, 1])
  expect(found({ color: 'Neon' })).toEqual([2])
  expect(found({ design: 'Ruffled' })).toEqual([0, 1])
  expect(found({ design: 'Lace' })).toEqual([])
  expect(found({ design: 'Boxy' })).toEqual([0])
  expect(found({ fabric: 'Linen' })).toEqual([1])
  expect(found({ fabric: 'Raffia' })).toEqual([2])
  expect(found({ design: 'Ruffled', fabric: 'Cotton' })).toEqual([0])
  expect(found({ fabric: MISSING })).toEqual([3])
  expect(choices(pieces, 'color')).toEqual({ values: ['Blue', 'Red', 'Neon'], tags: [], missing: true })
  expect(choices(pieces, 'design')).toEqual({ values: ['Ruffled', 'Plain'], tags: ['Boxy'], missing: true })
})
test('sorting by wear counts days, not outfits, and leaves out plans', () => {
  const wear = (day: string, ...on: string[]) =>
    ({ day, pieces: on.map((item_id) => ({ item_id })) }) as unknown as Wear
  const tomorrow = dayOf(new Date(Date.now() + 86_400_000))
  const worn = timesWorn([
    wear('2026-01-01', 'tee'),
    wear('2026-01-01', 'tee', 'jeans'),
    wear('2026-01-02', 'jeans'),
    wear(tomorrow, 'cap'),
  ])
  expect(Object.fromEntries(worn)).toEqual({ tee: 1, jeans: 2 })
  expect(ids({ sort: 'most' }, worn)).toEqual(['jeans', 'tee', 'cap'])
  expect(ids({ sort: 'least' }, worn)).toEqual(['cap', 'tee', 'jeans'])
})
test('browsing never reorders the closet itself', () => {
  ids({ sort: 'most' })
  expect(closet.map((i) => i.id)).toEqual(['jeans', 'tee', 'cap'])
})
