import type { Draft } from '../lib/drafts'
import { smartCutout } from '../lib/cutout'
import { AI_ON } from '../lib/ai'
import type { Picture } from '../types'
import { useBlobUrl } from './Pic'

/** Compare the ironed, cut-out and original pictures, then keep one. */
export function PicturePicker({
  draft,
  onChoose,
  onIronAgain,
}: {
  draft: Draft
  onChoose: (p: Picture) => void
  onIronAgain: () => void
}) {
  const { steps, notes, pick } = draft
  const shown = pick === 'ironed' ? draft.ironed : pick === 'cutout' ? draft.cutout : draft.original
  const url = useBlobUrl(shown)
  const options: { id: Picture; label: string; ready: boolean; busy: boolean }[] = [
    {
      id: 'ironed',
      label: 'Ironed',
      ready: !!draft.ironed,
      busy: steps.iron === 'busy' || (steps.iron === 'wait' && steps.open !== 'failed'),
    },
    {
      id: 'cutout',
      label: 'Cut out',
      ready: !!draft.cutout,
      busy: steps.cutout === 'busy' || steps.open === 'busy',
    },
    { id: 'original', label: 'Original', ready: !!draft.original, busy: steps.open === 'busy' },
  ]

  let status = ''
  if (steps.open === 'busy') status = 'Opening the photo…'
  else if (steps.cutout === 'busy') {
    status =
      smartCutout.on && draft.download > 0 && draft.download < 1
        ? `Getting the background remover, first time only: ${Math.round(draft.download * 100)}%`
        : 'Removing the background…'
  } else if (steps.iron === 'busy') status = 'Ironing…'
  const problem = [notes.open, notes.cutout, notes.iron].filter(Boolean).join(' ')

  return (
    <div className="picker">
      <div className="stage" data-busy={!!status}>
        {url && <img src={url} alt="" className={pick === 'original' ? 'photo' : ''} />}
        {status && (
          <p className="stage-status" role="status">
            {status}
          </p>
        )}
      </div>
      <div className="segments" role="group" aria-label="Which picture to keep">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={pick === o.id}
            disabled={!o.ready}
            data-busy={o.busy && !o.ready}
            onClick={() => onChoose(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
      {problem && <p className="hint warn">{problem}</p>}
      {pick === 'ironed' && steps.iron === 'done' && (
        <p className="hint">
          AI redraws the piece. Check that logos, prints and buttons still match the original.
        </p>
      )}
      {pick === 'cutout' && draft.rough && (
        <p className="hint">If the edges look rough, take the photo again on a plain background.</p>
      )}
      {!AI_ON && (
        <p className="hint">Ironing and automatic naming start working once the app is connected.</p>
      )}
      {AI_ON && draft.original && steps.cutout !== 'busy' && (
        <button type="button" className="quiet" disabled={steps.iron === 'busy'} onClick={onIronAgain}>
          {draft.ironed ? 'Iron it again' : 'Iron it'}
        </button>
      )}
    </div>
  )
}
