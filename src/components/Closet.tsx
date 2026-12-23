import { useMemo, useState } from 'react'
import { CATEGORIES, type CategoryId } from '../config'
import { ranked } from '../lib/ranked'
import type { Item } from '../types'
import { Hook } from './Icons'
import { Pic } from './Pic'

const words = (i: Item) =>
  [i.name, i.brand, i.pattern, i.material, i.notes, i.category, ...i.colors, ...i.tags, ...i.occasions]
    .join(' ')
    .toLowerCase()

function Piece({ item, hung, onOpen }: { item: Item; hung: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      className="piece"
      data-cat={item.category}
      data-away={item.in_laundry}
      onClick={onOpen}
    >
      {hung && <Hook />}
      <span className="pic">
        <Pic item={item} />
      </span>
      <span className="piece-name">{item.name}</span>
      {item.in_laundry && <span className="away">In the laundry</span>}
    </button>
  )
}

export function ClosetView({
  items,
  query,
  onClear,
  onOpen,
}: {
  items: Item[]
  query: string
  onClear: () => void
  onOpen: (id: string) => void
}) {
  const [type, setType] = useState<CategoryId | ''>('')
  const [occasion, setOccasion] = useState('')
  const occasions = useMemo(() => ranked(items.flatMap((i) => i.occasions)), [items])
  const found = useMemo(() => {
    const q = query.toLowerCase().split(/\s+/).filter(Boolean)
    return items.filter((i) => {
      if (type && i.category !== type) return false
      if (occasion && !i.occasions.includes(occasion)) return false
      const w = words(i)
      return q.every((x) => w.includes(x))
    })
  }, [items, query, type, occasion])
  const used = CATEGORIES.filter((c) => items.some((i) => i.category === c.id))

  if (!items.length)
    return (
      <section className="empty">
        <div className="empty-rail">
          <Hook />
          <Hook />
          <Hook />
        </div>
        <h2>Your closet is empty</h2>
        <p>Start with the five things you wear most.</p>
      </section>
    )
  return (
    <>
      <nav className="filters" aria-label="Filter">
        <div className="scroller">
          <button type="button" className="tab" aria-pressed={!type} onClick={() => setType('')}>
            All
          </button>
          {used.map((c) => (
            <button
              key={c.id}
              type="button"
              className="tab"
              aria-pressed={type === c.id}
              onClick={() => setType(type === c.id ? '' : c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        {occasions.length > 0 && (
          <div className="scroller small">
            {occasions.map((o) => (
              <button
                key={o}
                type="button"
                className="chip"
                aria-pressed={occasion === o}
                onClick={() => setOccasion(occasion === o ? '' : o)}
              >
                {o}
              </button>
            ))}
          </div>
        )}
      </nav>
      {found.length === 0 && (
        <section className="empty">
          <h2>Nothing matches</h2>
          <button
            type="button"
            className="button light"
            onClick={() => {
              onClear()
              setType('')
              setOccasion('')
            }}
          >
            Show everything
          </button>
        </section>
      )}
      {query.trim() || type
        ? found.length > 0 && (
            <div className="grid">
              {found.map((i) => (
                <Piece key={i.id} item={i} hung={false} onOpen={() => onOpen(i.id)} />
              ))}
            </div>
          )
        : CATEGORIES.map((c) => {
            const here = found.filter((i) => i.category === c.id)
            return (
              here.length > 0 && (
                <section key={c.id} className={c.on}>
                  <h2>
                    {c.label} <span>{here.length}</span>
                  </h2>
                  <div className="scroller row">
                    {here.map((i) => (
                      <Piece key={i.id} item={i} hung={c.on === 'rail'} onOpen={() => onOpen(i.id)} />
                    ))}
                  </div>
                </section>
              )
            )
          })}
    </>
  )
}
