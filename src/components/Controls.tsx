import type { ReactNode } from 'react'

/** The small controls used on more than one screen. */

export function Switch({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean
  onChange: (on: boolean) => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <label className="switch">
      <span>{children}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

/** A question that has to be answered before something is lost. */
export function Ask({
  question,
  yes,
  no,
  busy,
  onYes,
  onNo,
}: {
  question: string
  yes: string
  no: string
  busy?: boolean
  onYes: () => void
  onNo: () => void
}) {
  return (
    <div className="ask" role="alert">
      <p>{question}</p>
      <div>
        <button type="button" className="button" disabled={busy} onClick={onYes}>
          {yes}
        </button>
        <button type="button" className="button plain" onClick={onNo}>
          {no}
        </button>
      </div>
    </div>
  )
}

/** Two or three views of the same thing. */
export function Segments<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { id: T; label: string; disabled?: boolean; busy?: boolean }[]
  onChange: (id: T) => void
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          disabled={o.disabled}
          data-busy={o.busy}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
