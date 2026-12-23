import { useState } from 'react'
import { IS_PREVIEW } from '../config'
import { today, readDay, wornLine } from '../lib/outfit'
import type { Item, Outfit, Wear } from '../types'
import { OutfitPicture, drawOutfit } from './OutfitPicture'
import { Pic, useStore } from './Pic'
import { Sheet } from './Sheet'

export function OutfitSheet({ outfit, items, wears, onEdit, onPiece, onWorn, onUnworn, onRemoved, onClose }: {
  outfit: Outfit; items: Map<string, Item>; wears: Wear[]
  onEdit: () => void; onPiece: (i: Item) => void; onWorn: (w: Wear) => void; onUnworn: (id: string) => void; onRemoved: () => void; onClose: () => void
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
  const ahead = mine.map((w) => w.day).filter((d) => d > today()).sort()

  const attempt = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try { await fn() } catch (e) { setError(`That didn't work. ${e instanceof Error ? e.message : ''}`) } finally { setBusy(false) }
  }
  const log = () => attempt(async () => {
    if (onDay) { await store.removeWear(onDay.id); onUnworn(onDay.id) }
    else onWorn(await store.addWear({ day, outfit_id: outfit.id, name: outfit.name, pieces: outfit.pieces }))
  })
  const send = (f: File) => {
    if (navigator.canShare?.({ files: [f] })) {
      // iPhones only allow sharing right after a tap, so a slow picture needs a second one.
      navigator.share({ files: [f] }).catch((e: Error) => { if (e.name !== 'AbortError') setFile(f) })
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f)
    a.download = f.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  const share = () => {
    if (file) { send(file); return }
    void attempt(async () => {
      const safe = outfit.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'outfit'
      send(new File([await drawOutfit(outfit.pieces, items, store)], `${safe}.png`, { type: 'image/png' }))
    })
  }
  const when = day === today() ? 'today' : `on ${readDay(day, { month: 'short', day: 'numeric' })}`

  return (
    <Sheet title={outfit.name} wide onClose={onClose}>
      {asking && (
        <div className="ask" role="alert">
          <p>Delete this outfit? The clothes stay in your closet, and days you wore it stay on the calendar.</p>
          <button type="button" className="button dark" disabled={busy} onClick={() => attempt(async () => { await store.removeOutfit(outfit.id); onRemoved(); onClose() })}>Delete</button>
          <button type="button" className="button light" onClick={() => setAsking(false)}>Keep it</button>
        </div>
      )}
      <div className="columns">
        <div className="stage outfit-stage"><OutfitPicture pieces={outfit.pieces} items={items} label={outfit.name} /></div>
        <div className="facts">
          <p><strong>{wornLine(mine.map((w) => w.day))}.</strong>{ahead[0] && ` Planned for ${readDay(ahead[0])}.`}</p>
          {outfit.occasions.length > 0 && <p>For {outfit.occasions.join(', ')}</p>}
          {dirty.length > 0 && <p className="warn">In the laundry: {dirty.map((i) => i.name).join(', ')}</p>}
          <div className="wear-on">
            <label htmlFor="wear-day">Day</label>
            <input id="wear-day" type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
            <button type="button" className={onDay ? 'button light' : 'button hot'} disabled={busy} onClick={log}>
              {onDay ? `Undo wearing it ${when}` : day > today() ? `Plan it ${when}` : `${day === today() ? 'Wear it' : 'I wore it'} ${when}`}
            </button>
          </div>
          <ul className="piece-list">
            {here.map((i) => <li key={i.id}><button type="button" onClick={() => onPiece(i)}><span className="mini"><Pic item={i} /></span>{i.name}</button></li>)}
          </ul>
          {!IS_PREVIEW && <button type="button" className="quiet" disabled={busy} onClick={share}>{file ? 'Picture ready, tap to share' : 'Share as a picture'}</button>}
        </div>
      </div>
      <footer className="actions">
        {error && <p className="warn" role="alert">{error}</p>}
        <button type="button" className="button dark" disabled={!here.length} onClick={onEdit}>Change outfit</button>
        <button type="button" className="button light" onClick={() => setAsking(true)}>Delete</button>
      </footer>
    </Sheet>
  )
}
