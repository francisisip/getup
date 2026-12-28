import { useMemo, useState } from 'react'
import { CATEGORIES } from '../config'
import { NO_FILTER, SORTS, browse, type Filter, type Sort } from '../lib/closet'
import { ranked } from '../lib/ranked'
import { MISSING, TRAITS, choices, type Trait } from '../lib/traits'
import type { Item } from '../types'
import { Switch } from './Controls'
import { Search } from './Icons'
import { Pic } from './Pic'

const count = (n: number) =>
  n ? `Worn ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}` : 'Not worn yet'

const LABELS: Record<Trait, string> = { color: 'Color', design: 'Design', fabric: 'Fabric' }

function TraitPick({
  trait,
  items,
  value,
  onChange,
}: {
  trait: Trait
  items: Item[]
  value: string
  onChange: (value: string) => void
}) {
  const { values, tags, missing } = useMemo(() => choices(items, trait), [items, trait])
  // A choice stays listed after switching to a type that has none, so it can be seen and undone.
  const gone = value && value !== MISSING && !values.includes(value) && !tags.includes(value)
  if (!values.length && !tags.length && !value) return null
  return (
    <label className="pick">
      <span>{LABELS[trait]}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Any</option>
        {gone && <option>{value}</option>}
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
        {tags.length > 0 && (
          <optgroup label="Other tags">
            {tags.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </optgroup>
        )}
        {(missing || value === MISSING) && <option value={MISSING}>Not filled in</option>}
      </select>
    </label>
  )
}

function Piece({ item, note, onOpen }: { item: Item; note: string; onOpen: () => void }) {
  return (
    <button type="button" className="piece" data-away={item.in_laundry} onClick={onOpen}>
      <span className="tile" data-cat={item.category}>
        <Pic item={item} />
        {item.in_laundry && <span className="flag">In the laundry</span>}
      </span>
      <span className="caption">{item.name}</span>
      {note && <span className="caption soft">{note}</span>}
    </button>
  )
}

export function ClosetView({
  items,
  worn,
  onOpen,
}: {
  items: Item[]
  worn: Map<string, number>
  onOpen: (id: string) => void
}) {
  const [filter, setFilter] = useState(NO_FILTER)
  const [more, setMore] = useState(false)
  const set = (patch: Partial<Filter>) => setFilter((f) => ({ ...f, ...patch }))
  const occasions = useMemo(() => ranked(items.flatMap((i) => i.occasions)), [items])
  const found = useMemo(() => browse(items, filter, worn), [items, filter, worn])
  const ofType = useMemo(
    () => (filter.type ? items.filter((i) => i.category === filter.type) : items),
    [items, filter.type],
  )
  const used = CATEGORIES.map((c) => ({ ...c, n: items.filter((i) => i.category === c.id).length })).filter(
    (c) => c.n > 0,
  )
  const extra =
    [filter.occasion, filter.clean, ...TRAITS.map((t) => filter[t])].filter(Boolean).length +
    Number(filter.sort !== NO_FILTER.sort)

  if (!items.length) {
    return (
      <section className="blank">
        <h2>Your closet is empty</h2>
        <p>Start with the five things you wear most. Lay each one flat near a window and take a photo.</p>
      </section>
    )
  }
  return (
    <div className="browse">
      <aside className="filters" aria-label="Filter">
        <label className="search">
          <Search />
          <input
            type="search"
            value={filter.query}
            placeholder="Search"
            aria-label="Search your closet"
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
        <button
          type="button"
          className="link more-toggle"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          {extra ? `Filter (${extra})` : 'Filter'}
        </button>
        <div className="types scroller">
          <button type="button" className="tab" aria-pressed={!filter.type} onClick={() => set({ type: '' })}>
            All<small>{items.length}</small>
          </button>
          {used.map((c) => (
            <button
              key={c.id}
              type="button"
              className="tab"
              aria-pressed={filter.type === c.id}
              onClick={() => set({ type: filter.type === c.id ? '' : c.id })}
            >
              {c.label}
              <small>{c.n}</small>
            </button>
          ))}
        </div>
        <div className="more" data-open={more}>
          {TRAITS.map((t) => (
            <TraitPick
              key={t}
              trait={t}
              items={ofType}
              value={filter[t]}
              onChange={(value) => set({ [t]: value })}
            />
          ))}
          {occasions.length > 0 && (
            <label className="pick">
              <span>Wear it for</span>
              <select value={filter.occasion} onChange={(e) => set({ occasion: e.target.value })}>
                <option value="">Anything</option>
                {occasions.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          )}
          <label className="pick">
            <span>Sort</span>
            <select value={filter.sort} onChange={(e) => set({ sort: e.target.value as Sort })}>
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <Switch checked={filter.clean} onChange={(clean) => set({ clean })}>
            Hide laundry
          </Switch>
          {extra > 0 && (
            <button
              type="button"
              className="link"
              onClick={() => setFilter({ ...NO_FILTER, query: filter.query, type: filter.type })}
            >
              Clear filters
            </button>
          )}
        </div>
      </aside>
      {found.length ? (
        <div className="grid">
          {found.map((i) => (
            <Piece
              key={i.id}
              item={i}
              note={filter.sort === 'most' || filter.sort === 'least' ? count(worn.get(i.id) ?? 0) : i.brand}
              onOpen={() => onOpen(i.id)}
            />
          ))}
        </div>
      ) : (
        <section className="blank">
          <h2>Nothing matches</h2>
          <button type="button" className="button plain" onClick={() => setFilter(NO_FILTER)}>
            Show everything
          </button>
        </section>
      )}
    </div>
  )
}
