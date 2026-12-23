import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, OCCASIONS, type CategoryId } from '../config'
import {
  arrange,
  neighbor,
  recentlyWorn,
  shuffle,
  suggestName,
  today,
  wear,
  type Placed,
} from '../lib/outfit'
import type { Item, Outfit, Spot, Wear } from '../types'
import { useAttempt } from '../hooks/useAttempt'
import { Ask, Switch } from './Controls'
import { Chips } from './DetailsForm'
import { Back, Bin, Front, Lock, Minus, Next, Plus, Unlock } from './Icons'
import { MakerStage, fit } from './MakerStage'
import { OutfitPicture, useRatios } from './OutfitPicture'
import { Pic, useStore } from './Pic'
import { Sheet } from './Sheet'

export function MakerSheet({
  items,
  wears,
  outfit,
  around,
  idea,
  knownOccasions,
  onSaved,
  onWorn,
  onDone,
  onClose,
}: {
  items: Item[]
  wears: Wear[]
  /** Set when changing a saved outfit. */
  outfit?: Outfit
  /** Set when building around one piece. */
  around?: Item
  /** Set when starting from the stylist's suggestion. */
  idea?: { items: Item[]; name: string }
  knownOccasions: string[]
  onSaved: (o: Outfit) => void
  onWorn: (w: Wear) => void
  /** Saved and finished, as opposed to closed without saving. */
  onDone: () => void
  onClose: () => void
}) {
  const store = useStore()
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items])
  const recent = useMemo(() => recentlyWorn(wears), [wears])
  const [placed, setPlaced] = useState<Placed[]>(() => {
    if (outfit)
      return outfit.pieces.flatMap(({ item_id, ...moved }) =>
        byId.has(item_id) ? [{ item: byId.get(item_id)!, moved }] : [],
      )
    if (idea) return idea.items.map((item) => ({ item }))
    return around ? [{ item: around, locked: true }] : []
  })
  const used = CATEGORIES.filter((c) => items.some((i) => i.category === c.id))
  const [type, setType] = useState<CategoryId>(() => {
    const first = around?.category === 'top' ? 'bottom' : 'top'
    return used.some((c) => c.id === first) ? first : (used[0]?.id ?? 'top')
  })
  const [selected, setSelected] = useState('')
  const [occasion, setOccasion] = useState('')
  const [note, setNote] = useState('')
  const [step, setStep] = useState<'make' | 'name'>('make')
  const [name, setName] = useState(outfit?.name ?? idea?.name ?? '')
  const [occasions, setOccasions] = useState(outfit?.occasions ?? [])
  const [wearing, setWearing] = useState(false)
  const [asking, setAsking] = useState(false)
  const [dirty, setDirty] = useState(false)
  const { busy: saving, error, setError, attempt } = useAttempt('Not saved.')
  /** Set once the outfit is saved, so trying again after a problem never saves it twice. */
  const savedId = useRef(outfit?.id)

  const ratio = useRatios(placed.map((p) => p.item))
  const spots = arrange(placed, ratio)
  const chosen = placed.find((p) => p.item.id === selected)
  const rail = useMemo(
    () =>
      items.filter((i) => i.category === type).sort((a, b) => Number(a.in_laundry) - Number(b.in_laundry)),
    [items, type],
  )
  const change = (fn: (all: Placed[]) => Placed[]) => {
    setPlaced(fn)
    setDirty(true)
    setNote('')
  }
  useEffect(() => {
    if (selected && !chosen) setSelected('')
  }, [selected, chosen])

  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    tabs.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [type, step])

  const moveTo = ({ item_id, ...moved }: Spot) =>
    change((all) => all.map((p) => (p.item.id === item_id ? { ...p, moved } : p)))
  const spotOf = (id: string) => spots.find((s) => s.item_id === id)!
  const resize = (by: number) => {
    const s = spotOf(selected)
    moveTo(fit({ ...s, w: s.w * by }))
  }
  const swap = (by: 1 | -1) => {
    const next = neighbor(placed, chosen!.item, items, by)
    if (!next) {
      setNote(
        `That's your only ${CATEGORIES.find((c) => c.id === chosen!.item.category)!.one.toLowerCase()} that isn't in the laundry.`,
      )
      return
    }
    change((all) => all.map((p) => (p === chosen ? { ...p, item: next } : p)))
    setSelected(next.id)
  }
  const mix = () => {
    const { next, missing } = shuffle(placed, items, occasion, recent)
    change(() => next)
    setSelected('')
    if (missing.length) {
      const names = missing.map((c) => CATEGORIES.find((x) => x.id === c)!.label.toLowerCase()).join(' or ')
      setNote(`No clean ${names}${occasion ? ` marked ${occasion}` : ''} to add.`)
    }
  }
  const tap = (item: Item) => {
    const on = placed.some((p) => p.item.id === item.id)
    change((all) => (on ? all.filter((p) => p.item.id !== item.id) : wear(all, item)))
    setSelected('')
  }
  const goName = () => {
    if (!name) setName(suggestName(placed.map((p) => p.item)))
    if (!outfit && !occasions.length && occasion) setOccasions([occasion])
    setSelected('')
    setStep('name')
  }
  const save = () => {
    if (!name.trim()) {
      setError('Give it a name first.')
      return
    }
    void attempt(async () => {
      const saved = await store.saveOutfit({ name: name.trim(), occasions, pieces: spots }, savedId.current)
      savedId.current = saved.id
      onSaved(saved)
      if (wearing) {
        onWorn(
          await store.addWear({ day: today(), outfit_id: saved.id, name: saved.name, pieces: saved.pieces }),
        )
      }
      onDone()
    })
  }

  const tidy = placed.some((p) => p.moved)
  return (
    <Sheet
      title={step === 'name' ? 'Save outfit' : outfit ? 'Change outfit' : 'New outfit'}
      size={step === 'make' ? 'full' : 'wide'}
      onClose={() => (dirty && placed.length ? setAsking(true) : onClose())}
    >
      {asking && (
        <Ask
          question="Leave without saving this outfit?"
          yes="Leave"
          no="Keep going"
          onYes={onClose}
          onNo={() => setAsking(false)}
        />
      )}
      {step === 'make' ? (
        <>
          <MakerStage
            spots={spots}
            items={byId}
            locked={new Set(placed.filter((p) => p.locked).map((p) => p.item.id))}
            selected={selected}
            onSelect={setSelected}
            onMove={moveTo}
          />
          <div className="maker-tools">
            {chosen && note && (
              <p className="hint" role="status">
                {note}
              </p>
            )}
            {chosen ? (
              <div className="tools" role="group" aria-label={chosen.item.name}>
                <button type="button" className="icon" aria-label="Previous one" onClick={() => swap(-1)}>
                  <Back />
                </button>
                <button type="button" className="icon" aria-label="Next one" onClick={() => swap(1)}>
                  <Next />
                </button>
                <button type="button" className="icon" aria-label="Smaller" onClick={() => resize(1 / 1.1)}>
                  <Minus />
                </button>
                <button type="button" className="icon" aria-label="Bigger" onClick={() => resize(1.1)}>
                  <Plus />
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label="Bring to front"
                  onClick={() => moveTo({ ...spotOf(selected), z: Math.max(...spots.map((s) => s.z)) + 1 })}
                >
                  <Front />
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-pressed={!!chosen.locked}
                  aria-label="Keep when shuffling"
                  onClick={() =>
                    change((all) => all.map((p) => (p === chosen ? { ...p, locked: !p.locked } : p)))
                  }
                >
                  {chosen.locked ? <Lock /> : <Unlock />}
                </button>
                <button type="button" className="icon" aria-label="Take off" onClick={() => tap(chosen.item)}>
                  <Bin />
                </button>
              </div>
            ) : (
              <p className="hint" role="status">
                {note ||
                  (placed.length
                    ? 'Tap a piece to swap, resize or lock it.'
                    : 'Choose a type, then tap a piece.')}
              </p>
            )}
            {!chosen && tidy && (
              <button
                type="button"
                className="link"
                onClick={() => change((all) => all.map(({ moved: _, ...p }) => p))}
              >
                Tidy up
              </button>
            )}
          </div>
          <div className="tray">
            <div className="scroller" ref={tabs}>
              {used.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="tab"
                  aria-pressed={type === c.id}
                  onClick={() => setType(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="scroller thumbs" key={type}>
              {rail.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className="thumb"
                  aria-pressed={placed.some((p) => p.item.id === i.id)}
                  data-away={i.in_laundry}
                  aria-label={i.in_laundry ? `${i.name}, in the laundry` : i.name}
                  onClick={() => tap(i)}
                >
                  <Pic item={i} />
                </button>
              ))}
            </div>
          </div>
          <footer className="actions maker-actions">
            <label className="for">
              <span className="unseen">Shuffle for</span>
              <select value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                <option value="">Anything</option>
                {knownOccasions.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <button type="button" className="button plain" onClick={mix}>
              Shuffle
            </button>
            <button type="button" className="button" disabled={!placed.length} onClick={goName}>
              {outfit ? 'Next' : 'Save'}
            </button>
          </footer>
        </>
      ) : (
        <>
          <div className="columns">
            <div className="picture">
              <div className="stage outfit-stage">
                <OutfitPicture pieces={spots} items={byId} label={name || 'Your outfit'} />
              </div>
            </div>
            <div className="form">
              <div className="field">
                <label htmlFor="outfit-name">Name</label>
                <input
                  id="outfit-name"
                  value={name}
                  maxLength={80}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <Chips
                label="Wear it for"
                value={occasions}
                suggest={[...OCCASIONS, ...knownOccasions]}
                placeholder="Add your own, like Church"
                onChange={setOccasions}
              />
              <Switch checked={wearing} onChange={setWearing}>
                I'm wearing it today
              </Switch>
            </div>
          </div>
          <footer className="actions">
            {error && (
              <p className="warn" role="alert">
                {error}
              </p>
            )}
            <button type="button" className="button" disabled={saving} onClick={save}>
              {saving ? 'Saving…' : 'Save outfit'}
            </button>
            <button type="button" className="button plain" disabled={saving} onClick={() => setStep('make')}>
              Back
            </button>
          </footer>
        </>
      )}
    </Sheet>
  )
}
