import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { HEIGHT } from '../lib/outfit'
import type { Item, Spot } from '../types'
import { Lock } from './Icons'
import { place } from './OutfitPicture'
import { Pic } from './Pic'

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
export const fit = (s: Spot): Spot => ({
  ...s,
  x: clamp(s.x, 0, 100),
  y: clamp(s.y, 0, HEIGHT),
  w: clamp(s.w, 8, 110),
})

/** The picture being made: drag a piece to move it, pinch or drag its corner to resize it. */
export function MakerStage({
  spots,
  items,
  locked,
  selected,
  onSelect,
  onMove,
}: {
  spots: Spot[]
  items: Map<string, Item>
  locked: Set<string>
  selected: string
  onSelect: (id: string) => void
  onMove: (s: Spot) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const start = useRef<{
    spot: Spot
    x: number
    y: number
    gap: number
    corner: boolean
    still: boolean
  } | null>(null)

  const middle = () => {
    const f = [...fingers.current.values()]
    const x = f.reduce((n, p) => n + p.x, 0) / f.length
    const y = f.reduce((n, p) => n + p.y, 0) / f.length
    return { x, y, gap: f.length > 1 ? Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) : 0 }
  }
  const begin = (spot: Spot, corner: boolean, still: boolean) => {
    start.current = { spot, ...middle(), corner, still }
  }

  const down = (e: PointerEvent, spot: Spot, corner = false) => {
    if (e.button > 0) return
    e.stopPropagation()
    box.current!.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    // A second finger anywhere resizes the piece already being held.
    const held =
      fingers.current.size > 1 && start.current
        ? spots.find((s) => s.item_id === start.current!.spot.item_id)!
        : spot
    onSelect(held.item_id)
    begin(held, corner, fingers.current.size === 1)
  }
  const move = (e: PointerEvent) => {
    if (!fingers.current.has(e.pointerId) || !start.current) return
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const rect = box.current!.getBoundingClientRect()
    const unit = 100 / rect.width
    const now = middle()
    const { spot, x, y, gap, corner } = start.current
    // A tap that wobbles a little should select, not move.
    if (start.current.still && Math.hypot(now.x - x, now.y - y) < 5) return
    start.current.still = false
    if (corner) {
      const reach = (px: number, py: number) =>
        Math.hypot((px - rect.left) * unit - spot.x, (py - rect.top) * unit - spot.y)
      onMove(fit({ ...spot, w: (spot.w * reach(now.x, now.y)) / Math.max(1, reach(x, y)) }))
    } else {
      onMove(
        fit({
          ...spot,
          x: spot.x + (now.x - x) * unit,
          y: spot.y + (now.y - y) * unit,
          w: gap ? (spot.w * now.gap) / gap : spot.w,
        }),
      )
    }
  }
  const up = (e: PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return
    const held = spots.find((s) => s.item_id === start.current?.spot.item_id)
    if (fingers.current.size && held) begin(held, false, false)
    else start.current = null
  }
  const keys = (e: KeyboardEvent, s: Spot) => {
    const by = e.shiftKey ? 5 : 1
    const to: Record<string, Partial<Spot>> = {
      ArrowLeft: { x: s.x - by },
      ArrowRight: { x: s.x + by },
      ArrowUp: { y: s.y - by },
      ArrowDown: { y: s.y + by },
      '+': { w: s.w * 1.08 },
      '=': { w: s.w * 1.08 },
      '-': { w: s.w / 1.08 },
    }
    if (to[e.key]) {
      e.preventDefault()
      onMove(fit({ ...s, ...to[e.key] }))
    }
  }

  return (
    <div className="maker-stage" onPointerDown={() => onSelect('')}>
      <div ref={box} className="flat" onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {spots.map((s) => {
          const item = items.get(s.item_id)!
          return (
            <div
              key={s.item_id}
              role="button"
              tabIndex={0}
              aria-label={`${item.name}. Use arrow keys to move, plus and minus to resize.`}
              aria-pressed={selected === s.item_id}
              className="flat-piece grab"
              style={place(s)}
              onPointerDown={(e) => down(e, s)}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) onSelect(s.item_id)
              }}
              onKeyDown={(e) => keys(e, s)}
            >
              <Pic item={item} />
              {locked.has(s.item_id) && (
                <span className="lock-mark">
                  <Lock />
                </span>
              )}
            </div>
          )
        })}
        {spots
          .filter((s) => s.item_id === selected)
          .map((s) => (
            <div key="frame" className="frame" style={{ ...place(s), zIndex: 999 }}>
              {/* The invisible picture gives the frame the same height as the piece. */}
              <Pic item={items.get(s.item_id)!} />
              <span className="corner" onPointerDown={(e) => down(e, s, true)} />
            </div>
          ))}
        {!spots.length && <p className="stage-hint">Tap a piece below to start, or shuffle.</p>}
      </div>
    </div>
  )
}
