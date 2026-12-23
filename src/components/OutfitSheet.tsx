import { useEffect, useRef, useState } from 'react'
import { IS_PREVIEW } from '../config'
import { AI_ON, dress } from '../lib/ai'
import { today, readDay, wornLine } from '../lib/outfit'
import { keyOf } from '../lib/stylist'
import type { Item, Outfit, Wear } from '../types'
import { Mannequin } from './Icons'
import { OutfitPicture, drawOutfit } from './OutfitPicture'
import { Pic, useBlobUrl, useStore } from './Pic'
import { Sheet } from './Sheet'

export function OutfitSheet({
  outfit,
  items,
  wears,
  onEdit,
  onPiece,
  onWorn,
  onUnworn,
  onPicture,
  onRemoved,
  onClose,
}: {
  outfit: Outfit
  items: Map<string, Item>
  wears: Wear[]
  onEdit: () => void
  onPiece: (i: Item) => void
  onWorn: (w: Wear) => void
  onUnworn: (id: string) => void
  onPicture: (o: Outfit) => void
  onRemoved: () => void
  onClose: () => void
}) {
  const store = useStore()
  const [day, setDay] = useState(today())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const [file, setFile] = useState<File>()
  const mine = wears.filter((w) => w.outfit_id === outfit.id)
  const onDay = mine.find((w) => w.day === day)
  const here = outfit.pieces.flatMap((s) => items.get(s.item_id) ?? [])
  const dirty = here.filter((i) => i.in_laundry)
  const ahead = mine
    .map((w) => w.day)
    .filter((d) => d > today())
    .sort()

  const [view, setView] = useState<'flat' | 'model'>('flat')
  const [dressing, setDressing] = useState(false)
  const [trouble, setTrouble] = useState('')
  /** A picture that was made but could not be saved, so it isn't lost right away. */
  const [unsaved, setUnsaved] = useState<Blob>()
  const [saved, setSaved] = useState<string>()
  const unsavedUrl = useBlobUrl(unsaved)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  useEffect(() => {
    let on = true
    setSaved(undefined)
    if (outfit.model_path)
      store.url(outfit.model_path).then(
        (u) => on && setSaved(u),
        () => on && setTrouble('The mannequin picture did not load.'),
      )
    return () => {
      on = false
    }
  }, [store, outfit.model_path])
  const modelUrl = unsavedUrl ?? saved
  const key = keyOf(here)
  const old = !unsaved && !!outfit.model_path && outfit.model_key !== key
  const makeModel = async () => {
    setDressing(true)
    setTrouble('')
    setFile(undefined)
    try {
      const picture = await dress(here, store)
      if (live.current) setUnsaved(picture)
      const next = await store.setModel(outfit, picture, key)
      onPicture(next)
      if (live.current) setUnsaved(undefined)
    } catch (e) {
      if (live.current) setTrouble(e instanceof Error ? e.message : 'The mannequin did not work. Try again.')
    } finally {
      if (live.current) setDressing(false)
    }
  }
  const show = (to: 'flat' | 'model') => {
    setView(to)
    setFile(undefined)
  }

  const attempt = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(`That didn't work. ${e instanceof Error ? e.message : ''}`)
    } finally {
      setBusy(false)
    }
  }
  const log = () =>
    attempt(async () => {
      if (onDay) {
        await store.removeWear(onDay.id)
        onUnworn(onDay.id)
      } else
        onWorn(await store.addWear({ day, outfit_id: outfit.id, name: outfit.name, pieces: outfit.pieces }))
    })
  const send = (f: File) => {
    if (navigator.canShare?.({ files: [f] })) {
      // iPhones only allow sharing right after a tap, so a slow picture needs a second one.
      navigator.share({ files: [f] }).catch((e: Error) => {
        if (e.name !== 'AbortError') setFile(f)
      })
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f)
    a.download = f.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  const share = () => {
    if (file) {
      send(file)
      return
    }
    void attempt(async () => {
      const safe = outfit.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'outfit'
      const model =
        view === 'model'
          ? (unsaved ?? (outfit.model_path ? await store.blob(outfit.model_path) : undefined))
          : undefined
      send(
        model
          ? new File([model], `${safe} on mannequin.jpg`, { type: 'image/jpeg' })
          : new File([await drawOutfit(outfit.pieces, items, store)], `${safe}.png`, { type: 'image/png' }),
      )
    })
  }
  const when = day === today() ? 'today' : `on ${readDay(day, { month: 'short', day: 'numeric' })}`

  return (
    <Sheet title={outfit.name} wide onClose={onClose}>
      {asking && (
        <div className="ask" role="alert">
          <p>
            Delete this outfit? The clothes stay in your closet, and days you wore it stay on the calendar.
          </p>
          <button
            type="button"
            className="button dark"
            disabled={busy}
            onClick={() =>
              attempt(async () => {
                await store.removeOutfit(outfit)
                onRemoved()
                onClose()
              })
            }
          >
            Delete
          </button>
          <button type="button" className="button light" onClick={() => setAsking(false)}>
            Keep it
          </button>
        </div>
      )}
      <div className="columns">
        <div className="views">
          <div className="stage outfit-stage" data-busy={dressing}>
            {view === 'flat' ? (
              <OutfitPicture pieces={outfit.pieces} items={items} label={outfit.name} />
            ) : (
              <div className="flat on-model">
                {modelUrl ? (
                  <img src={modelUrl} alt={`${outfit.name} on a mannequin`} />
                ) : (
                  !dressing &&
                  (!outfit.model_path || trouble) && (
                    <div className="model-empty">
                      <Mannequin />
                      {AI_ON ? (
                        <button
                          type="button"
                          className="button hot"
                          disabled={!here.length}
                          onClick={() => void makeModel()}
                        >
                          Dress the mannequin
                        </button>
                      ) : (
                        <p className="hint">
                          {IS_PREVIEW
                            ? 'The mannequin works in your real app, not in this preview.'
                            : 'The mannequin starts working once the app is connected.'}
                        </p>
                      )}
                    </div>
                  )
                )}
                {dressing && !modelUrl && (
                  <div className="model-empty">
                    <Mannequin />
                  </div>
                )}
                {dressing && (
                  <p className="stage-status" role="status">
                    Dressing the mannequin…
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="segments two" role="group" aria-label="View">
            <button type="button" aria-pressed={view === 'flat'} onClick={() => show('flat')}>
              Laid out
            </button>
            <button type="button" aria-pressed={view === 'model'} onClick={() => show('model')}>
              On a mannequin
            </button>
          </div>
          {view === 'model' && (
            <>
              {trouble && (
                <p className="warn" role="alert">
                  {trouble}
                </p>
              )}
              {modelUrl && !dressing && (
                <p className="hint">
                  {old
                    ? 'You changed this outfit after this picture was made.'
                    : 'AI drew this, so the fit and small details may differ from the real thing.'}
                </p>
              )}
              {modelUrl && AI_ON && (
                <button
                  type="button"
                  className="quiet"
                  disabled={dressing || !here.length}
                  onClick={() => void makeModel()}
                >
                  {old ? 'Update the picture' : 'Try again'}
                </button>
              )}
            </>
          )}
        </div>
        <div className="facts">
          <p>
            <strong>{wornLine(mine.map((w) => w.day))}.</strong>
            {ahead[0] && ` Planned for ${readDay(ahead[0])}.`}
          </p>
          {outfit.occasions.length > 0 && <p>For {outfit.occasions.join(', ')}</p>}
          {dirty.length > 0 && <p className="warn">In the laundry: {dirty.map((i) => i.name).join(', ')}</p>}
          <div className="wear-on">
            <label htmlFor="wear-day">Day</label>
            <input
              id="wear-day"
              type="date"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
            />
            <button
              type="button"
              className={onDay ? 'button light' : 'button hot'}
              disabled={busy}
              onClick={log}
            >
              {onDay
                ? `Undo wearing it ${when}`
                : day > today()
                  ? `Plan it ${when}`
                  : `${day === today() ? 'Wear it' : 'I wore it'} ${when}`}
            </button>
          </div>
          <ul className="piece-list">
            {here.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onPiece(i)}>
                  <span className="mini">
                    <Pic item={i} />
                  </span>
                  {i.name}
                </button>
              </li>
            ))}
          </ul>
          {!IS_PREVIEW && (
            <button
              type="button"
              className="quiet"
              disabled={busy || (view === 'model' && !modelUrl)}
              onClick={share}
            >
              {file ? 'Picture ready, tap to share' : 'Share as a picture'}
            </button>
          )}
        </div>
      </div>
      <footer className="actions">
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="button dark" disabled={!here.length} onClick={onEdit}>
          Change outfit
        </button>
        <button type="button" className="button light" onClick={() => setAsking(true)}>
          Delete
        </button>
      </footer>
    </Sheet>
  )
}
