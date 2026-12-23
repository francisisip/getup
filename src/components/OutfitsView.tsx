import { useMemo, useState, type FormEvent } from 'react'
import { ranked } from '../lib/ranked'
import { wornLine } from '../lib/outfit'
import type { Item, Outfit, Wear } from '../types'
import { Next } from './Icons'
import { OutfitPicture } from './OutfitPicture'

export function OutfitsView({
  outfits,
  wears,
  items,
  onOpen,
  onAsk,
}: {
  outfits: Outfit[]
  wears: Wear[]
  items: Map<string, Item>
  onOpen: (id: string) => void
  onAsk: (wish: string) => void
}) {
  const [occasion, setOccasion] = useState('')
  const occasions = useMemo(() => ranked(outfits.flatMap((o) => o.occasions)), [outfits])
  const shown = occasions.includes(occasion) ? outfits.filter((o) => o.occasions.includes(occasion)) : outfits
  const ask = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onAsk(String(new FormData(e.currentTarget).get('wish')).trim())
  }
  return (
    <>
      {items.size > 0 && (
        <form className="wish-line" onSubmit={ask}>
          <label htmlFor="wish-line">What are you dressing for?</label>
          <div>
            <input
              id="wish-line"
              name="wish"
              maxLength={300}
              autoComplete="off"
              enterKeyHint="go"
              placeholder="Dinner date, not too formal"
            />
            <button className="icon" aria-label="Ask the stylist">
              <Next />
            </button>
          </div>
        </form>
      )}
      {occasions.length > 0 && (
        <nav className="types scroller across" aria-label="Filter outfits">
          <button
            type="button"
            className="tab"
            aria-pressed={shown === outfits}
            onClick={() => setOccasion('')}
          >
            All<small>{outfits.length}</small>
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
        </nav>
      )}
      {outfits.length ? (
        <div className="grid looks">
          {shown.map((o) => (
            <button key={o.id} type="button" className="piece" onClick={() => onOpen(o.id)}>
              <span className="tile">
                <OutfitPicture pieces={o.pieces} items={items} />
              </span>
              <span className="caption">{o.name}</span>
              <span className="caption soft">
                {wornLine(
                  wears.filter((w) => w.outfit_id === o.id).map((w) => w.day),
                  { month: 'short', day: 'numeric' },
                )}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <section className="blank">
          <h2>No outfits yet</h2>
          <p>
            {items.size
              ? 'Put one together yourself, shuffle, or tell the stylist what the day looks like.'
              : 'Add a few clothes first, then mix them here.'}
          </p>
        </section>
      )}
    </>
  )
}
