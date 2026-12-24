import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

interface Garment {
  id: string
  viewBox: string
  /** How thick it is, in em. */
  depth: number
  outline: string
  fill: string
  /** The darker color of its thickness. Nothing here is lit, so shape comes from color alone. */
  side: string
  art: ReactNode
}

const GARMENTS: Garment[] = [
  {
    id: 'tee',
    viewBox: '0 0 200 200',
    depth: 2.4,
    outline:
      'M70 22C82 42 118 42 130 22L153 31L193 75L165 101L149 88L152 181Q101 189 48 180L51 88L35 101L7 75L47 31Z',
    fill: '#e04b34',
    side: '#a52c1c',
    art: (
      <>
        <path d="M51 98H149.5L150 116H50.5ZM50 134H150.5L151 152H49.5Z" fill="#fff4e4" stroke="none" />
        <path
          d="M149 88L152 181Q140 184 126 185Q136 120 146 66Z"
          fill="#7d1a10"
          opacity=".22"
          stroke="none"
        />
        <path d="M62 25C76 53 124 53 138 25M51 88L54 66M149 88L146 66M17 66L44 92M183 66L156 92" />
      </>
    ),
  },
  {
    id: 'jeans',
    viewBox: '0 0 140 220',
    depth: 2.2,
    outline: 'M27 11Q70 16 113 11L131 207Q108 212 85 209L70 96L55 209Q32 212 9 207Z',
    fill: '#4a74b8',
    side: '#24406f',
    art: (
      <>
        <path d="M99 30L115 28L131 207Q122 209 111 210Z" fill="#1b2f57" opacity=".25" stroke="none" />
        <path
          d="M11 189Q34 194 57.5 191L55 209Q32 212 9 207ZM129.5 189Q106 194 82.5 191L85 209Q108 212 131 207Z"
          fill="#a9c3ea"
        />
        <path d="M25 30Q70 35 115 30M70 33V96M70 70Q82 66 82 34M46 33Q44 52 23 54M94 33Q96 52 117 54" />
      </>
    ),
  },
  {
    id: 'cap',
    viewBox: '0 0 200 140',
    depth: 3.4,
    outline:
      'M22 104C16 46 58 16 98 17C142 18 164 52 165 88Q188 92 197 106Q200 118 186 118Q104 100 32 115Q23 114 22 104Z',
    fill: '#2f8f63',
    side: '#1d5c40',
    art: (
      <>
        <path
          d="M22 104C16 46 58 16 98 17C62 32 48 62 50 111L32 115Q23 114 22 104Z"
          fill="#0f3d29"
          opacity=".28"
          stroke="none"
        />
        <path d="M126 92Q165 86 188 97Q196 102 197 108Q200 118 186 118Q152 110 122 107Z" fill="#f4b731" />
        <path d="M98 17C70 34 56 64 58 109M98 17C118 34 128 60 126 92" />
        <path d="M88 17Q89 8 98 8Q107 8 108 18Z" fill="#f4b731" />
      </>
    ),
  },
  {
    id: 'sneaker',
    viewBox: '0 0 200 120',
    depth: 3.6,
    outline:
      'M17 28Q15 17 27 16L62 13Q70 29 87 33L122 55Q150 62 174 69Q192 76 193 92Q197 112 182 113H25Q11 113 12 97Z',
    fill: '#fffaf0',
    side: '#c4bcae',
    art: (
      <>
        <path d="M12 90H193Q197 112 182 113H25Q11 113 12 97Z" fill="#f4b731" />
        <path d="M17 28Q15 17 27 16L42 15Q46 50 40 90H12.5Z" fill="#e04b34" />
        <path d="M150 62Q188 70 193 90H146Q142 74 150 62Z" fill="#e9e1d2" />
        <path d="M62 90Q82 78 92 50M80 90Q100 80 108 62" stroke="#2c50c9" strokeWidth="7" />
        <path d="M78 42L92 32M91 50L105 41M104 58L118 50" strokeWidth="5" />
      </>
    ),
  },
]

/** Copies of an outline stacked behind the front. Fewer than this and the edges show steps. */
const LAYERS = 9
const at = (z: number) => ({ '--z': `${z}em` }) as CSSProperties

function Solid({ garment: { id, viewBox, depth, outline, fill, side, art } }: { garment: Garment }) {
  return (
    <div className={`garment ${id}`}>
      <div>
        {Array.from({ length: LAYERS }, (_, i) => (
          <svg key={i} viewBox={viewBox} style={at((i / LAYERS - 0.5) * depth)}>
            <path className={i ? undefined : 'back'} d={outline} fill={side} stroke={side} strokeWidth="2" />
          </svg>
        ))}
        <svg className="front" viewBox={viewBox} style={at(depth / 2)}>
          <path d={outline} fill={fill} stroke="none" />
          {art}
          <path d={outline} strokeWidth="4" />
        </svg>
      </div>
    </div>
  )
}

/** Shown while the closet loads. The motion is all in styles/opening.css. */
export function Opening() {
  const scene = useRef<HTMLDivElement>(null)
  // The clothes lean toward the pointer, or a finger.
  useEffect(() => {
    const lean = (e: PointerEvent) => {
      scene.current?.style.setProperty('--lean-x', `${(0.5 - e.clientY / innerHeight) * 18}deg`)
      scene.current?.style.setProperty('--lean-y', `${(e.clientX / innerWidth - 0.5) * 24}deg`)
    }
    addEventListener('pointermove', lean, { passive: true })
    return () => removeEventListener('pointermove', lean)
  }, [])
  return (
    <main className="opening">
      <div className="scene" ref={scene} aria-hidden="true">
        <div>
          {GARMENTS.map((g) => (
            <Solid key={g.id} garment={g} />
          ))}
          {GARMENTS.map((g) => (
            <span key={g.id} className={`outlined ${g.id}`} />
          ))}
          <svg className="tailors-chalk" viewBox="0 0 40 40">
            <path d="M1 1L33 11Q37 22 22 33Q12 36 10 32Z" />
            <path d="M12 13L25 18M14 20L21 23" />
          </svg>
        </div>
      </div>
      <p role="status">Opening your closet…</p>
    </main>
  )
}
