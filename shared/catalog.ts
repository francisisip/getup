/** The clothing types and occasions, shared by the website and the server functions. */
export const CATEGORIES = [
  { id: 'hat', on: 'shelf', label: 'Hats', one: 'Hat' },
  { id: 'top', on: 'rail', label: 'Tops', one: 'Top' },
  { id: 'layer', on: 'rail', label: 'Layers', one: 'Layer' },
  { id: 'dress', on: 'rail', label: 'Dresses', one: 'Dress' },
  { id: 'bottom', on: 'rail', label: 'Bottoms', one: 'Bottom' },
  { id: 'shoes', on: 'shelf', label: 'Shoes', one: 'Shoes' },
  { id: 'bag', on: 'shelf', label: 'Bags', one: 'Bag' },
  { id: 'accessory', on: 'shelf', label: 'Accessories', one: 'Accessory' },
] as const

export type CategoryId = (typeof CATEGORIES)[number]['id']

export const CATEGORY_IDS: readonly CategoryId[] = CATEGORIES.map((c) => c.id)

/** Starting suggestions. People can type their own as well. */
export const OCCASIONS = ['Everyday', 'Office', 'Date', 'Going out', 'Formal', 'Workout', 'Travel']
