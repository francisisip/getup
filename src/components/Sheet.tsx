import { useEffect, useRef, type ReactNode } from 'react'
import { closeOnBack } from '../lib/back'
import { Close } from './Icons'

/**
 * A panel over the page: from the bottom on phones, from the right on bigger screens.
 * `onClose` may refuse, for example to ask about unsaved work.
 */
export function Sheet({
  title,
  onClose,
  children,
  size = 'small',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  /** `full` fills the screen without scrolling. */
  size?: 'small' | 'wide' | 'full'
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    document.documentElement.classList.add('sheet-open')
    const forget = closeOnBack(() => close.current())
    return () => {
      forget()
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('sheet-open')
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      data-size={size}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== ref.current) return
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => {
        // The dialog itself is only hit outside its contents, on the dimmed page.
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="sheet-in">
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon" onClick={onClose} aria-label="Close">
            <Close />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  )
}
