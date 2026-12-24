import { useMemo, useState } from 'react'
import { useAttempt } from '../hooks/useAttempt'
import { dayOf, readDay, today } from '../lib/outfit'
import type { Item, Outfit, Wear } from '../types'
import { Back, Bin, Next } from './Icons'
import { OutfitPicture } from './OutfitPicture'
import { useStore } from './Pic'
import { Sheet } from './Sheet'

function DaySheet({
  day,
  wears,
  outfits,
  items,
  onWorn,
  onUnworn,
  onClose,
}: {
  day: string
  wears: Wear[]
  outfits: Outfit[]
  items: Map<string, Item>
  onWorn: (w: Wear) => void
  onUnworn: (id: string) => void
  onClose: () => void
}) {
  const store = useStore()
  const { busy, error, attempt } = useAttempt()
  const left = outfits.filter((o) => !wears.some((w) => w.outfit_id === o.id))
  return (
    <Sheet title={readDay(day)} onClose={onClose}>
      {wears.map((w) => (
        <div key={w.id} className="worn">
          <span className="tile">
            <OutfitPicture pieces={w.pieces} items={items} />
          </span>
          <p>{w.name}</p>
          <button
            type="button"
            className="icon"
            disabled={busy}
            aria-label={`Remove ${w.name}`}
            onClick={() =>
              attempt(async () => {
                await store.removeWear(w.id)
                onUnworn(w.id)
              })
            }
          >
            <Bin />
          </button>
        </div>
      ))}
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
      <h3>{day > today() ? 'Plan an outfit' : wears.length ? 'Add another outfit' : 'What did you wear?'}</h3>
      {left.length ? (
        <div className="scroller day-looks">
          {left.map((o) => (
            <button
              key={o.id}
              type="button"
              className="piece"
              disabled={busy}
              onClick={() =>
                attempt(async () =>
                  onWorn(await store.addWear({ day, outfit_id: o.id, name: o.name, pieces: o.pieces })),
                )
              }
            >
              <span className="tile">
                <OutfitPicture pieces={o.pieces} items={items} />
              </span>
              <span className="caption">{o.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="hint">
          {outfits.length
            ? 'All your outfits are already on this day.'
            : 'Save an outfit first, then you can add it here.'}
        </p>
      )}
    </Sheet>
  )
}

export function CalendarView({
  wears,
  outfits,
  items,
  open,
  onOpen,
  onWorn,
  onUnworn,
}: {
  wears: Wear[]
  outfits: Outfit[]
  items: Map<string, Item>
  /** The day being looked at, or empty. */
  open: string
  onOpen: (day: string) => void
  onWorn: (w: Wear) => void
  onUnworn: (id: string) => void
}) {
  const now = new Date()
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const byDay = useMemo(() => {
    const m = new Map<string, Wear[]>()
    for (const w of wears) m.set(w.day, [...(m.get(w.day) ?? []), w])
    return m
  }, [wears])
  const turn = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1))
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const days = Array.from({ length }, (_, i) => dayOf(new Date(month.getFullYear(), month.getMonth(), i + 1)))
  const week = Array.from({ length: 7 }, (_, i) =>
    new Date(2026, 1, 1 + i).toLocaleDateString(undefined, { weekday: 'short' }),
  )
  const count = days.filter((d) => byDay.has(d) && d <= today()).length

  return (
    <section className="calendar">
      <div className="month">
        <button type="button" className="icon" aria-label="Previous month" onClick={() => turn(-1)}>
          <Back />
        </button>
        <div className="month-title">
          <h2 aria-live="polite">
            {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </h2>
          <p className="hint">
            {count
              ? `${count} ${count === 1 ? 'day' : 'days'} logged this month.`
              : 'Tap a day to log what you wore, or to plan ahead.'}
          </p>
        </div>
        <button type="button" className="icon" aria-label="Next month" onClick={() => turn(1)}>
          <Next />
        </button>
      </div>
      <div className="days">
        {week.map((w) => (
          <span key={w} className="weekday">
            {w}
          </span>
        ))}
        {days.map((d, i) => {
          const worn = byDay.get(d)
          return (
            <button
              key={d}
              type="button"
              className="day"
              data-today={d === today()}
              data-ahead={d > today()}
              style={i === 0 ? { gridColumnStart: month.getDay() + 1 } : undefined}
              aria-label={`${readDay(d)}${worn ? `, ${worn.map((w) => w.name).join(' and ')}` : ''}`}
              onClick={() => onOpen(d)}
            >
              <span className="date">{i + 1}</span>
              {worn && <OutfitPicture pieces={worn[0].pieces} items={items} />}
              {worn && worn.length > 1 && <span className="more-worn">+{worn.length - 1}</span>}
            </button>
          )
        })}
      </div>
      {open && (
        <DaySheet
          key={open}
          day={open}
          wears={byDay.get(open) ?? []}
          outfits={outfits}
          items={items}
          onWorn={onWorn}
          onUnworn={onUnworn}
          onClose={() => onOpen('')}
        />
      )}
    </section>
  )
}
