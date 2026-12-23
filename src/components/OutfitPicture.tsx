import { useEffect, useState } from 'react'
import { HEIGHT } from '../lib/outfit'
import { load } from '../lib/image'
import { pathOf, type Item, type Spot, type Store } from '../types'
import { Pic, useStore } from './Pic'

export const place = (s: Spot) => ({
  left: `${s.x}%`,
  top: `${(s.y / HEIGHT) * 100}%`,
  width: `${s.w}%`,
  zIndex: s.z,
})

/** The pieces of an outfit laid out in one picture. Pieces deleted from the closet are left out. */
export function OutfitPicture({
  pieces,
  items,
  label,
}: {
  pieces: Spot[]
  items: Map<string, Item>
  label?: string
}) {
  const here = pieces.filter((s) => items.has(s.item_id))
  return (
    <span className="flat" role={label ? 'img' : undefined} aria-label={label}>
      {here.map((s) => (
        <span key={s.item_id} className="flat-piece" style={place(s)}>
          <Pic item={items.get(s.item_id)!} />
        </span>
      ))}
      {!here.length && <span className="pic-missing">These pieces are no longer in your closet</span>}
    </span>
  )
}

const known = new Map<string, number>()
/** Width divided by height for each item's picture, filled in as pictures load. */
export function useRatios(items: Item[]) {
  const store = useStore()
  const [, tick] = useState(0)
  const paths = items.map(pathOf).join()
  useEffect(() => {
    let live = true
    for (const path of paths.split(',')) {
      if (!path || known.has(path)) continue
      void store.url(path).then(
        (src) => {
          const img = new Image()
          img.onload = () => {
            known.set(path, img.naturalWidth / img.naturalHeight || 1)
            if (live) tick((n) => n + 1)
          }
          img.src = src
        },
        () => {},
      )
    }
    return () => {
      live = false
    }
  }, [paths, store])
  return (i: Item) => known.get(pathOf(i)) ?? 0.85
}

/** Draws the outfit as one PNG, for sending to someone. */
export async function drawOutfit(pieces: Spot[], items: Map<string, Item>, store: Store): Promise<Blob> {
  const W = 1080
  const c = document.createElement('canvas')
  c.width = W
  c.height = Math.round((W * HEIGHT) / 100)
  const x = c.getContext('2d')!
  x.fillStyle = '#ffffff'
  x.fillRect(0, 0, c.width, c.height)
  x.imageSmoothingQuality = 'high'
  for (const s of [...pieces].sort((a, b) => a.z - b.z)) {
    const item = items.get(s.item_id)
    if (!item) continue
    const img = await load(await store.blob(pathOf(item)))
    const w = (s.w / 100) * W
    const h = (w * img.naturalHeight) / img.naturalWidth
    x.drawImage(img, (s.x / 100) * W - w / 2, (s.y / 100) * W - h / 2, w, h)
  }
  return new Promise((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be made.'))), 'image/png'),
  )
}
