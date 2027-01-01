import { useEffect, useLayoutEffect, useRef } from 'react'
import { fontReady, openSwatchBook } from '../opening/swatchBook'

/** Long enough for the name to arrive and for one swatch to slide over another. */
const SHOWN_FOR = 2600
const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Shown while the closet loads. `onSeen` is called once the animation has had its time, or sooner after a
 * tap or a key. With reduced motion there is nothing to wait for, so it is called right away.
 */
export function Opening({ onSeen }: { onSeen: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // A layout effect, so that drawing stops in the same moment the canvas goes away.
  useLayoutEffect(() => {
    let frame = 0
    let began = 0
    let gone = false
    const start = () => {
      if (gone) return
      const draw = openSwatchBook(canvas.current!)
      if (isStill()) return draw(1)
      const next = (now: number) => {
        began ||= now
        draw((now - began) / 1000)
        frame = requestAnimationFrame(next)
      }
      frame = requestAnimationFrame(next)
    }
    // Without the font the name is drawn in another one.
    fontReady()
      .catch(() => {})
      .then(start)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(onSeen, isStill() ? 0 : SHOWN_FOR)
    addEventListener('click', onSeen)
    addEventListener('keydown', onSeen)
    return () => {
      clearTimeout(timer)
      removeEventListener('click', onSeen)
      removeEventListener('keydown', onSeen)
    }
  }, [onSeen])

  return (
    <main className="opening">
      <canvas ref={canvas} aria-hidden="true" />
      <p role="status">Opening your closet…</p>
    </main>
  )
}
