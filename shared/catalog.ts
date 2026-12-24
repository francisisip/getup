/** The clothing types and occasions, shared by the website and the server functions. */
export const CATEGORIES = [
  { id: 'hat', label: 'Hats', one: 'Hat' },
  { id: 'top', label: 'Tops', one: 'Top' },
  { id: 'layer', label: 'Layers', one: 'Layer' },
  { id: 'dress', label: 'Dresses', one: 'Dress' },
  { id: 'bottom', label: 'Bottoms', one: 'Bottom' },
  { id: 'shoes', label: 'Shoes', one: 'Shoes' },
  { id: 'bag', label: 'Bags', one: 'Bag' },
  { id: 'accessory', label: 'Accessories', one: 'Accessory' },
] as const

export type CategoryId = (typeof CATEGORIES)[number]['id']

export const CATEGORY_IDS: readonly CategoryId[] = CATEGORIES.map((c) => c.id)

/** Starting suggestions. People can type their own as well. */
export const OCCASIONS = ['Everyday', 'Office', 'Date', 'Going out', 'Formal', 'Workout', 'Travel']

/** Design details worth filtering by. They are saved as tags, so people can add their own next to them. */
export const DESIGN_DETAILS = [
  'ruffled',
  'lace',
  'pleated',
  'embroidered',
  'puff sleeve',
  'off shoulder',
  'halter',
  'button-down',
  'collared',
  'wrap',
  'backless',
  'ribbed',
  'sheer',
  'cropped',
  'bow',
  'slit',
]
