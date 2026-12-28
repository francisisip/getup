import { useId, useState } from 'react'
import { DESIGN_DETAILS } from '../../shared/catalog'
import { CATEGORIES, OCCASIONS } from '../config'
import type { Details } from '../types'

const CLOTHES: Details['category'][] = ['top', 'layer', 'dress', 'bottom']

const split = (s: string) => [
  ...new Set(
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
  ),
]

/** Tap suggestions, or type your own and press Enter. */
export function Chips({
  label,
  value,
  suggest,
  onChange,
  placeholder,
}: {
  label: string
  value: string[]
  suggest: string[]
  onChange: (v: string[]) => void
  placeholder: string
}) {
  const id = useId()
  const [text, setText] = useState('')
  const all = [...new Set([...value, ...suggest])]
  const add = () => {
    const more = split(text)
    if (more.length) onChange([...new Set([...value, ...more])])
    setText('')
  }
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      {all.length > 0 && (
        <div className="chips">
          {all.map((c) => {
            const on = value.includes(c)
            return (
              <button
                key={c}
                type="button"
                className="chip"
                aria-pressed={on}
                onClick={() => onChange(on ? value.filter((x) => x !== c) : [...value, c])}
              >
                {c}
              </button>
            )
          })}
        </div>
      )}
      <div className="add-own">
        <input
          id={id}
          aria-label={`Add to ${label.toLowerCase()}`}
          value={text}
          placeholder={placeholder}
          enterKeyHint="done"
          autoCapitalize="none"
          onChange={(e) => setText(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
      </div>
    </fieldset>
  )
}

export function DetailsForm({
  value,
  onChange,
  known,
}: {
  value: Details
  onChange: (patch: Partial<Details>) => void
  /** Occasions, tags and brands already used elsewhere in the closet. */
  known: { occasions: string[]; tags: string[]; brands: string[] }
}) {
  const id = useId()
  const line = (
    key: 'brand' | 'pattern' | 'material',
    label: string,
    placeholder: string,
    listed?: string[],
  ) => (
    <div className="field">
      <label htmlFor={id + key}>{label}</label>
      <input
        id={id + key}
        value={value[key]}
        placeholder={placeholder}
        list={listed ? id + key + 'l' : undefined}
        maxLength={40}
        onChange={(e) => onChange({ [key]: e.target.value })}
      />
      {listed && (
        <datalist id={id + key + 'l'}>
          {listed.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      )}
    </div>
  )
  return (
    <div className="form">
      <div className="field">
        <label htmlFor={id + 'name'}>Name</label>
        <input
          id={id + 'name'}
          value={value.name}
          maxLength={80}
          placeholder="White linen shirt"
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>
      <fieldset className="field">
        <legend>Type</legend>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={value.category === c.id}
              onClick={() => onChange({ category: c.id })}
            >
              {c.one}
            </button>
          ))}
        </div>
      </fieldset>
      <Chips
        label="Wear it for"
        value={value.occasions}
        suggest={[...OCCASIONS, ...known.occasions]}
        placeholder="Add your own, like Church"
        onChange={(occasions) => onChange({ occasions })}
      />
      <div className="pair">
        {line('brand', 'Brand', 'Uniqlo', known.brands)}
        <ColorField value={value.colors} onChange={(colors) => onChange({ colors })} />
        {line('pattern', 'Pattern', 'Striped')}
        {line('material', 'Fabric or material', 'Cotton')}
      </div>
      <Chips
        label="Design details and tags"
        value={value.tags}
        suggest={[...(CLOTHES.includes(value.category) ? DESIGN_DETAILS : []), ...known.tags.slice(0, 12)]}
        placeholder="Add a tag, like oversized"
        onChange={(tags) => onChange({ tags })}
      />
      <div className="field">
        <label htmlFor={id + 'notes'}>Notes</label>
        <textarea
          id={id + 'notes'}
          rows={2}
          value={value.notes}
          maxLength={500}
          placeholder="Size M, runs small"
          onChange={(e) => onChange({ notes: e.target.value })}
        />
      </div>
    </div>
  )
}

/** Free text while typing, saved as a list. */
function ColorField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const id = useId()
  const [text, setText] = useState<string | null>(null)
  return (
    <div className="field">
      <label htmlFor={id}>Colors</label>
      <input
        id={id}
        value={text ?? value.join(', ')}
        placeholder="Navy, White"
        onChange={(e) => {
          setText(e.target.value)
          onChange(split(e.target.value))
        }}
        onBlur={() => setText(null)}
      />
    </div>
  )
}
