import { expect, test } from 'vitest'
import { NO_FILTER, browse, timesWorn } from '../src/lib/closet'
import { dayOf } from '../src/lib/outfit'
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
