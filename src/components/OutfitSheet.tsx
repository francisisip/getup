import { useState } from 'react'
import { IS_PREVIEW } from '../config'
import { useAttempt } from '../hooks/useAttempt'
import { useMannequin } from '../hooks/useMannequin'
import { AI_ON } from '../lib/ai'
import { readDay, today, wornLine } from '../lib/outfit'
import { sharePicture } from '../lib/share'
import type { Item, Outfit, Wear } from '../types'
import { Ask, Segments } from './Controls'
import { Mannequin } from './Icons'
import { OutfitPicture, drawOutfit } from './OutfitPicture'
import { Pic, useStore } from './Pic'
import { Sheet } from './Sheet'

type View = 'flat' | 'model'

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
  const { busy, error, attempt } = useAttempt()
  const [day, setDay] = useState(today())
  const [asking, setAsking] = useState(false)
  const [view, setView] = useState<View>('flat')
  /** A finished picture that needs one more tap before the phone allows sharing it. */
  const [file, setFile] = useState<File>()

  const pieces = outfit.pieces.flatMap((s) => items.get(s.item_id) ?? [])
  const mannequin = useMannequin(outfit, pieces, onPicture)
  const mine = wears.filter((w) => w.outfit_id === outfit.id)
  const onDay = mine.find((w) => w.day === day)
  const dirty = pieces.filter((i) => i.in_laundry)
  const planned = mine
    .map((w) => w.day)
    .filter((d) => d > today())
    .sort()[0]

  const log = () =>
    attempt(async () => {
      if (onDay) {
        await store.removeWear(onDay.id)
        onUnworn(onDay.id)
      } else {
        onWorn(await store.addWear({ day, outfit_id: outfit.id, name: outfit.name, pieces: outfit.pieces }))
      }
    })
  const dress = () => {
    setFile(undefined)
    void mannequin.make()
  }
  const makeFile = async () => {
    const safe = outfit.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'outfit'
    const model = view === 'model' ? await mannequin.picture() : undefined
    return model
      ? new File([model], `${safe} on mannequin.jpg`, { type: 'image/jpeg' })
      : new File([await drawOutfit(outfit.pieces, items, store)], `${safe}.png`, { type: 'image/png' })
  }
  const share = () =>
    attempt(async () => {
      const ready = file ?? (await makeFile())
      setFile((await sharePicture(ready)) ? undefined : ready)
    })

  const when = day === today() ? 'today' : `on ${readDay(day, { month: 'short', day: 'numeric' })}`
  const logLabel = onDay
    ? `Undo wearing it ${when}`
    : day > today()
      ? `Plan it ${when}`
      : day === today()
        ? 'Wear it today'
        : `I wore it ${when}`

  return (
    <Sheet title={outfit.name} size="wide" onClose={onClose}>
      {asking && (
        <Ask
          question="Delete this outfit? The clothes stay in your closet, and days you wore it stay on the calendar."
          yes="Delete"
          no="Keep it"
          busy={busy}
          onYes={() =>
            attempt(async () => {
              await store.removeOutfit(outfit)
              onRemoved()
              onClose()
            })
          }
          onNo={() => setAsking(false)}
        />
      )}
      <div className="columns">
        <div className="picture">
          <div className="stage outfit-stage" data-busy={mannequin.busy}>
            {view === 'flat' ? (
              <OutfitPicture pieces={outfit.pieces} items={items} label={outfit.name} />
            ) : (
              <div className="flat on-model">
                {mannequin.url ? (
                  <img src={mannequin.url} alt={`${outfit.name} on a mannequin`} />
                ) : (
                  <div className="model-empty">
                    <Mannequin />
                    {!mannequin.busy &&
                      (!outfit.model_path || mannequin.trouble) &&
                      (AI_ON ? (
                        <button type="button" className="button" disabled={!pieces.length} onClick={dress}>
                          Dress the mannequin
                        </button>
                      ) : (
                        <p className="hint">
                          {IS_PREVIEW
                            ? 'The mannequin works in your real app, not in this preview.'
                            : 'The mannequin starts working once the app is connected.'}
                        </p>
                      ))}
                  </div>
                )}
                {mannequin.busy && (
                  <p className="stage-status" role="status">
                    Dressing the mannequin…
                  </p>
                )}
              </div>
            )}
          </div>
          <Segments
            label="View"
            value={view}
            options={[
              { id: 'flat', label: 'Laid out' },
              { id: 'model', label: 'On a mannequin' },
            ]}
            onChange={(v: View) => {
              setView(v)
              setFile(undefined)
            }}
          />
          {view === 'model' && mannequin.trouble && (
            <p className="warn" role="alert">
              {mannequin.trouble}
            </p>
          )}
          {view === 'model' && mannequin.url && !mannequin.busy && (
            <p className="hint">
              {mannequin.old
                ? 'You changed this outfit after this picture was made.'
                : 'AI drew this, so the fit and small details may differ from the real thing.'}
            </p>
          )}
          {view === 'model' && mannequin.url && AI_ON && (
            <button
              type="button"
              className="link"
              disabled={mannequin.busy || !pieces.length}
              onClick={dress}
            >
              {mannequin.old ? 'Update the picture' : 'Try again'}
            </button>
          )}
        </div>
        <div className="stack">
          <div>
            <p>
              {wornLine(mine.map((w) => w.day))}.{planned && ` Planned for ${readDay(planned)}.`}
            </p>
            {outfit.occasions.length > 0 && <p className="hint">For {outfit.occasions.join(', ')}</p>}
            {dirty.length > 0 && (
              <p className="warn">In the laundry: {dirty.map((i) => i.name).join(', ')}</p>
            )}
          </div>
          <div className="wear-on">
            <input
              type="date"
              aria-label="Day"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
            />
            <button type="button" className={onDay ? 'button plain' : 'button'} disabled={busy} onClick={log}>
              {logLabel}
            </button>
          </div>
          <ul className="piece-list">
            {pieces.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onPiece(i)}>
                  <span className="mini">
                    <Pic item={i} />
                  </span>
                  <span>
                    {i.name}
                    {i.brand && <small>{i.brand}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <footer className="actions">
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="button plain" disabled={!pieces.length} onClick={onEdit}>
          Change
        </button>
        {!IS_PREVIEW && (
          <button
            type="button"
            className="button plain"
            disabled={busy || (view === 'model' && !mannequin.url)}
            onClick={share}
          >
            {file ? 'Ready, tap to share' : 'Share'}
          </button>
        )}
        <button type="button" className="link" onClick={() => setAsking(true)}>
          Delete
        </button>
      </footer>
    </Sheet>
  )
}
