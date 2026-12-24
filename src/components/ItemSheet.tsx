import { useState } from 'react'
import { CATEGORIES } from '../config'
import { useAttempt } from '../hooks/useAttempt'
import { imagesOf, useDrafts } from '../lib/drafts'
import { compact } from '../lib/image'
import type { Details, Item, Outfit } from '../types'
import type { Known } from './AddSheet'
import { Ask, Switch } from './Controls'
import { DetailsForm } from './DetailsForm'
import { OutfitPicture } from './OutfitPicture'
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
  outfits,
  items,
  onMix,
  onStyle,
  onOutfit,
  onChanged,
  onRemoved,
  onClose,
}: {
  item: Item
  known: Known
  /** For example "Worn twice, last on Monday". Empty until it is known. */
  worn: string
  /** The outfits it is part of. */
  outfits: Outfit[]
  items: Map<string, Item>
  onMix?: () => void
  onStyle?: () => void
  onOutfit: (o: Outfit) => void
  onChanged: (i: Item) => void
  onRemoved: (i: Item) => void
  onClose: () => void
}) {
  const store = useStore()
  const { drafts, start, drop, choose, ironAgain } = useDrafts()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(() => detailsOf(item))
  const { busy, error, setError, attempt } = useAttempt()
  const [asking, setAsking] = useState<'' | 'delete' | 'leave'>('')
  const draft = drafts[0]
  const changed = !!draft || JSON.stringify(form) !== JSON.stringify(detailsOf(item))

  const stopEditing = () => {
    if (draft) drop(draft.id)
    setForm(detailsOf(item))
    setError('')
    setAsking('')
    setEditing(false)
  }
  const save = () => {
    if (!form.name.trim()) {
      setError('Give it a name first.')
      return
    }
    void attempt(async () => {
      let next = await store.update(item.id, { ...form, name: form.name.trim() })
      if (draft?.original) {
        const { picture, shown } = imagesOf(draft)
        next = await store.setPicture(next, picture, shown && (await compact(shown)))
      }
      if (draft) drop(draft.id)
      setForm(detailsOf(next))
      onChanged(next)
      setEditing(false)
    })
  }

  const facts = [
    ['Type', CATEGORIES.find((c) => c.id === item.category)!.one],
    ['Brand', item.brand],
    [item.colors.length > 1 ? 'Colors' : 'Color', item.colors.join(', ')],
    ['Pattern', item.pattern],
    ['Material', item.material],
    ['Wear it for', item.occasions.join(', ')],
    ['Tags', item.tags.join(', ')],
    ['Notes', item.notes],
  ].filter(([, value]) => value)

  return (
    <Sheet
      title={editing ? 'Edit piece' : item.name}
      size="wide"
      onClose={() => {
        if (!editing) onClose()
        else if (changed) setAsking('leave')
        else stopEditing()
      }}
    >
      {asking === 'leave' && (
        <Ask
          question="Leave without saving your changes?"
          yes="Leave"
          no="Keep editing"
          onYes={stopEditing}
          onNo={() => setAsking('')}
        />
      )}
      {asking === 'delete' && (
        <Ask
          question={`Delete this piece and its pictures for good?${
            outfits.length
              ? ` It will also disappear from ${outfits.length === 1 ? 'an outfit' : `${outfits.length} outfits`}.`
              : ''
          }`}
          yes="Delete"
          no="Keep it"
          busy={busy}
          onYes={() =>
            attempt(async () => {
              await store.remove(item)
              onRemoved(item)
              onClose()
            })
          }
          onNo={() => setAsking('')}
        />
      )}
      <div className="columns">
        <div className="picture">
          {draft ? (
            <>
              <PicturePicker
                draft={draft}
                onChoose={(p) => choose(draft.id, p)}
                onIronAgain={() => ironAgain(draft.id)}
              />
              <button type="button" className="link" onClick={() => drop(draft.id)}>
                Keep the old picture
              </button>
            </>
          ) : (
            <>
              <div className="stage">
                <Pic item={item} alt={item.name} />
              </div>
              {editing && (
                <button
                  type="button"
                  className="link"
                  onClick={() => attempt(async () => start([await store.blob(item.original_path)], form))}
                >
                  Change the picture
                </button>
              )}
            </>
          )}
        </div>
        {editing ? (
          <DetailsForm value={form} known={known} onChange={(c) => setForm((f) => ({ ...f, ...c }))} />
        ) : (
          <div className="stack">
            {worn && <p>{worn}.</p>}
            {(onMix || onStyle) && (
              <div className="buttons">
                {onMix && (
                  <button type="button" className="button" onClick={onMix}>
                    Make an outfit
                  </button>
                )}
                {onStyle && (
                  <button type="button" className="button plain" onClick={onStyle}>
                    Ask the stylist
                  </button>
                )}
              </div>
            )}
            <dl className="facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <Switch
              checked={item.in_laundry}
              disabled={busy}
              onChange={(in_laundry) =>
                attempt(async () => onChanged(await store.update(item.id, { in_laundry })))
              }
            >
              In the laundry
            </Switch>
            {outfits.length > 0 && (
              <section>
                <h3>{outfits.length === 1 ? 'In one outfit' : `In ${outfits.length} outfits`}</h3>
                <div className="scroller strip">
                  {outfits.map((o) => (
                    <button key={o.id} type="button" className="piece" onClick={() => onOutfit(o)}>
                      <span className="tile">
                        <OutfitPicture pieces={o.pieces} items={items} />
                      </span>
                      <span className="caption">{o.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      <footer className="actions">
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
        {editing ? (
          <>
            <button type="button" className="button" disabled={busy || !changed} onClick={save}>
              {busy ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              className="button plain"
              disabled={busy}
              onClick={() => (changed ? setAsking('leave') : stopEditing())}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="button plain"
              onClick={() => {
                setForm(detailsOf(item))
                setEditing(true)
              }}
            >
              Edit
            </button>
            <button type="button" className="link" disabled={busy} onClick={() => setAsking('delete')}>
              Delete
            </button>
          </>
        )}
      </footer>
    </Sheet>
  )
}
