/** Change the app's name here. index.html and public/manifest.webmanifest hold it too. */
export const APP_NAME = 'Getup'

export const CATEGORIES = [
  { id: 'hat', label: 'Hats', one: 'Hat', on: 'shelf' },
  { id: 'top', label: 'Tops', one: 'Top', on: 'rail' },
  { id: 'layer', label: 'Layers', one: 'Layer', on: 'rail' },
  { id: 'dress', label: 'Dresses', one: 'Dress', on: 'rail' },
  { id: 'bottom', label: 'Bottoms', one: 'Bottom', on: 'rail' },
  { id: 'shoes', label: 'Shoes', one: 'Shoes', on: 'shelf' },
  { id: 'bag', label: 'Bags', one: 'Bag', on: 'shelf' },
  { id: 'accessory', label: 'Accessories', one: 'Accessory', on: 'shelf' },
] as const

export type CategoryId = (typeof CATEGORIES)[number]['id']

/** Starting suggestions. People can type their own as well. */
export const OCCASIONS = ['Everyday', 'Office', 'Date', 'Going out', 'Formal', 'Workout', 'Travel']

export const SUPABASE_URL: string | undefined = import.meta.env.VITE_SUPABASE_URL
export const SUPABASE_KEY: string | undefined = import.meta.env.VITE_SUPABASE_KEY
/** Without Supabase settings the app still runs, saving to this browser only. */
export const HAS_CLOUD = Boolean(SUPABASE_URL && SUPABASE_KEY)
/** Set only for the shareable preview, which opens with drawn sample clothes. */
export const IS_PREVIEW = import.meta.env.VITE_PREVIEW === '1'
