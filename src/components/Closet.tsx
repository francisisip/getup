import { useMemo, useState } from 'react'
import { APP_NAME, CATEGORIES, IS_PREVIEW, type CategoryId } from '../config'
import type { Item } from '../types'
import { AccountSheet } from './AccountSheet'
import { AddSheet } from './AddSheet'
import { Hook, Person, Plus, Search } from './Icons'
import { ItemSheet } from './ItemSheet'
import { Pic } from './Pic'

const words = (i: Item) =>
  [i.name, i.brand, i.pattern, i.material, i.notes, i.category, ...i.colors, ...i.tags, ...i.occasions].join(' ').toLowerCase()

/** Most used first. */
const ranked = (all: string[]) => {
  const n = new Map<string, number>()
  all.filter(Boolean).forEach((x) => n.set(x, (n.get(x) ?? 0) + 1))
  return [...n].sort((a, b) => b[1] - a[1]).map(([x]) => x)
}

function Piece({ item, hung, onOpen }: { item: Item; hung: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="piece" data-cat={item.category} data-away={item.in_laundry} onClick={onOpen}>
      {hung && <Hook />}
      <span className="pic"><Pic item={item} /></span>
      <span className="piece-name">{item.name}</span>
      {item.in_laundry && <span className="away">In the laundry</span>}
    </button>
  )
}

export function Closet({ items, setItems, email }: { items: Item[]; setItems: (fn: (all: Item[]) => Item[]) => void; email?: string }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<CategoryId | ''>('')
  const [occasion, setOccasion] = useState('')
  const [sheet, setSheet] = useState<'' | 'add' | 'account'>('')
  const [openId, setOpenId] = useState('')
  const [said, setSaid] = useState('')

  const known = useMemo(() => ({
    occasions: ranked(items.flatMap((i) => i.occasions)),
    tags: ranked(items.flatMap((i) => i.tags)),
    brands: ranked(items.map((i) => i.brand)),
  }), [items])
  const found = useMemo(() => {
    const q = query.toLowerCase().split(/\s+/).filter(Boolean)
    return items.filter((i) => {
      if (type && i.category !== type) return false
      if (occasion && !i.occasions.includes(occasion)) return false
      const w = words(i)
      return q.every((x) => w.includes(x))
    })
  }, [items, query, type, occasion])
  const open = items.find((i) => i.id === openId)
  const used = CATEGORIES.filter((c) => items.some((i) => i.category === c.id))
  const narrowed = !!(query.trim() || type)

  return (
    <>
      <header className="top">
        <div className="top-row">
          <h1>{APP_NAME}</h1>
          <button type="button" className="round" aria-label="Account" onClick={() => setSheet('account')}><Person /></button>
        </div>
        {items.length > 0 && (
          <label className="search"><Search /><input type="search" value={query} placeholder="Search color, brand, tag…" aria-label="Search your closet" onChange={(e) => setQuery(e.target.value)} /></label>
        )}
      </header>
      {items.length > 0 && (
        <nav className="filters" aria-label="Filter">
          <div className="scroller">
            <button type="button" className="tab" aria-pressed={!type} onClick={() => setType('')}>All</button>
            {used.map((c) => <button key={c.id} type="button" className="tab" aria-pressed={type === c.id} onClick={() => setType(type === c.id ? '' : c.id)}>{c.label}</button>)}
          </div>
          {known.occasions.length > 0 && (
            <div className="scroller small">
              {known.occasions.map((o) => <button key={o} type="button" className="chip" aria-pressed={occasion === o} onClick={() => setOccasion(occasion === o ? '' : o)}>{o}</button>)}
            </div>
          )}
        </nav>
      )}
      <main className="wardrobe">
        {IS_PREVIEW && <p className="hint preview">Preview with drawn sample clothes. Try adding a photo of your own.</p>}
        {items.length === 0 && (
          <section className="empty">
            <div className="empty-rail"><Hook /><Hook /><Hook /></div>
            <h2>Your closet is empty</h2>
            <p>Start with the five things you wear most.</p>
          </section>
        )}
        {items.length > 0 && found.length === 0 && (
          <section className="empty">
            <h2>Nothing matches</h2>
            <button type="button" className="button light" onClick={() => { setQuery(''); setType(''); setOccasion('') }}>Show everything</button>
          </section>
        )}
        {narrowed
          ? found.length > 0 && <div className="grid">{found.map((i) => <Piece key={i.id} item={i} hung={false} onOpen={() => setOpenId(i.id)} />)}</div>
          : CATEGORIES.map((c) => {
              const here = found.filter((i) => i.category === c.id)
              return here.length > 0 && (
                <section key={c.id} className={c.on}>
                  <h2>{c.label} <span>{here.length}</span></h2>
                  <div className="scroller row">
                    {here.map((i) => <Piece key={i.id} item={i} hung={c.on === 'rail'} onOpen={() => setOpenId(i.id)} />)}
                  </div>
                </section>
              )
            })}
      </main>
      <button type="button" className="fab" onClick={() => setSheet('add')}><Plus />Add clothes</button>
      <p className="toast" role="status" key={said}>{said && <span>{said.split('|')[0]}</span>}</p>
      {sheet === 'add' && (
        <AddSheet known={known} onClose={() => setSheet('')}
          onSaved={(i) => { setItems((all) => [i, ...all]); setSaid(`${i.name} saved|${i.id}`) }} />
      )}
      {sheet === 'account' && <AccountSheet email={email} count={items.length} onClose={() => setSheet('')} />}
      {open && (
        <ItemSheet key={open.id} item={open} known={known} onClose={() => setOpenId('')}
          onChanged={(i) => setItems((all) => all.map((x) => (x.id === i.id ? i : x)))}
          onRemoved={(i) => { setItems((all) => all.filter((x) => x.id !== i.id)); setSaid(`${i.name} deleted|${i.id}x`) }} />
      )}
    </>
  )
}
