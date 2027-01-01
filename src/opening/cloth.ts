/** The fabrics on the opening screen. Their colors are their own and don't follow the colorway. */

export const CREAM = '#fffaf0'
/* Every color comes in four strengths. Except for yellow, deep and mid read well against cream. */
interface Color {
  deep: string
  mid: string
  bright: string
  pale: string
}
export const COLORS: Record<string, Color> = Object.fromEntries(
  Object.entries({
    red: ['#8f1a12', '#c22c1e', '#e8513f', '#f8b9ad'],
    orange: ['#8a3a08', '#b04a0c', '#f07f2e', '#fbc79a'],
    yellow: ['#a86a06', '#c98a10', '#f2b32c', '#fde6a6'],
    green: ['#17452f', '#23704f', '#2f9464', '#b5dcc0'],
    teal: ['#0c4650', '#126a76', '#1ba0ab', '#a9dde0'],
    blue: ['#1c3896', '#2f55cf', '#4a78f2', '#bcd0ff'],
    indigo: ['#141f45', '#26366f', '#4257a8', '#c3cae6'],
    purple: ['#431f73', '#6a39ad', '#8f5fdc', '#d6c0f2'],
    pink: ['#7d1546', '#b32468', '#ec5c98', '#f8b4cd'],
    brown: ['#4a2a15', '#7d4a29', '#a9713f', '#e0c09c'],
    black: ['#17191c', '#383c42', '#5b6068', '#d5d6d8'],
  }).map(([name, [deep, mid, bright, pale]]) => [name, { deep, mid, bright, pale }]),
)
const ANY = Object.values(COLORS)

/* Yellow and brown turn muddy when they are dark, so only the swatches use them. */
const DYES = ANY.filter((color) => color !== COLORS.yellow && color !== COLORS.brown)

type Pen = CanvasRenderingContext2D
type Draw = (c: Pen, size: number, a: Color, b: Color) => void
/** The size of one repeat, and how to draw it. */
type Pattern = [size: number, draw: Draw]

/* Woven patterns. Each is one repeat of a cloth, drawn at 4 pixels per unit so it stays crisp. */
const rects = (c: Pen, color: string, list: [x: number, y: number, w: number, h: number][]) => {
  c.fillStyle = color
  list.forEach((r) => c.fillRect(...r))
}
const spots = (c: Pen, color: string, r: number, list: [x: number, y: number][]) => {
  c.fillStyle = color
  for (const [x, y] of list) {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fill()
  }
}
const ribs = (c: Pen, s: number, dark: string, light: string) => {
  const g = c.createLinearGradient(0, 0, s, 0)
  g.addColorStop(0, dark)
  g.addColorStop(0.3, light)
  g.addColorStop(0.7, light)
  g.addColorStop(1, dark)
  c.fillStyle = g
  c.fillRect(0, 0, s, s)
}
const diamond = (c: Pen, color: string, s: number) => {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(s / 2, 0)
  c.lineTo(s, s / 2)
  c.lineTo(s / 2, s)
  c.lineTo(0, s / 2)
  c.fill()
}
const zigzag = (c: Pen, s: number, ground: string, thread: string) => {
  rects(c, ground, [[0, 0, s, s]])
  c.strokeStyle = thread
  c.lineWidth = s / 9.6
  for (let y = -s; y < s * 2; y += s / 4) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(s / 2, y + s / 2)
    c.lineTo(s, y)
    c.stroke()
  }
}
/* Swatches are large and bright. a is the main color and b a second one. */
export const SWATCHES: Record<string, Pattern> = {
  stripes: [
    44,
    (c, s, a) => {
      rects(c, '#f8f2e4', [[0, 0, s, s]])
      rects(c, a.mid, [[0, 14, s, 16]])
    },
  ],
  gingham: [
    52,
    (c, s, a) => {
      rects(c, CREAM, [[0, 0, s, s]])
      c.globalAlpha = 0.55
      rects(c, a.mid, [
        [0, 0, s / 2, s],
        [0, 0, s, s / 2],
      ])
    },
  ],
  houndstooth: [
    64,
    (c, s, a) => {
      rects(c, '#f5f0e6', [[0, 0, s, s]])
      rects(c, a.deep, [[0, 0, 32, 32]])
      for (const [x, y] of [
        [32, 0],
        [0, 32],
      ]) {
        c.save()
        c.beginPath()
        c.rect(x, y, 32, 32)
        c.clip()
        for (const d of [-32, 0, 32]) {
          c.beginPath()
          c.moveTo(x + d, y + 32)
          c.lineTo(x + d + 16, y + 32)
          c.lineTo(x + d + 48, y)
          c.lineTo(x + d + 32, y)
          c.fill()
        }
        c.restore()
      }
    },
  ],
  tartan: [
    120,
    (c, s, a, b) => {
      rects(c, a.mid, [[0, 0, s, s]])
      c.globalAlpha = 0.6
      rects(c, a.deep, [
        [0, 0, 54, s],
        [0, 0, s, 54],
      ])
      c.globalAlpha = 0.85
      rects(c, b.bright, [
        [24, 0, 7, s],
        [0, 24, s, 7],
      ])
      rects(c, b.pale, [
        [86, 0, 3, s],
        [0, 86, s, 3],
      ])
    },
  ],
  dots: [
    48,
    (c, s, a, b) => {
      rects(c, a.pale, [[0, 0, s, s]])
      spots(c, b.bright, 8, [
        [12, 12],
        [36, 36],
      ])
    },
  ],
  herringbone: [48, (c, s, a) => zigzag(c, s, a.mid, a.pale)],
  corduroy: [14, (c, s, a) => ribs(c, s, a.mid, a.bright)],
  argyle: [
    80,
    (c, s, a, b) => {
      rects(c, a.bright, [[0, 0, s, s]])
      diamond(c, a.pale, s)
      c.strokeStyle = b.deep
      c.lineWidth = 1.6
      c.setLineDash([5, 4])
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(s, s)
      c.moveTo(s, 0)
      c.lineTo(0, s)
      c.stroke()
    },
  ],
}
/* Cloth for the letters is finer and always dark, so it reads against the cream edge. */
export const CUTS: Record<string, Pattern> = {
  corduroy: [10, (c, s, a) => ribs(c, s, a.deep, a.mid)],
  argyle: [
    44,
    (c, s, a) => {
      rects(c, a.deep, [[0, 0, s, s]])
      diamond(c, a.mid, s)
    },
  ],
  tartan: [
    48,
    (c, s, a, b) => {
      rects(c, a.mid, [[0, 0, s, s]])
      c.globalAlpha = 0.6
      rects(c, a.deep, [
        [0, 0, 22, s],
        [0, 0, s, 22],
      ])
      c.globalAlpha = 0.85
      rects(c, b.pale, [
        [34, 0, 2.5, s],
        [0, 34, s, 2.5],
      ])
    },
  ],
  pindots: [
    20,
    (c, s, a) => {
      rects(c, a.deep, [[0, 0, s, s]])
      spots(c, a.pale, 2, [
        [5, 5],
        [15, 15],
      ])
    },
  ],
  gingham: [
    28,
    (c, s, a) => {
      rects(c, a.mid, [[0, 0, s, s]])
      c.globalAlpha = 0.5
      rects(c, a.deep, [
        [0, 0, s / 2, s],
        [0, 0, s, s / 2],
      ])
    },
  ],
  stripes: [
    20,
    (c, s, a) => {
      rects(c, a.mid, [[0, 0, s, s]])
      rects(c, a.deep, [[0, 0, s, s / 2]])
    },
  ],
}
/** Fills with a cloth at a given scale. */
export type Cloth = (c: Pen, scale: number) => CanvasPattern
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]
function weave([size, draw]: Pattern, a: Color, b: Color): Cloth {
  const tile = document.createElement('canvas')
  tile.width = tile.height = size * 4
  const pen = tile.getContext('2d')!
  pen.scale(4, 4)
  draw(pen, size, a, b)
  return (c, scale) => {
    const pattern = c.createPattern(tile, 'repeat')!
    pattern.setTransform(new DOMMatrix().scale(scale / 4))
    return pattern
  }
}

/** What is drawn at random for one swatch and the five letters on it. */
export interface Choice {
  kind: string
  a: Color
  b: Color
  dyes: Color[]
}
/**
 * The only rules are that nothing repeats the swatch before, and that no letter shares a color with the
 * swatch or with another letter.
 */
export function choose(before?: Choice): Choice {
  const kind = pick(Object.keys(SWATCHES).filter((k) => k !== before?.kind))
  const a = pick(ANY.filter((color) => color !== before?.a))
  const b = pick(ANY.filter((color) => color !== a))
  const dyes: Color[] = []
  for (let i = 0; i < 5; i++) {
    dyes.push(pick(DYES.filter((dye) => dye !== a && !dyes.includes(dye) && dye !== before?.dyes[i])))
  }
  return { kind, a, b, dyes }
}

export interface Look extends Choice {
  swatch: Cloth
  letters: Cloth[]
  /** The side it slides in from, in quarter turns. */
  side: number
}
export function invent(before?: Look): Look {
  const choice = choose(before)
  const { kind, a, b, dyes } = choice
  return {
    ...choice,
    swatch: weave(SWATCHES[kind], a, b),
    letters: dyes.map((dye) =>
      weave(pick(Object.values(CUTS)), dye, pick(ANY.filter((color) => color !== dye))),
    ),
    side: pick([0, 1, 2, 3]),
  }
}
