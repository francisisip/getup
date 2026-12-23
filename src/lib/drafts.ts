import { useCallback, useEffect, useRef, useState } from 'react'
import { EMPTY, type Details, type Picture } from '../types'
import { AI_ON, describe, iron } from './ai'
import { cutout } from './cutout'
import { look, pixels, resize } from './image'

type Step = 'wait' | 'busy' | 'done' | 'failed' | 'off'

export interface Draft {
  id: string
  original?: Blob
  cutout?: Blob
  ironed?: Blob
  /** Set when only the plain-background method worked. */
  rough: boolean
  steps: { open: Step; cutout: Step; iron: Step; tag: Step }
  notes: { open?: string; cutout?: string; iron?: string; tag?: string }
  download: number
  pick: Picture
  details: Details
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Try again.')

/** Prepares pictures in the background, so you can fill in one piece while the next is being ironed. */
export function useDrafts() {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const chosen = useRef(new Set<string>())
  const touched = useRef(new Map<string, Set<string>>())
  const live = useRef(true)
  const network = useRef<Promise<unknown>>(Promise.resolve())
  const latest = useRef(drafts)
  latest.current = drafts
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])

  const patch = useCallback((id: string, fn: (d: Draft) => Draft) => {
    if (live.current) setDrafts((all) => all.map((d) => (d.id === id ? fn(d) : d)))
  }, [])
  const step = useCallback(
    (id: string, key: keyof Draft['steps'], to: Step, note?: string) =>
      patch(id, (d) => ({ ...d, steps: { ...d.steps, [key]: to }, notes: { ...d.notes, [key]: note } })),
    [patch],
  )

  const runIron = useCallback(
    (id: string, piece: Blob) => {
      step(id, 'iron', 'busy')
      const job = network.current.then(async () => {
        if (!live.current) return
        try {
          const flat = await iron(piece)
          const { blob } = await cutout(flat, { ironed: true })
          patch(id, (d) => ({
            ...d,
            ironed: blob,
            pick: chosen.current.has(id) ? d.pick : 'ironed',
            steps: { ...d.steps, iron: 'done' },
            notes: { ...d.notes, iron: undefined },
          }))
        } catch (e) {
          step(id, 'iron', 'failed', message(e))
        }
      })
      network.current = job
    },
    [patch, step],
  )

  const runTag = useCallback(
    async (id: string, photo: Blob) => {
      step(id, 'tag', 'busy')
      try {
        const found = await describe(photo)
        patch(id, (d) => {
          const mine = touched.current.get(id)
          const fresh = Object.fromEntries(Object.entries(found).filter(([k]) => !mine?.has(k)))
          return {
            ...d,
            details: { ...d.details, ...fresh },
            steps: { ...d.steps, tag: 'done' },
            notes: { ...d.notes, tag: undefined },
          }
        })
      } catch (e) {
        step(id, 'tag', 'failed', message(e))
      }
    },
    [patch, step],
  )

  const prepare = useCallback(
    async (id: string, file: Blob, tag: boolean) => {
      let original: Blob
      try {
        // Pictures that are already cut out keep their see-through background.
        original = await resize(file, 1280, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.84)
        patch(id, (d) => ({ ...d, original, steps: { ...d.steps, open: 'done', cutout: 'busy' } }))
      } catch (e) {
        step(id, 'open', 'failed', message(e))
        return
      }
      if (AI_ON && tag) void runTag(id, original)
      let piece = original
      try {
        const cut = await cutout(original, {
          onProgress: (share) => patch(id, (d) => ({ ...d, download: share })),
        })
        piece = cut.blob
        const { color } = look(await pixels(piece, 200))
        patch(id, (d) => {
          const mine = touched.current.get(id)
          const colors =
            !d.details.colors.length && color && !mine?.has('colors') ? [color] : d.details.colors
          return {
            ...d,
            cutout: piece,
            rough: cut.simple,
            download: 1,
            details: { ...d.details, colors },
            pick: chosen.current.has(id) ? d.pick : 'cutout',
            steps: { ...d.steps, cutout: 'done' },
          }
        })
      } catch (e) {
        step(id, 'cutout', 'failed', message(e))
      }
      if (AI_ON) runIron(id, piece)
    },
    [patch, runIron, runTag, step],
  )

  const start = useCallback(
    (files: Blob[], seed?: Details) => {
      const fresh = files.map((file) => {
        const id = crypto.randomUUID()
        const off: Step = AI_ON ? 'wait' : 'off'
        const draft: Draft = {
          id,
          rough: false,
          download: 0,
          pick: 'original',
          notes: {},
          details: { ...EMPTY, ...seed },
          steps: { open: 'busy', cutout: 'wait', iron: off, tag: seed ? 'off' : off },
        }
        return { draft, file }
      })
      setDrafts((all) => [...all, ...fresh.map((f) => f.draft)])
      // Opened one after another, since a dozen full-size photos at once is too much for a phone.
      void fresh.reduce(
        (p, f) => p.then(() => (live.current ? prepare(f.draft.id, f.file, !seed) : undefined)),
        Promise.resolve<void>(undefined),
      )
    },
    [prepare],
  )

  return {
    drafts,
    start,
    drop: useCallback((id: string) => setDrafts((all) => all.filter((d) => d.id !== id)), []),
    choose: useCallback(
      (id: string, pick: Picture) => {
        chosen.current.add(id)
        patch(id, (d) => ({ ...d, pick }))
      },
      [patch],
    ),
    edit: useCallback(
      (id: string, change: Partial<Details>) => {
        const set = touched.current.get(id) ?? new Set<string>()
        Object.keys(change).forEach((k) => set.add(k))
        touched.current.set(id, set)
        patch(id, (d) => ({ ...d, details: { ...d.details, ...change } }))
      },
      [patch],
    ),
    ironAgain: useCallback(
      (id: string) => {
        const d = latest.current.find((x) => x.id === id)
        if (d?.original) runIron(id, d.cutout ?? d.original)
      },
      [runIron],
    ),
  }
}

export const imagesOf = (d: Draft) => ({
  original: d.original!,
  picture: d.pick,
  shown: d.pick === 'original' ? null : ((d.pick === 'ironed' ? d.ironed : d.cutout) ?? null),
})
