import { useEffect, useRef, useState, type ReactNode } from 'react'
import { imagesOf, useDrafts } from '../lib/drafts'
import { compact } from '../lib/image'
import type { Details, Item } from '../types'
import { Ask } from './Controls'
import { DetailsForm } from './DetailsForm'
import { Camera, Photos } from './Icons'
import { useStore } from './Pic'
import { PicturePicker } from './PicturePicker'
import { Sheet } from './Sheet'

export type Known = { occasions: string[]; tags: string[]; brands: string[] }

export function PhotoButton({
  camera,
  multiple,
  onFiles,
  children,
  className,
}: {
  camera?: boolean
  multiple?: boolean
  onFiles: (f: File[]) => void
  children: ReactNode
  className: string
}) {
  return (
    <label className={className}>
      <input
        type="file"
        accept="image/*"
        className="unseen"
        capture={camera ? 'environment' : undefined}
        multiple={multiple}
        onChange={(e) => {
          const f = [...(e.target.files ?? [])]
          e.target.value = ''
          if (f.length) onFiles(f)
        }}
      />
      {children}
    </label>
  )
}

export function AddSheet({
  known,
  onSaved,
  onClose,
}: {
  known: Known
  onSaved: (i: Item) => void
  onClose: () => void
}) {
  const store = useStore()
  const { drafts, start, drop, choose, edit, ironAgain } = useDrafts()
  const [total, setTotal] = useState(0)
  const [asking, setAsking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const top = useRef<HTMLDivElement>(null)
  const now = drafts[0]

  useEffect(() => {
    top.current?.closest('.sheet-in')?.scrollTo(0, 0)
    setError('')
    setAsking(false)
  }, [now?.id])

  const add = (files: File[]) => {
    setTotal((n) => (drafts.length ? n : 0) + files.length)
    start(files)
  }
  const next = () => {
    if (drafts.length === 1) onClose()
    drop(now.id)
  }

  const save = async () => {
    const details: Details = { ...now.details, name: now.details.name.trim() }
    if (!details.name) {
      setError('Give it a name first.')
      top.current?.parentElement?.querySelector<HTMLInputElement>('.form input')?.focus()
      return
    }
    setSaving(true)
    setError('')
    try {
      const images = imagesOf(now)
      const small = {
        ...images,
        original: await compact(images.original),
        shown: images.shown && (await compact(images.shown)),
      }
      onSaved(await store.create(details, small))
      next()
    } catch (e) {
      setError(`Not saved. ${e instanceof Error ? e.message : ''}`)
    } finally {
      setSaving(false)
    }
  }

  const title = now && total > 1 ? `Piece ${total - drafts.length + 1} of ${total}` : 'Add clothes'
  return (
    <Sheet title={title} size={now ? 'wide' : 'small'} onClose={() => (now ? setAsking(true) : onClose())}>
      <div ref={top} hidden />
      {asking && now && (
        <Ask
          question={
            drafts.length > 1
              ? `Leave without saving these ${drafts.length} pieces?`
              : 'Leave without saving this piece?'
          }
          yes="Leave"
          no="Keep going"
          onYes={onClose}
          onNo={() => setAsking(false)}
        />
      )}
      {!now && (
        <div className="start">
          <PhotoButton camera className="big first" onFiles={add}>
            <Camera />
            Take a photo
          </PhotoButton>
          <PhotoButton multiple className="big" onFiles={add}>
            <Photos />
            Choose from your photos
          </PhotoButton>
          <p className="hint">
            One piece per photo. Lay it flat or hang it up, near a window, on a plain background that isn't
            the same color as the clothes.
          </p>
        </div>
      )}
      {now && (
        <>
          <div className="columns">
            {now.steps.open === 'failed' ? (
              <p className="hint warn">{now.notes.open}</p>
            ) : (
              <PicturePicker
                draft={now}
                onChoose={(p) => choose(now.id, p)}
                onIronAgain={() => ironAgain(now.id)}
              />
            )}
            <div>
              {now.steps.tag === 'busy' && (
                <p className="hint" role="status">
                  Working out the name and details…
                </p>
              )}
              {now.notes.tag && <p className="hint warn">{now.notes.tag}</p>}
              <DetailsForm key={now.id} value={now.details} known={known} onChange={(c) => edit(now.id, c)} />
            </div>
          </div>
          <footer className="actions">
            {error && (
              <p className="warn" role="alert">
                {error}
              </p>
            )}
            <button type="button" className="button" disabled={saving || !now.original} onClick={save}>
              {saving ? 'Saving…' : 'Save piece'}
            </button>
            {drafts.length > 1 && (
              <button type="button" className="button plain" disabled={saving} onClick={next}>
                Skip
              </button>
            )}
          </footer>
        </>
      )}
    </Sheet>
  )
}
