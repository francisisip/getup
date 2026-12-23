import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { IS_PREVIEW } from '../config'
import { AI_ON, suggest } from '../lib/ai'
import { arrange, type Placed } from '../lib/outfit'
import { askFor, ideasFrom, keyOf, type Idea } from '../lib/stylist'
import type { Item, Outfit, Pass, Wear } from '../types'
import { Close } from './Icons'
import { OutfitPicture, useRatios } from './OutfitPicture'
import { Pic, useStore } from './Pic'
import { Sheet } from './Sheet'

const EXAMPLES = [
  'Dinner date, not too formal',
  'Office on a hot day',
  'Coffee with friends',
  'Long travel day, comfy',
  'It might rain',
]
const REASONS = ['Colors are off', 'Too formal', 'Too casual', 'Not my style']

export function StylistSheet({
  items,
  outfits,
  wears,
  passes,
  around,
  opening = '',
  onSaved,
  onPassed,
  onChange,
  onClose,
}: {
  items: Item[]
  outfits: Outfit[]
  wears: Wear[]
  passes: Pass[]
  around?: Item
  /** A request typed before opening. It is asked right away. */
  opening?: string
  onSaved: (o: Outfit) => void
  onPassed: (p: Pass) => void
  /** Opens a suggestion in the outfit maker. */
  onChange: (placed: Item[], name: string) => void
  onClose: () => void
}) {
  const store = useStore()
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items])
  const [wish, setWish] = useState(opening)
  const [must, setMust] = useState<Item[]>(around ? [around] : [])
  const [choosing, setChoosing] = useState(false)
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [seen, setSeen] = useState<Item[][]>([])
  const [state, setState] = useState<Record<string, 'saving' | 'saved' | 'asking' | undefined>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const results = useRef<HTMLElement>(null)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  const ratio = useRatios([...new Set(ideas.flatMap((i) => i.items))])
  const spots = (all: Item[]) =>
    arrange(
      all.map((item): Placed => ({ item })),
      ratio,
    )

  const ask = async (text: string, more = false) => {
    setBusy(true)
    setError('')
    setChoosing(false)
    try {
      const shown = more ? seen : []
      const { pool, body } = askFor(text, items, must, { outfits, passes, wears, seen: shown })
      const known = new Set([
        ...shown.map(keyOf),
        ...outfits.map((o) => keyOf(o.pieces.map((p) => ({ id: p.item_id })))),
        ...passes.map((p) => keyOf(p.item_ids.map((id) => ({ id })))),
      ])
      const next = ideasFrom(await suggest(body), pool, must, known)
      if (!live.current) return
      if (!next.length) {
        setError('Nothing new came back. Try describing it differently, or add more clothes.')
        return
      }
      setIdeas((old) => (more ? [...old, ...next] : next))
      setSeen([...shown, ...next.map((i) => i.items)])
      if (!more)
        requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (e) {
      if (live.current) setError(e instanceof Error ? e.message : 'The stylist did not answer. Try again.')
    } finally {
      if (live.current) setBusy(false)
    }
  }
  const asked = useRef(false)
  useEffect(() => {
    if (asked.current || !opening || !AI_ON || items.length < 2) return
    asked.current = true
    void ask(opening)
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void ask(wish)
  }
  const mark = (id: string, to?: 'saving' | 'saved' | 'asking') => setState((s) => ({ ...s, [id]: to }))
  const save = async (idea: Idea) => {
    mark(idea.id, 'saving')
    try {
      onSaved(await store.saveOutfit({ name: idea.name, occasions: [], pieces: spots(idea.items) }))
      mark(idea.id, 'saved')
    } catch (e) {
      mark(idea.id)
      setError(`Not saved. ${e instanceof Error ? e.message : ''}`)
    }
  }
  const pass = async (idea: Idea, reason: string) => {
    setIdeas((all) => all.filter((i) => i.id !== idea.id))
    try {
      onPassed(
        await store.addPass(
          idea.items.map((i) => i.id),
          reason,
        ),
      )
    } catch {
      /* It is gone from the list either way. */
    }
  }
  const toggle = (i: Item) =>
    setMust((all) => (all.includes(i) ? all.filter((x) => x !== i) : [...all, i].slice(-3)))

  return (
    <Sheet title="Ask the stylist" size="wide" onClose={onClose}>
      <form className="wish" onSubmit={submit}>
        <label htmlFor="wish">What are you dressing for?</label>
        <textarea
          id="wish"
          rows={2}
          maxLength={300}
          value={wish}
          placeholder="Dinner date, not too formal"
          enterKeyHint="send"
          onChange={(e) => setWish(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !busy && AI_ON) {
              e.preventDefault()
              void ask(wish)
            }
          }}
        />
        <div className="chips">
          {EXAMPLES.map((x) => (
            <button
              key={x}
              type="button"
              className="chip"
              aria-pressed={wish === x}
              onClick={() => setWish(wish === x ? '' : x)}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="must">
          {must.map((i) => (
            <button
              key={i.id}
              type="button"
              className="must-piece"
              aria-label={`Don't require ${i.name}`}
              onClick={() => toggle(i)}
            >
              <span className="mini">
                <Pic item={i} />
              </span>
              {i.name}
              <Close />
            </button>
          ))}
          <button
            type="button"
            className="link"
            aria-expanded={choosing}
            onClick={() => setChoosing(!choosing)}
          >
            {choosing ? 'Done choosing' : must.length ? 'Choose another piece' : 'Must include a piece'}
          </button>
        </div>
        {choosing && (
          <div className="scroller thumbs must-rail">
            {items.map((i) => (
              <button
                key={i.id}
                type="button"
                className="thumb"
                aria-label={i.name}
                aria-pressed={must.includes(i)}
                onClick={() => toggle(i)}
              >
                <Pic item={i} />
              </button>
            ))}
          </div>
        )}
        <button className="button" disabled={busy || !AI_ON}>
          {busy && !ideas.length ? 'Looking through your closet…' : 'Suggest outfits'}
        </button>
        {!AI_ON && (
          <p className="hint">
            {IS_PREVIEW
              ? 'The stylist works in your real app, not in this preview.'
              : 'The stylist starts working once the app is connected.'}
          </p>
        )}
        {error && !ideas.length && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
      </form>

      {ideas.length > 0 && (
        <section className="ideas" ref={results} aria-busy={busy}>
          {ideas.map((idea) => (
            <article key={idea.id}>
              <OutfitPicture
                pieces={spots(idea.items)}
                items={byId}
                label={idea.items.map((i) => i.name).join(', ')}
              />
              <div>
                <h3>{idea.name}</h3>
                <p>{idea.why}</p>
                {state[idea.id] === 'asking' ? (
                  <div className="off" role="group" aria-label="What was off?">
                    <p>
                      <strong>What was off?</strong>
                    </p>
                    <div className="chips">
                      {REASONS.map((r) => (
                        <button key={r} type="button" className="chip" onClick={() => void pass(idea, r)}>
                          {r}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="link" onClick={() => mark(idea.id)}>
                      Never mind
                    </button>
                  </div>
                ) : (
                  <div className="idea-actions">
                    <button
                      type="button"
                      className="button"
                      disabled={!!state[idea.id]}
                      onClick={() => void save(idea)}
                    >
                      {state[idea.id] === 'saved'
                        ? 'Saved'
                        : state[idea.id] === 'saving'
                          ? 'Saving…'
                          : 'Save'}
                    </button>
                    {state[idea.id] !== 'saved' && (
                      <>
                        <button
                          type="button"
                          className="button plain"
                          onClick={() => onChange(idea.items, idea.name)}
                        >
                          Change
                        </button>
                        <button type="button" className="link" onClick={() => mark(idea.id, 'asking')}>
                          Not for me
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
          {error && (
            <p className="warn" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="button plain" disabled={busy} onClick={() => void ask(wish, true)}>
            {busy ? 'Looking through your closet…' : 'Show me more'}
          </button>
        </section>
      )}
    </Sheet>
  )
}
