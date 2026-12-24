import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { drawScene, putAway, RESTING, SCENE_COUNT } from '../opening/scenes'

const KEY = 'closet:opening'

/** The animation whose turn it is. The next opening gets the one after it. */
function takeTurn() {
  try {
    const turn = Number(localStorage.getItem(KEY)) % SCENE_COUNT || 0
    localStorage.setItem(KEY, String((turn + 1) % SCENE_COUNT))
    return turn
  } catch {
    return Math.floor(Math.random() * SCENE_COUNT)
  }
}

/**
 * Shown while the closet loads. `onSeen` is called once the animation has had its time, or sooner after a
 * tap or a key. With reduced motion there is nothing to wait for, so it is called right away.
 */
export function Opening({ onSeen }: { onSeen: () => void }) {
  const [turn] = useState(takeTurn)
  const canvas = useRef<HTMLCanvasElement>(null)

  // A layout effect, so that drawing stops in the same moment the canvas goes away.
  useLayoutEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    /** A drawing that fails only leaves the words, and never stops the closet from opening. */
    const draw = (seconds: number) => {
      try {
        drawScene(canvas.current!, turn, seconds)
        return true
      } catch (error) {
        console.error(error)
        return false
      }
    }
    let began = 0
    let frame = 0
    const next = (now: number) => {
      began ||= now
      if (draw((now - began) / 1000)) frame = requestAnimationFrame(next)
    }
    // Drawing the end first gets every garment shaded before anything moves.
    if (draw(RESTING) && !still) {
      draw(0)
      frame = requestAnimationFrame(next)
    }
    return () => {
      cancelAnimationFrame(frame)
      putAway()
    }
  }, [turn])

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(onSeen, still ? 0 : RESTING * 1000)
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
