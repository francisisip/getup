import type { CategoryId } from '../config'
import type { Item } from '../types'

/** The image model takes four pictures. Big pieces get their own, and everything else shares the last one. */
export function groups(items: Item[]): Item[][] {
  const big: Item[] = []
  for (const type of ['dress', 'top', 'bottom', 'layer'] as CategoryId[]) {
    const one = items.find((i) => i.category === type)
    if (one && big.length < 3) big.push(one)
  }
  const order: CategoryId[] = ['layer', 'shoes', 'bag', 'hat', 'accessory', 'dress', 'top', 'bottom']
  const rest = items
    .filter((i) => !big.includes(i))
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category))
    .slice(0, 6)
  // With pictures to spare, small pieces get their own too, which keeps more detail.
  if (big.length + rest.length <= 4) return [...big, ...rest].map((i) => [i])
  return [...big.map((i) => [i]), rest]
}
