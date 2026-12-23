import { useMemo, useState } from 'react'
import type { Item, Outfit } from '../types'
import { OutfitPicture } from './OutfitPicture'

export function OutfitsView({
  outfits,
  items,
  onOpen,
}: {
  outfits: Outfit[]
  items: Map<string, Item>
  onOpen: (id: string) => void
}) {
  const [occasion, setOccasion] = useState('')
  const occasions = useMemo(() => [...new Set(outfits.flatMap((o) => o.occasions))], [outfits])
  const shown = occasions.includes(occasion) ? outfits.filter((o) => o.occasions.includes(occasion)) : outfits
  if (!outfits.length)
    return (
      <section className="empty">
        <div className="empty-flat">
          <i />
          <i />
          <i />
        </div>
        <h2>No outfits yet</h2>
        <p>
          {items.size
            ? 'Pick pieces yourself, shuffle, or ask the stylist.'
            : 'Add a few clothes first, then mix them here.'}
        </p>
      </section>
    )
  return (
    <>
      {occasions.length > 0 && (
        <nav className="filters" aria-label="Filter outfits">
          <div className="scroller">
            <button
              type="button"
              className="tab"
              aria-pressed={shown === outfits}
              onClick={() => setOccasion('')}
            >
              All
            </button>
            {occasions.map((o) => (
              <button
                key={o}
                type="button"
                className="tab"
                aria-pressed={occasion === o}
                onClick={() => setOccasion(o)}
              >
                {o}
              </button>
            ))}
          </div>
        </nav>
      )}
      <div className="looks">
        {shown.map((o) => (
          <button key={o.id} type="button" className="look" onClick={() => onOpen(o.id)}>
            <OutfitPicture pieces={o.pieces} items={items} />
            <span className="look-name">{o.name}</span>
          </button>
        ))}
      </div>
    </>
  )
}
