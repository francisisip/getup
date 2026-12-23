import { useMemo, useState } from 'react'
import { APP_NAME, IS_PREVIEW, OCCASIONS } from '../config'
import { ranked } from '../lib/ranked'
import { wornLine } from '../lib/outfit'
import type { Item, Outfit, Pass, Wear } from '../types'
import { AccountSheet } from './AccountSheet'
import { AddSheet } from './AddSheet'
import { CalendarView } from './CalendarView'
import { ClosetView } from './Closet'
import { Days, Looks, Person, Plus, Rail, Search, Spark } from './Icons'
import { ItemSheet } from './ItemSheet'
import { MakerSheet } from './MakerSheet'
import { OutfitSheet } from './OutfitSheet'
import { OutfitsView } from './OutfitsView'
import { StylistSheet } from './StylistSheet'

type Change<T> = (fn: (all: T[]) => T[]) => void
type Page = 'closet' | 'outfits' | 'calendar'
const PAGES = [
  ['closet', 'Closet', Rail],
  ['outfits', 'Outfits', Looks],
  ['calendar', 'Calendar', Days],
] as const
const startPage = (): Page => {
  const h = location.hash.slice(1)
  return h === 'outfits' || h === 'calendar' ? h : 'closet'
}

export function Home({
  items,
  setItems,
  outfits,
  setOutfits,
  wears,
  setWears,
  passes,
  setPasses,
  outfitsNote,
  email,
}: {
  items: Item[]
  setItems: Change<Item>
  outfits: Outfit[]
  setOutfits: Change<Outfit>
  wears: Wear[]
  setWears: Change<Wear>
  passes: Pass[]
  setPasses: Change<Pass>
  /** Set when outfits could not be loaded, with what to do about it. */
  outfitsNote: string
  email?: string
}) {
  const [page, setPage] = useState<Page>(startPage)
  const [query, setQuery] = useState('')
  const [sheet, setSheet] = useState<'' | 'add' | 'account'>('')
  const [itemId, setItemId] = useState('')
  const [outfitId, setOutfitId] = useState('')
  const [maker, setMaker] = useState<{
    outfit?: Outfit
    around?: Item
    idea?: { items: Item[]; name: string }
  } | null>(null)
  const [stylist, setStylist] = useState<{ around?: Item } | null>(null)
  const [said, setSaid] = useState({ text: '', n: 0 })
  const say = (text: string) => setSaid((s) => ({ text, n: s.n + 1 }))

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items])
  const known = useMemo(
    () => ({
      occasions: ranked([...items, ...outfits].flatMap((i) => i.occasions)),
      tags: ranked(items.flatMap((i) => i.tags)),
      brands: ranked(items.map((i) => i.brand)),
    }),
    [items, outfits],
  )
  const item = byId.get(itemId)
  const outfit = outfits.find((o) => o.id === outfitId)

  const go = (to: Page) => {
    setPage(to)
    try {
      history.replaceState(null, '', to === 'closet' ? location.pathname + location.search : `#${to}`)
    } catch {
      /* the address is only a shortcut */
    }
    scrollTo(0, 0)
  }
  const worn = (w: Wear) => {
    setWears((all) => [w, ...all])
    say('Added to your calendar')
  }
  const unworn = (id: string) => setWears((all) => all.filter((w) => w.id !== id))

  return (
    <>
      <header className="top" data-search={page === 'closet' && items.length > 0}>
        <h1>{APP_NAME}</h1>
        <nav className="pages" aria-label="Pages">
          {PAGES.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-current={page === id ? 'page' : undefined}
              onClick={() => go(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        {page === 'closet' && items.length > 0 && (
          <label className="search">
            <Search />
            <input
              type="search"
              value={query}
              placeholder="Search color, brand, tag…"
              aria-label="Search your closet"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <button
          type="button"
          className="round account"
          aria-label="Account"
          onClick={() => setSheet('account')}
        >
          <Person />
        </button>
      </header>
      <main className="wardrobe">
        {IS_PREVIEW && page === 'closet' && (
          <p className="hint preview">Preview with drawn sample clothes. Try adding a photo of your own.</p>
        )}
        {page === 'closet' && (
          <ClosetView items={items} query={query} onClear={() => setQuery('')} onOpen={setItemId} />
        )}
        {page !== 'closet' && outfitsNote && (
          <section className="empty">
            <h2>Outfits aren't ready yet</h2>
            <p>{outfitsNote}</p>
          </section>
        )}
        {page === 'outfits' && !outfitsNote && (
          <OutfitsView outfits={outfits} items={byId} onOpen={setOutfitId} />
        )}
        {page === 'calendar' && !outfitsNote && (
          <CalendarView wears={wears} outfits={outfits} items={byId} onWorn={worn} onUnworn={unworn} />
        )}
      </main>
      {page === 'closet' && (
        <button type="button" className="fab" onClick={() => setSheet('add')}>
          <Plus />
          Add clothes
        </button>
      )}
      {page === 'outfits' && !outfitsNote && items.length > 0 && (
        <div className="fabs">
          <button type="button" className="fab" onClick={() => setMaker({})}>
            <Plus />
            Make an outfit
          </button>
          <button type="button" className="fab second" onClick={() => setStylist({})}>
            <Spark />
            Stylist
          </button>
        </div>
      )}
      <p className="toast" role="status" key={said.n}>
        {said.text && <span>{said.text}</span>}
      </p>

      {sheet === 'add' && (
        <AddSheet
          known={known}
          onClose={() => setSheet('')}
          onSaved={(i) => {
            setItems((all) => [i, ...all])
            say(`${i.name} saved`)
          }}
        />
      )}
      {sheet === 'account' && (
        <AccountSheet email={email} count={items.length} onClose={() => setSheet('')} />
      )}
      {outfit && (
        <OutfitSheet
          key={outfit.id}
          outfit={outfit}
          items={byId}
          wears={wears}
          onClose={() => setOutfitId('')}
          onEdit={() => {
            setOutfitId('')
            setMaker({ outfit })
          }}
          onPiece={(i) => {
            setOutfitId('')
            setItemId(i.id)
          }}
          onWorn={worn}
          onUnworn={unworn}
          onPicture={(o) => setOutfits((all) => all.map((x) => (x.id === o.id ? o : x)))}
          onRemoved={() => {
            setOutfits((all) => all.filter((o) => o.id !== outfit.id))
            setWears((all) => all.map((w) => (w.outfit_id === outfit.id ? { ...w, outfit_id: null } : w)))
            say(`${outfit.name} deleted`)
          }}
        />
      )}
      {item && (
        <ItemSheet
          key={item.id}
          item={item}
          known={known}
          onClose={() => setItemId('')}
          worn={wornLine([
            ...new Set(wears.filter((w) => w.pieces.some((p) => p.item_id === item.id)).map((w) => w.day)),
          ])}
          inOutfits={outfits.filter((o) => o.pieces.some((p) => p.item_id === item.id)).length}
          onMix={
            outfitsNote
              ? undefined
              : () => {
                  setItemId('')
                  setMaker({ around: item })
                }
          }
          onStyle={
            outfitsNote
              ? undefined
              : () => {
                  setItemId('')
                  setStylist({ around: item })
                }
          }
          onChanged={(i) => setItems((all) => all.map((x) => (x.id === i.id ? i : x)))}
          onRemoved={(i) => {
            setItems((all) => all.filter((x) => x.id !== i.id))
            say(`${i.name} deleted`)
          }}
        />
      )}
      {stylist && (
        <StylistSheet
          items={items}
          outfits={outfits}
          wears={wears}
          passes={passes}
          {...stylist}
          onClose={() => setStylist(null)}
          onSaved={(o) => {
            setOutfits((all) => [o, ...all])
            say(`${o.name} saved`)
          }}
          onPassed={(p) => setPasses((all) => [p, ...all].slice(0, 20))}
          onChange={(pieces, name) => setMaker({ idea: { items: pieces, name } })}
        />
      )}
      {maker && (
        <MakerSheet
          items={items}
          wears={wears}
          {...maker}
          knownOccasions={known.occasions.length ? known.occasions : OCCASIONS}
          onClose={() => setMaker(null)}
          onWorn={worn}
          onSaved={(o) => {
            setOutfits((all) =>
              all.some((x) => x.id === o.id) ? all.map((x) => (x.id === o.id ? o : x)) : [o, ...all],
            )
            say(`${o.name} saved`)
            setStylist(null)
            go('outfits')
          }}
        />
      )}
    </>
  )
}
