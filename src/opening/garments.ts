import {
  clamp,
  crease,
  ctx,
  DARK,
  drawOn,
  LIGHT,
  pathOf,
  px,
  rgb,
  soft,
  toward,
  type Curve,
  type RGB,
} from './brush'

interface PartDrawing {
  whole?: string
  pair?: string
  one?: string
  round: number
  folds?: string[]
  /** Folds on one side only. */
  lone?: string[]
  seams?: string[]
  loneSeams?: string[]
  /** Darkens the inside of a collar or hood. */
  shade?: number
  /** Lightens a turned-up cuff. */
  tint?: number
  /** Stands out from what is behind it. */
  lift?: boolean
  /** Its own dye, or a trim that suits the garment's. */
  color?: 'trim' | 'cream'
}
interface Drawing {
  height: number
  parts: PartDrawing[]
  cords?: string[]
  laces?: string[]
  stitch?: string[]
  stitchOne?: string[]
}

/*
 * Garments are built from parts, back to front. x runs from the center, y down from the collar.
 *   whole: the right half of a part, closed by its mirror image    pair: a part and its mirror image
 *   one: a part as drawn                                           round: how deep its edges turn away
 * Folds are soft shadows inside a part, seams are thin lines. All of it is curves, so it can bend like cloth.
 */
const DRAWINGS = {
  tee: {
    height: 118,
    parts: [
      { whole: 'M0 9C7 9 12 5 15 -2C9 -4 4 -5 0 -5', shade: 0.62, round: 5 },
      {
        pair: 'M22 1C34 4 42 10 46 19C52 31 57 44 59 56C52 61 43 63 36 63C34 52 31 42 28 32Z',
        round: 13,
        folds: ['M46 28C47 40 47 50 46 62', 'M30 36C36 42 40 46 42 56'],
        seams: ['M58 52C51 57 43 59 35 59'],
      },
      {
        whole: 'M0 8C7 8 12 4 15 -2C22 0 28 2 34 6C37 18 37 34 37 50C37 74 38 94 39 112C26 118 12 119 0 119',
        round: 17,
        folds: ['M35 30C28 44 20 52 8 58', 'M30 62C25 82 27 98 25 118'],
        lone: ['M-34 34C-24 50 -12 60 2 66', 'M-10 70C-6 88 -10 104 -13 118'],
        seams: ['M34 6C33 16 32 24 34 34', 'M39 108C26 114 12 115 0 115'],
      },
      { whole: 'M0 13.500C10 13.500 16 7 19 -1L15 -2C12 4 7 8 0 8', round: 3 },
    ],
  },
  hoodie: {
    height: 126,
    parts: [
      {
        pair: 'M24 2C37 6 45 13 49 24C55 46 60 74 63 100C57 104 49 105 43 104C41 84 37 58 30 36Z',
        round: 15,
        folds: ['M46 40C50 56 48 66 52 80', 'M60 84C54 88 48 88 42 84', 'M58 72C52 78 46 78 41 74'],
      },
      {
        pair: 'M62 98C64 104 64 109 62 114C57 117 50 118 46 116C43 112 43 107 43 102C50 104 57 102 62 98Z',
        round: 7,
      },
      {
        whole: 'M0 12C10 12 16 6 18 -2C26 0 32 3 37 8C41 40 41 80 42 110C28 114 12 115 0 115',
        round: 19,
        folds: ['M37 36C30 52 20 60 10 64', 'M36 78C33 90 34 100 33 112'],
        lone: ['M-36 40C-26 54 -16 62 -4 66'],
        seams: ['M36 8C35 18 35 28 37 38'],
      },
      { whole: 'M0 70L20 70C24 79 29 90 32 101C20 104 10 104 0 104', round: 9, lift: true },
      { whole: 'M0 112C12 113 28 112 42 107C43 114 42 120 40 124C26 129 12 130 0 130', round: 8 },
      { whole: 'M0 -17C15 -19 26 -12 27 1C26 13 14 22 0 31', round: 11, lift: true },
      { whole: 'M0 -10C10 -11 17 -6 17 2C16 10 8 16 0 22', shade: 0.6, round: 6 },
    ],
    cords: ['M6 19C8 28 6 38 8 47'],
  },
  jeans: {
    height: 164,
    parts: [
      {
        pair: 'M-.5 6L28 4C33 24 36 44 36 66C37 98 36 130 35 156C26 160 15 160 8 158C7 124 5 88 1 50L-.5 48Z',
        round: 16,
        folds: [
          'M4 46C12 42 20 42 30 46',
          'M6 54C14 52 22 53 33 58',
          'M8 88C17 93 26 90 36 85',
          'M8 98C16 101 26 100 35 96',
          'M9 136C18 141 28 140 35 134',
        ],
        seams: ['M27 10C25 21 28 29 34 32'],
      },
      {
        pair: 'M35 146C37 152 37 158 36 163C27 168 14 168 7 165L7 149C16 152 27 151 35 146Z',
        round: 7,
        tint: 0.22,
      },
      { whole: 'M0 0C10 1 20 1 27 -1L29 9C20 11 10 12 0 12', round: 5 },
    ],
    stitch: ['M0 10C10 10 20 9 28 7', 'M25.500 10C23.500 22 27 31 34 34'],
    stitchOne: ['M0 12L0 40', 'M5 12C6 26 6 34 0 42'],
  },
  cap: {
    height: 40,
    parts: [
      {
        whole: 'M0 -25C15 -25 26 -15 27 5C18 2 8 1 0 1',
        round: 13,
        seams: ['M0 -25C9 -20 14 -10 15 1'],
        loneSeams: ['M0 -25L0 0'],
      },
      { whole: 'M0 -3C10 -3 19 -1 25 3C29 8 30 13 28 15C19 9 9 8 0 8', round: 5, lift: true },
      { whole: 'M0 -28C3 -28 4 -26 4 -24L0 -24', round: 2 },
    ],
  },
  sneaker: {
    height: 56,
    parts: [
      {
        one: 'M-42 6C-42 2 -38 1 -32 1L-18 0C-15 6 -10 9 -4 11C8 17 18 24 28 27C38 30 44 34 44 42L44 47L-44 47C-45 32 -43 18 -42 6Z',
        round: 13,
        lone: ['M-14 20C-10 28 -12 36 -16 44', 'M20 25C16 32 16 38 18 45'],
      },
      { one: 'M26 27C38 30 45 34 44 46L20 46C19 38 21 31 26 27Z', round: 7, lift: true },
      {
        one: 'M-42 8C-42 5 -41 3 -39 2L-34 3C-34 11 -35 20 -37 28L-43.500 28C-43.500 20 -43 14 -42 8Z',
        round: 6,
        color: 'trim',
      },
      { one: 'M-46 44L45 44C47 50 44 56 38 56L-38 56C-45 56 -47 50 -46 44Z', round: 6, color: 'cream' },
    ],
    laces: ['M-13 15L-5 9', 'M-6 19L2 13', 'M1 23L9 17', 'M8 27L16 21'],
  },
  sock: {
    height: 72,
    parts: [
      {
        one: 'M-10 0L10 0C10 14 10 26 11 38C13 46 22 50 30 54C38 59 36 70 26 71C14 72 2 66 -6 58C-12 52 -10 40 -10 30Z',
        round: 10,
        lone: ['M10 34C4 38 0 42 -8 42'],
      },
      { one: 'M-10 14L10 14L10 19L-10 19Z', round: 1, color: 'trim' },
      { one: 'M-10 -1L10 -1L10 10L-10 10Z', round: 4 },
    ],
  },
} satisfies Record<string, Drawing>
export type GarmentId = keyof typeof DRAWINGS
/** Real clothes keep their color, whatever the colorway. */
const DYES = {
  white: [240, 238, 233],
  cream: [240, 230, 208],
  striped: [242, 233, 214],
  denim: [82, 112, 160],
  tomato: [206, 74, 52],
  marigold: [234, 168, 48],
  forest: [44, 112, 84],
  pink: [234, 156, 160],
} satisfies Record<string, RGB>
export type Dye = keyof typeof DYES

/** Reads M, L, C and Z into curves: [x0 y0, x1 y1, x2 y2, x3 y3], one list per stroke. */
function curves(d: string) {
  const strokes: Curve[][] = []
  let at: number[] = [0, 0]
  for (const [, c, rest] of d.matchAll(/([MLC])([^MLCZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    if (c === 'M') {
      at = [n[0], n[1]]
      strokes.push([])
      continue
    }
    const [x, y] = at
    const to =
      c === 'C'
        ? n
        : [
            x + (n[0] - x) / 3,
            y + (n[1] - y) / 3,
            x + ((n[0] - x) * 2) / 3,
            y + ((n[1] - y) * 2) / 3,
            n[0],
            n[1],
          ]
    strokes[strokes.length - 1].push([x, y, ...to] as Curve)
    at = to.slice(4)
  }
  return strokes
}
const flip = (s: Curve[]) => s.map(([a, b, c, d, e, f, g, h]): Curve => [-a, b, -c, d, -e, f, -g, h])
const back = (s: Curve[]) =>
  [...s].reverse().map(([a, b, c, d, e, f, g, h]): Curve => [g, h, e, f, c, d, a, b])
const both = (list: string[] = []) => list.flatMap(curves).flatMap((s) => [s, flip(s)])
const plain = (list: string[] = []) => list.flatMap(curves)
/** A part ready to draw. */
interface Part extends Omit<PartDrawing, 'folds' | 'seams' | 'one'> {
  /** -1 or 1 for the left or right of a pair. */
  hand: number
  shape: Curve[]
  folds: Curve[][]
  seams: Curve[][]
}
function partsOf(p: PartDrawing): Part[] {
  const [right] = curves((p.whole ?? p.pair ?? p.one)!)
  if (p.pair)
    return [-1, 1].map((hand) => {
      const turned = (list?: string[]) => plain(list).map((s) => (hand < 0 ? flip(s) : s))
      return { ...p, hand, shape: turned([p.pair!])[0], folds: turned(p.folds), seams: turned(p.seams) }
    })
  const folds = [...both(p.folds), ...plain(p.lone)]
  const seams = [...both(p.seams), ...plain(p.loneSeams)]
  return [{ ...p, hand: 0, shape: p.whole ? [...right, ...back(flip(right))] : right, folds, seams }]
}
const GARMENTS = Object.fromEntries(
  Object.entries(DRAWINGS as Record<string, Drawing>).map(([id, g]) => [
    id,
    {
      height: g.height,
      parts: g.parts.flatMap(partsOf),
      cords: both(g.cords),
      stitch: [...both(g.stitch), ...plain(g.stitchOne)],
      laces: plain(g.laces),
    },
  ]),
) as Record<
  GarmentId,
  { height: number; parts: Part[]; cords: Curve[][]; stitch: Curve[][]; laces: Curve[][] }
>
export const heightOf = (id: GarmentId) => GARMENTS[id].height

/** Each garment is shaded once, onto a canvas of its own. Moving it is then cheap enough for any phone. */
const SIDE = 76,
  ABOVE = 34,
  BELOW = 14,
  sprites = new Map<string, HTMLCanvasElement>()
function sprite(id: GarmentId, dye: Dye) {
  const key = id + dye + px,
    g = GARMENTS[id]
  const made = sprites.get(key)
  if (made) return made
  const canvas = document.createElement('canvas'),
    k = px * 1.2,
    c = canvas.getContext('2d')!
  canvas.width = Math.ceil(2 * SIDE * k)
  canvas.height = Math.ceil((ABOVE + g.height + BELOW) * k)
  c.setTransform(k, 0, 0, k, SIDE * k, ABOVE * k)
  c.lineJoin = c.lineCap = 'round'
  const trim: Dye = dye === 'cream' ? 'forest' : 'tomato'
  g.parts.forEach((p, i) => {
    let base: RGB = DYES[p.color === 'trim' ? trim : (p.color ?? dye)]
    if (p.shade) base = toward(base, [0, 0, 0], p.shade)
    if (p.tint) base = toward(base, LIGHT, p.tint)
    // Shadows are a deeper shade of the same cloth, never gray.
    const deep = base.map(
        (v, j) => v * (base[0] > base[2] + 25 ? [0.6, 0.42, 0.4] : [0.42, 0.44, 0.54])[j],
      ) as unknown as RGB,
      lit = toward(base, LIGHT, 0.42),
      path = pathOf(p.shape, true),
      r = p.round
    c.save()
    c.shadowColor = rgb(DARK, i ? 0.2 : 0.14)
    c.shadowBlur = (p.lift ? 3 : 5) * k
    c.shadowOffsetX = 0.6 * k
    c.shadowOffsetY = 1.4 * k
    c.fillStyle = rgb(base)
    c.fill(path)
    c.restore()
    c.save()
    c.clip(path)
    if (dye === 'striped' && r > 10) {
      // Sleeve stripes run across the arm.
      const slope = p.hand * -0.42
      c.lineWidth = 6.5
      c.strokeStyle = rgb(DYES.tomato)
      for (let y = -20; y < 160; y += 15) {
        c.beginPath()
        c.moveTo(-70, y - 70 * slope)
        c.quadraticCurveTo(0, y + 5, 70, y + 70 * slope)
        c.stroke()
      }
    }
    c.save()
    c.translate(-r * 0.22, -r * 0.16)
    soft(c, path, r * 2.5, deep, 0.5)
    c.restore()
    c.save()
    c.translate(r * 0.42, r * 0.3)
    soft(c, path, r * 1.3, lit, 0.34)
    c.restore()
    for (const f of p.folds) {
      c.save()
      c.translate(-2.6, -1.4)
      crease(c, f, 7, lit, 0.5)
      c.restore()
      crease(c, f, 8, deep, 0.42)
    }
    c.lineWidth = 0.55
    c.strokeStyle = rgb(deep, 0.6)
    for (const q of p.seams) c.stroke(pathOf(q))
    c.restore()
    c.lineWidth = 0.4
    c.strokeStyle = rgb(deep, 0.5)
    c.stroke(path)
  })
  const thread = (list: Curve[][], width: number, color: string) => {
    c.lineWidth = width
    c.strokeStyle = color
    for (const q of list) c.stroke(pathOf(q))
  }
  thread(g.cords, 2.4, rgb(DARK, 0.28))
  thread(g.cords, 1.5, rgb(DYES.white))
  c.save()
  c.setLineDash([1.8, 1.4])
  thread(g.stitch, 0.6, 'rgb(222 184 132 / .9)')
  c.restore()
  thread(g.laces, 3.4, rgb(DARK, 0.22))
  thread(g.laces, 2.4, rgb(LIGHT))
  sprites.set(key, canvas)
  return canvas
}
/** Moves a point of the cloth. `k` is how far down the piece it is, 0 to 1. */
export type Cloth = (x: number, y: number, k: number) => [number, number]
interface Placing {
  x: number
  y: number
  size?: number
  turn?: number
  alpha?: number
  cloth?: Cloth
}
const scratch = document.createElement('canvas')
/** Draws a piece hanging from x, y. The cloth moves in thin rows. `turn` narrows it, as when seen from the side. */
export function piece(id: GarmentId, dye: Dye, { x, y, size = 1, turn = 1, alpha = 1, cloth }: Placing) {
  if (alpha <= 0) return
  // While it fades in, it is put together to one side first, so the rows don't show through each other.
  if (alpha < 1) {
    const page = ctx,
      side = scratch.getContext('2d')!
    if (scratch.width !== page.canvas.width) {
      scratch.width = page.canvas.width
      scratch.height = page.canvas.height
    }
    side.setTransform(1, 0, 0, 1, 0, 0)
    side.clearRect(0, 0, scratch.width, scratch.height)
    side.setTransform(page.getTransform())
    drawOn(side, () => piece(id, dye, { x, y, size, turn, cloth }))
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha *= alpha
    ctx.drawImage(scratch, 0, 0)
    ctx.restore()
    return
  }
  const g = GARMENTS[id],
    art = sprite(id, dye),
    total = ABOVE + g.height + BELOW,
    rows = cloth ? 32 : 1
  const row = (i: number): [x: number, y: number, wide: number] => {
    const by = (total * i) / rows - ABOVE,
      k = clamp(by / g.height)
    if (!cloth) return [0, by, 1]
    const [l, a] = cloth(-30, by, k),
      [m, b] = cloth(30, by, k)
    return [(l + m) / 2, (a + b) / 2, (m - l) / 60]
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  let from = row(0)
  for (let i = 0; i < rows; i++) {
    const to = row(i + 1),
      h = art.height / rows,
      tall = total / rows
    // Each row leans to meet the next, so the edges stay smooth. One pixel of overlap hides the joins.
    const lap = i < rows - 1 ? 0.7 / px : 0,
      wide = ((2 * SIDE * (from[2] + to[2])) / 2) * turn
    ctx.save()
    ctx.transform(1, 0, ((to[0] - from[0]) * turn) / tall, (to[1] - from[1]) / tall, from[0] * turn, from[1])
    ctx.drawImage(art, 0, h * i, art.width, h * (1 + lap / tall), -wide / 2, 0, wide, tall + lap)
    ctx.restore()
    from = to
  }
  ctx.restore()
}

export const forgetSprites = () => sprites.clear()
