import type { CategoryId } from './config'

export type Picture = 'ironed' | 'cutout' | 'original'

export interface Details {
  name: string
  category: CategoryId
  brand: string
  colors: string[]
  pattern: string
  material: string
  tags: string[]
  occasions: string[]
  notes: string
}

export interface Item extends Details {
  id: string
  in_laundry: boolean
  picture: Picture
  original_path: string
  /** The ironed or cut-out picture. Null when the original photo is the one shown. */
  shown_path: string | null
  created_at: string
}

export interface NewImages {
  original: Blob
  picture: Picture
  shown: Blob | null
}

export interface Store {
  list(): Promise<Item[]>
  create(details: Details, images: NewImages): Promise<Item>
  update(id: string, patch: Partial<Details & Pick<Item, 'in_laundry'>>): Promise<Item>
  setPicture(item: Item, picture: Picture, shown: Blob | null): Promise<Item>
  remove(item: Item): Promise<void>
  url(path: string): Promise<string>
  blob(path: string): Promise<Blob>
}

export const EMPTY: Details = {
  name: '', category: 'top', brand: '', colors: [], pattern: '', material: '', tags: [], occasions: [], notes: '',
}

export const pathOf = (item: Item) =>
  item.picture === 'original' || !item.shown_path ? item.original_path : item.shown_path
