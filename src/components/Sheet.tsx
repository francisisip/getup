import { useEffect, useRef, type ReactNode } from 'react'
import { Close } from './Icons'

/** A full-height panel. `onClose` may refuse, for example to ask about unsaved work. */
export function Sheet({
  title,
  onClose,
  children,
  wide,
  full,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  /** Fills the screen without scrolling. */
  full?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    document.documentElement.classList.add('sheet-open')
    return () => {
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('sheet-open')
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={full ? 'sheet wide full' : wide ? 'sheet wide' : 'sheet'}
      aria-label={title}
      onCancel={(e) => {
        if (e.target === ref.current) {
          e.preventDefault()
          onClose()
        }
      }}
    >
      <header className="sheet-head">
        <h2>{title}</h2>
        <button type="button" className="round" onClick={onClose} aria-label="Close">
          <Close />
        </button>
      </header>
      <div className="sheet-body">{children}</div>
    </dialog>
  )
}
