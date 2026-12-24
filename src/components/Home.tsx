import { useMemo, useState, type MouseEvent } from 'react'
import { APP_NAME, IS_PREVIEW, OCCASIONS } from '../config'
import type { Closet } from '../hooks/useCloset'
import { PAGES, usePage } from '../hooks/usePage'
import { timesWorn } from '../lib/closet'
import { today, wornLine } from '../lib/outfit'
import { ranked } from '../lib/ranked'
import type { Item, Outfit } from '../types'
import { AccountSheet } from './AccountSheet'
import { AddSheet } from './AddSheet'
import { CalendarView } from './CalendarView'
import { ClosetView } from './Closet'
import { Person, Plus } from './Icons'
import { ItemSheet } from './ItemSheet'
import { MakerSheet } from './MakerSheet'
import { OutfitSheet } from './OutfitSheet'
import { OutfitsView } from './OutfitsView'
import { StylistSheet } from './StylistSheet'

/** What is open over the page. */
type Panel =
  | { kind: 'add' }
  | { kind: 'account' }
  | { kind: 'item'; id: string }
  | { kind: 'outfit'; id: string }
  | { kind: 'stylist'; around?: Item; wish?: string }

/** The outfit maker opens over the stylist, so it is kept apart from the other panels. */
type Making = { outfit?: Outfit; around?: Item; idea?: { items: Item[]; name: string } }

const PRIMARY = { closet: 'Add clothes', outfits: 'New outfit', calendar: 'Log today' } as const

export function Home({ closet, email }: { closet: Closet; email?: string }) {
  const { items, outfits, wears, passes, outfitsNote, settled, change } = closet
  const [page, go] = usePage()
  /** Goes up each time the name is clicked, which starts the closet over without filters. */
  const [visit, setVisit] = useState(0)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [making, setMaking] = useState<Making | null>(null)
  const [day, setDay] = useState('')
  const [said, setSaid] = useState({ text: '', n: 0 })
  const say = (text: string) => setSaid((s) => ({ text, n: s.n + 1 }))
  const close = () => setPanel(null)

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items])
  const worn = useMemo(() => timesWorn(wears), [wears])
  const known = useMemo(
    () => ({
      occasions: ranked([...items, ...outfits].flatMap((i) => i.occasions)),
      tags: ranked(items.flatMap((i) => i.tags)),
      brands: ranked(items.map((i) => i.brand)),
    }),
    [items, outfits],
  )
  const item = panel?.kind === 'item' ? byId.get(panel.id) : undefined
  const outfit = panel?.kind === 'outfit' ? outfits.find((o) => o.id === panel.id) : undefined
  const withItem = item ? outfits.filter((o) => o.pieces.some((p) => p.item_id === item.id)) : []

  const goHome = (e: MouseEvent) => {
    // Opening it in a new tab should still work.
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    setVisit((n) => n + 1)
    go('closet')
  }
  const outfitsReady = settled && !outfitsNote
  const canStart = page === 'closet' || (outfitsReady && (page === 'calendar' || items.length > 0))
  const start = () => {
    if (page === 'closet') setPanel({ kind: 'add' })
    else if (page === 'outfits') setMaking({})
    else setDay(today())
  }
  const calendar = {
    onWorn(w: Parameters<typeof change.wear>[0]) {
      change.wear(w)
      say(w.day > today() ? 'Planned' : 'Added to your calendar')
    },
    onUnworn: change.dropWear,
  }

  return (
    <>
      <header className="masthead">
        <h1 className="wordmark">
          <a href={location.pathname} aria-label={`${APP_NAME}, go to your closet`} onClick={goHome}>
            {APP_NAME}
          </a>
        </h1>
        <div className="bar">
          <nav className="pages" aria-label="Pages">
            {PAGES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-current={page === id ? 'page' : undefined}
                onClick={() => go(id)}
              >
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="primary" disabled={!canStart} onClick={start}>
            <Plus />
            <span>{PRIMARY[page]}</span>
          </button>
        </div>
        <button
          type="button"
          className="icon account"
          aria-label="Account"
          onClick={() => setPanel({ kind: 'account' })}
        >
          <Person />
        </button>
      </header>

      <main className="page">
        {page === 'closet' && (
          <ClosetView key={visit} items={items} worn={worn} onOpen={(id) => setPanel({ kind: 'item', id })} />
        )}
        {page !== 'closet' && !settled && (
          <p className="hint" role="status">
            Getting your outfits…
          </p>
        )}
        {page !== 'closet' && outfitsNote && (
          <section className="blank">
            <h2>Outfits aren't ready yet</h2>
            <p>{outfitsNote}</p>
          </section>
        )}
        {page === 'outfits' && outfitsReady && (
          <OutfitsView
            outfits={outfits}
            wears={wears}
            items={byId}
            onOpen={(id) => setPanel({ kind: 'outfit', id })}
            onAsk={(wish) => setPanel({ kind: 'stylist', wish })}
          />
        )}
        {page === 'calendar' && outfitsReady && (
          <CalendarView
            wears={wears}
            outfits={outfits}
            items={byId}
            open={day}
            onOpen={setDay}
            {...calendar}
          />
        )}
        {IS_PREVIEW && <p className="hint preview">A preview with drawn sample clothes.</p>}
      </main>

      <p className="toast" role="status" key={said.n}>
        {said.text && <span>{said.text}</span>}
      </p>

      {panel?.kind === 'add' && (
        <AddSheet
          known={known}
          onClose={close}
          onSaved={(i) => {
            change.item(i)
            say(`${i.name} saved`)
          }}
        />
      )}
      {panel?.kind === 'account' && <AccountSheet email={email} count={items.length} onClose={close} />}
      {item && (
        <ItemSheet
          key={item.id}
          item={item}
          known={known}
          worn={
            settled
              ? wornLine([
                  ...new Set(
                    wears.filter((w) => w.pieces.some((p) => p.item_id === item.id)).map((w) => w.day),
                  ),
                ])
              : ''
          }
          outfits={withItem}
          items={byId}
          onClose={close}
          onOutfit={(o) => setPanel({ kind: 'outfit', id: o.id })}
          onMix={
            outfitsReady
              ? () => {
                  close()
                  setMaking({ around: item })
                }
              : undefined
          }
          onStyle={outfitsReady ? () => setPanel({ kind: 'stylist', around: item }) : undefined}
          onChanged={change.item}
          onRemoved={(i) => {
            change.dropItem(i.id)
            say(`${i.name} deleted`)
          }}
        />
      )}
      {outfit && (
        <OutfitSheet
          key={outfit.id}
          outfit={outfit}
          items={byId}
          wears={wears}
          onClose={close}
          onEdit={() => {
            close()
            setMaking({ outfit })
          }}
          onPiece={(i) => setPanel({ kind: 'item', id: i.id })}
          onPicture={change.outfit}
          onRemoved={() => {
            change.dropOutfit(outfit.id)
            say(`${outfit.name} deleted`)
          }}
          {...calendar}
        />
      )}
      {panel?.kind === 'stylist' && (
        <StylistSheet
          items={items}
          outfits={outfits}
          wears={wears}
          passes={passes}
          around={panel.around}
          opening={panel.wish}
          onClose={close}
          onSaved={(o) => {
            change.outfit(o)
            say(`${o.name} saved`)
          }}
          onPassed={change.pass}
          onChange={(pieces, name) => setMaking({ idea: { items: pieces, name } })}
        />
      )}
      {making && (
        <MakerSheet
          items={items}
          wears={wears}
          {...making}
          knownOccasions={known.occasions.length ? known.occasions : OCCASIONS}
          onClose={() => setMaking(null)}
          onWorn={calendar.onWorn}
          onSaved={(o) => {
            change.outfit(o)
            say(`${o.name} saved`)
          }}
          onDone={() => {
            setMaking(null)
            close()
            go('outfits')
          }}
        />
      )}
    </>
  )
}
