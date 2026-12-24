import type { CSSProperties, ReactNode } from 'react'

interface Drawing {
  viewBox: string
  outline: string
  fill: string
  /** The darker color of its thickness. Nothing here is lit, so shape comes from color alone. */
  side: string
  art: ReactNode
}

const DRAWINGS = {
  tee: {
    viewBox: '0 0 200 200',
    outline:
      'M70 22C82 42 118 42 130 22L153 31L193 75L165 101L149 88L152 181Q101 189 48 180L51 88L35 101L7 75L47 31Z',
    fill: '#e04b34',
    side: '#a52c1c',
    art: (
      <>
        <path
          d="M51 98H149.500L150 116H50.500ZM50 134H150.500L151 152H49.500Z"
          fill="#fff4e4"
          stroke="none"
        />
        <path
          d="M149 88L152 181Q140 184 126 185Q136 120 146 66Z"
          fill="#7d1a10"
          opacity=".22"
          stroke="none"
        />
        <path d="M62 25C76 53 124 53 138 25" />
        <path d="M51 88L54 66M149 88L146 66M17 66L44 92M183 66L156 92" />
      </>
    ),
  },
  jeans: {
    viewBox: '0 0 140 220',
    outline: 'M27 11Q70 16 113 11L131 207Q108 212 85 209L70 96L55 209Q32 212 9 207Z',
    fill: '#4a74b8',
    side: '#24406f',
    art: (
      <>
        <path d="M99 30L115 28L131 207Q122 209 111 210Z" fill="#1b2f57" opacity=".25" stroke="none" />
        <path
          d="M11 189Q34 194 57.500 191L55 209Q32 212 9 207ZM129.500 189Q106 194 82.500 191L85 209Q108 212 131 207Z"
          fill="#a9c3ea"
        />
        <path d="M25 30Q70 35 115 30" />
        <path d="M70 33V96M70 70Q82 66 82 34" />
        <path d="M46 33Q44 52 23 54M94 33Q96 52 117 54" />
      </>
    ),
  },
  cap: {
    viewBox: '0 0 200 140',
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
  sneaker: {
    viewBox: '0 0 200 120',
    outline:
      'M17 28Q15 17 27 16L62 13Q70 29 87 33L122 55Q150 62 174 69Q192 76 193 92Q197 112 182 113H25Q11 113 12 97Z',
    fill: '#fffaf0',
    side: '#c4bcae',
    art: (
      <>
        <path d="M12 90H193Q197 112 182 113H25Q11 113 12 97Z" fill="#f4b731" />
        <path d="M17 28Q15 17 27 16L42 15Q46 50 40 90H12.500Z" fill="#e04b34" />
        <path d="M150 62Q188 70 193 90H146Q142 74 150 62Z" fill="#e9e1d2" />
        <path d="M62 90Q82 78 92 50M80 90Q100 80 108 62" stroke="#2c50c9" strokeWidth="7" />
        <path d="M78 42L92 32M91 50L105 41M104 58L118 50" strokeWidth="5" />
      </>
    ),
  },
  dress: {
    viewBox: '0 0 160 220',
    outline: 'M50 12Q80 36 110 12L124 66Q112 90 118 110L149 201Q80 221 11 201L42 110Q48 90 36 66Z',
    fill: '#f4b731',
    side: '#b57f12',
    art: (
      <>
        <path
          d="M106 40L124 66Q112 90 118 110L149 201Q128 208 106 211Q112 150 98 108Q104 70 106 40Z"
          fill="#8a5a00"
          opacity=".25"
          stroke="none"
        />
        <path d="M42 110Q80 120 118 110M45 98Q80 107 115 98" />
        <path d="M60 122L46 200M100 122L114 200M80 124V206" />
      </>
    ),
  },
  sock: {
    viewBox: '0 0 90 110',
    outline: 'M18 6H52V56Q54 66 66 70Q82 77 76 92Q70 104 50 102Q22 98 18 74Z',
    fill: '#fffaf0',
    side: '#24406f',
    art: (
      <>
        <path d="M18 6H52V22H18Z" fill="#4a74b8" />
        <path d="M18 34H52M18 42H52" stroke="#e04b34" strokeWidth="5" />
        <path d="M62 69Q82 77 76 92Q70 104 56 102Q52 84 62 69Z" fill="#4a74b8" />
      </>
    ),
  },
} satisfies Record<string, Drawing>
export type GarmentId = keyof typeof DRAWINGS

/** Copies of an outline stacked behind the front. Fewer than this and the edges show steps. */
const LAYERS = 6
const at = (depth: number) => ({ '--d': `${depth}em` }) as CSSProperties

/** A piece of clothing for the opening screen. `depth` is its thickness in em, and 0 draws it flat. */
export function Garment({ id, depth }: { id: GarmentId; depth: number }) {
  const { viewBox, outline, fill, side, art } = DRAWINGS[id]
  return (
    <div className="garment fill">
      {depth > 0 &&
        Array.from({ length: LAYERS }, (_, i) => (
          <svg key={i} viewBox={viewBox} style={at((i / LAYERS - 0.5) * depth)}>
            <path className={i ? undefined : 'back'} d={outline} fill={side} stroke={side} strokeWidth="2" />
          </svg>
        ))}
      <svg className="ink" viewBox={viewBox} style={at(depth / 2)}>
        <path d={outline} fill={fill} stroke="none" />
        {art}
        <path d={outline} strokeWidth="4" />
      </svg>
    </div>
  )
}
