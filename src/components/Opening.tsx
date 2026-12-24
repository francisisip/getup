import { useEffect, useState } from 'react'
import { SCENES } from './OpeningScenes'

/** Long enough for each animation to finish. */
const SHOWN_FOR = 2600
const KEY = 'closet:opening'

/** The animation whose turn it is. The next opening gets the one after it. */
function takeTurn() {
  try {
    const turn = Number(localStorage.getItem(KEY)) % SCENES.length || 0
    localStorage.setItem(KEY, String((turn + 1) % SCENES.length))
    return turn
  } catch {
    return Math.floor(Math.random() * SCENES.length)
  }
}

/**
 * Shown while the closet loads. `onSeen` is called once the animation has had its time, or sooner after a
 * tap or a key. With reduced motion there is nothing to wait for, so it is called right away.
 */
export function Opening({ onSeen }: { onSeen: () => void }) {
  const [turn] = useState(takeTurn)
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(onSeen, still ? 0 : SHOWN_FOR)
    addEventListener('click', onSeen)
    addEventListener('keydown', onSeen)
    return () => {
      clearTimeout(timer)
      removeEventListener('click', onSeen)
      removeEventListener('keydown', onSeen)
    }
  }, [onSeen])
  const Scene = SCENES[turn]
  return (
    <main className="opening">
      <div className="scene" aria-hidden="true">
        <Scene />
      </div>
      <p role="status">Opening your closet…</p>
    </main>
  )
}
