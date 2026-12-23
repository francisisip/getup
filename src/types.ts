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

/** One piece in an outfit picture. The picture is 100 wide and 400/3 high; x and y are the piece's center. */
export interface Spot {
  item_id: string
  x: number
  y: number
  w: number
  z: number
}

export interface OutfitDraft {
  name: string
  occasions: string[]
  pieces: Spot[]
}
export interface Outfit extends OutfitDraft {
  id: string
  created_at: string
  /** The mannequin picture, and which pieces it shows. */
  model_path?: string | null
  model_key?: string | null
}

export interface WearDraft {
  day: string
  outfit_id: string | null
  name: string
  pieces: Spot[]
}
export interface Wear extends WearDraft {
  id: string
  created_at: string
}

/** A suggestion that was turned down. */
export interface Pass {
  id: string
  item_ids: string[]
  reason: string
  created_at: string
}

export interface Store {
  outfits(): Promise<Outfit[]>
  saveOutfit(draft: OutfitDraft, id?: string): Promise<Outfit>
  removeOutfit(outfit: Outfit): Promise<void>
  /** Saves a mannequin picture on an outfit, replacing the old one. */
  setModel(outfit: Outfit, picture: Blob, key: string): Promise<Outfit>
  wears(): Promise<Wear[]>
  addWear(draft: WearDraft): Promise<Wear>
  removeWear(id: string): Promise<void>
  /** The most recent ones only. */
  passes(): Promise<Pass[]>
  addPass(item_ids: string[], reason: string): Promise<Pass>

  list(): Promise<Item[]>
  create(details: Details, images: NewImages): Promise<Item>
  update(id: string, patch: Partial<Details & Pick<Item, 'in_laundry'>>): Promise<Item>
  setPicture(item: Item, picture: Picture, shown: Blob | null): Promise<Item>
  remove(item: Item): Promise<void>
  url(path: string): Promise<string>
  blob(path: string): Promise<Blob>
}

export const EMPTY: Details = {
  name: '',
  category: 'top',
  brand: '',
  colors: [],
  pattern: '',
  material: '',
  tags: [],
  occasions: [],
  notes: '',
}

export const pathOf = (item: Item) =>
  item.picture === 'original' || !item.shown_path ? item.original_path : item.shown_path
