import { useState } from 'react'
import { imagesOf, useDrafts } from '../lib/drafts'
import { compact } from '../lib/image'
import type { Details, Item } from '../types'
import type { Known } from './AddSheet'
import { DetailsForm } from './DetailsForm'
import { Pic, useStore } from './Pic'
import { PicturePicker } from './PicturePicker'
import { Sheet } from './Sheet'

const detailsOf = ({
  name,
  category,
  brand,
  colors,
  pattern,
  material,
  tags,
  occasions,
  notes,
}: Item): Details => ({ name, category, brand, colors, pattern, material, tags, occasions, notes })

export function ItemSheet({
  item,
  known,
  worn,
  inOutfits,
  onMix,
  onStyle,
  onChanged,
  onRemoved,
  onClose,
}: {
  item: Item
  known: Known
  /** For example "Worn twice, last on Monday". */
  worn: string
  inOutfits: number
  onMix?: () => void
  onStyle?: () => void
  onChanged: (i: Item) => void
  onRemoved: (i: Item) => void
  onClose: () => void
}) {
  const store = useStore()
  const { drafts, start, drop, choose, ironAgain } = useDrafts()
  const [form, setForm] = useState(() => detailsOf(item))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState<'' | 'delete' | 'leave'>('')
  const draft = drafts[0]
  const changed = !!draft || JSON.stringify(form) !== JSON.stringify(detailsOf(item))

  const attempt = async (fn: () => Promise<void>) => {
    setSaving(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(`That didn't work. ${e instanceof Error ? e.message : ''}`)
    } finally {
      setSaving(false)
    }
  }
  const save = () =>
    attempt(async () => {
      if (!form.name.trim()) {
        setError('Give it a name first.')
        return
      }
      let next = await store.update(item.id, { ...form, name: form.name.trim() })
      if (draft?.original) {
        const { picture, shown } = imagesOf(draft)
        next = await store.setPicture(next, picture, shown && (await compact(shown)))
      }
      onChanged(next)
      onClose()
    })

  return (
    <Sheet title={item.name} wide onClose={() => (changed ? setAsking('leave') : onClose())}>
      {asking && (
        <div className="ask" role="alert">
          <p>
            {asking === 'delete'
              ? `Delete this piece and its pictures for good?${inOutfits ? ` It will also disappear from ${inOutfits === 1 ? 'an outfit' : `${inOutfits} outfits`}.` : ''}`
              : 'Leave without saving your changes?'}
          </p>
          <button
            type="button"
            className="button dark"
            disabled={saving}
            onClick={() =>
              asking === 'leave'
                ? onClose()
                : attempt(async () => {
                    await store.remove(item)
                    onRemoved(item)
                    onClose()
                  })
            }
          >
            {asking === 'delete' ? 'Delete' : 'Leave'}
          </button>
          <button type="button" className="button light" onClick={() => setAsking('')}>
            Keep it
          </button>
        </div>
      )}
      <div className="columns">
        <div>
          {draft ? (
            <>
              <PicturePicker
                draft={draft}
                onChoose={(p) => choose(draft.id, p)}
                onIronAgain={() => ironAgain(draft.id)}
              />
              <button type="button" className="quiet" onClick={() => drop(draft.id)}>
                Keep the old picture
              </button>
            </>
          ) : (
            <>
              <div className="stage">
                <Pic item={item} alt={item.name} />
              </div>
              <button
                type="button"
                className="quiet"
                onClick={() => attempt(async () => start([await store.blob(item.original_path)], form))}
              >
                Change the picture
              </button>
            </>
          )}
          <label className="switch">
            <input
              type="checkbox"
              checked={item.in_laundry}
              onChange={(e) => {
                const on = e.target.checked
                void attempt(async () => onChanged(await store.update(item.id, { in_laundry: on })))
              }}
            />
            In the laundry
          </label>
          <p>{worn}.</p>
          {onMix && !changed && (
            <button type="button" className="button dark" onClick={onMix}>
              Make an outfit with this
            </button>
          )}
          {onStyle && !changed && (
            <button type="button" className="quiet" onClick={onStyle}>
              Ask the stylist about it
            </button>
          )}
        </div>
        <DetailsForm value={form} known={known} onChange={(c) => setForm((f) => ({ ...f, ...c }))} />
      </div>
      <footer className="actions">
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="button hot" disabled={saving || !changed} onClick={save}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" className="button light" disabled={saving} onClick={() => setAsking('delete')}>
          Delete
        </button>
      </footer>
    </Sheet>
  )
}
