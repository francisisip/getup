import {
  across,
  arcCurve,
  bar,
  box,
  crease,
  ctx,
  DARK,
  forgetLayers,
  glint,
  LIGHT,
  mix,
  once,
  open,
  paint,
  px,
  rgb,
  settle,
  smooth,
} from './brush'
import { forgetSprites, heightOf, piece, type Cloth, type Dye, type GarmentId } from './garments'

/*
 * The four opening animations. Each is a function of the seconds since it began, and everything has arrived
 * by RESTING. After that the clothes keep moving for as long as loading takes.
 */
export const RESTING = 2.6
const { sin, cos, exp, PI } = Math
type Hung = [id: GarmentId, dye: Dye, x: number, size: number]

/** A hung piece knocked once at time 0. The hem follows the shoulders a moment later. */
const swing =
  (t: number, size: number): Cloth =>
  (x, y, k) => {
    const late = Math.max(0, t - k * 0.2)
    return [x + size * k ** 1.4 * exp(-1.1 * late) * sin(late * 4.8) + 1.2 * k * sin(t * 1.4 + size), y]
  }
/** Steady wind from the left, with a ripple that runs down to the hem. */
const wind =
  (t: number, size: number, phase: number): Cloth =>
  (x, y, k) => {
    const gust = 0.6 + 0.4 * sin(t * 1.5 + phase)
    return [
      x + size * gust * k ** 1.5 + size * 0.3 * k * sin(t * 3.2 - k * 3.4 + phase),
      y - size * 0.36 * gust * k * k + 3.4 * k * sin(x / 15 - t * 3.3 + phase),
    ]
  }

function hanger(x: number, y: number, size: number, turn: number, alpha: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.globalAlpha *= alpha
  const p = new Path2D()
  p.moveTo(-30 * turn, 6)
  p.lineTo(0, -10)
  p.lineTo(30 * turn, 6)
  p.moveTo(0, -10)
  p.bezierCurveTo(0, -15, 5, -15, 5, -20)
  p.bezierCurveTo(5, -26, -4, -26, -4, -20)
  ctx.lineWidth = 2.4
  ctx.strokeStyle = paint(0.55)
  ctx.stroke(p)
  ctx.translate(-0.4, -0.5)
  ctx.lineWidth = 0.7
  ctx.strokeStyle = rgb(LIGHT, 0.7)
  ctx.stroke(p)
  ctx.restore()
}

/** Doors swing open. Clothes go onto the rail, the cap onto the shelf and the sneakers on the floor. */
function closet(t: number) {
  const L = 54,
    R = 306,
    T = 28,
    B = 350,
    SHELF = 82,
    RAIL = 100
  once('closet', () => {
    box(L - 5, T - 5, R - L + 10, B - T + 10, paint(0.1), 2)
    box(
      L,
      T,
      R - L,
      B - T,
      across(L, 0, R, 0, [0, paint(0.22)], [0.12, paint(0.13)], [0.88, paint(0.12)], [1, paint(0.19)]),
    )
    box(L, T, R - L, 26, across(0, T, 0, T + 26, [0, rgb(DARK, 0.16)], [1, rgb(DARK, 0)]))
    box(L, B - 14, R - L, 14, across(0, B - 14, 0, B, [0, paint(0.1)], [1, paint(0.05)]))
    box(L, SHELF, R - L, 6, paint(0.04))
    box(L, SHELF + 6, R - L, 16, across(0, SHELF + 6, 0, SHELF + 22, [0, rgb(DARK, 0.22)], [1, rgb(DARK, 0)]))
    bar(
      [
        [L, RAIL],
        [R, RAIL],
      ],
      4.5,
      0.45,
    )
  })
  const rack: Hung[] = [
    ['tee', 'marigold', 90, 1.16],
    ['hoodie', 'forest', 134, 1.14],
    ['jeans', 'denim', 184, 1.12],
    ['tee', 'striped', 227, 1.16],
    ['hoodie', 'pink', 270, 1.14],
  ]
  rack.forEach(([id, dye, x, size], i) => {
    const s = t - 0.5 - i * 0.22,
      e = settle(s / 0.95),
      turn = mix(1, 0.56, smooth((s - 0.1) / 0.6))
    if (s <= 0) return
    const at = mix(mix(180, x, 0.5), x, e),
      big = size * mix(1.16, 1, smooth(s / 0.6)),
      y = RAIL + 25 * size - (1 - e) * 26,
      alpha = smooth(s / 0.22)
    hanger(at, y, big, turn, alpha)
    piece(id, dye, {
      x: at,
      y: y + (id === 'jeans' ? 3 : 0),
      size: big,
      turn,
      alpha,
      cloth: swing(s, i % 2 ? 22 : -22),
    })
  })
  const land = (id: GarmentId, dye: Dye, x: number, y: number, size: number, start: number, tilt: number) => {
    const s = t - start,
      e = settle(s / 0.8)
    if (s <= 0) return
    ctx.save()
    ctx.translate(x, y - Math.abs(1 - e) * 60)
    ctx.rotate(tilt * (1 - e))
    piece(id, dye, { x: 0, y: 0, size, alpha: smooth(s / 0.2) })
    ctx.restore()
  }
  land('cap', 'tomato', 112, 65, 0.92, 1.45, -0.5)
  land('sneaker', 'white', 222, 300, 0.72, 1.6, 0.5)
  land('sneaker', 'white', 238, 305, 0.72, 1.72, 0.6)
  const open = settle((t - 0.05) / 1.15) * 1.9
  for (const side of [-1, 1]) {
    const hinge = side < 0 ? L - 5 : R + 5,
      w = (R - L) / 2 + 5,
      free = hinge - side * w * cos(open),
      grow = 17 * sin(open),
      t0 = T - 5,
      b0 = B + 5
    const thick = 5 * side * sin(open)
    const panel = (dx: number, fill: string | CanvasGradient) => {
      ctx.beginPath()
      ctx.moveTo(hinge + dx * 0.2, t0)
      ctx.lineTo(free + dx, t0 - grow)
      ctx.lineTo(free + dx, b0 + grow)
      ctx.lineTo(hinge + dx * 0.2, b0)
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.save()
    ctx.shadowColor = rgb(DARK, 0.22)
    ctx.shadowBlur = 12 * px
    ctx.shadowOffsetY = 3 * px
    panel(-thick, paint(0.3))
    ctx.restore()
    const lit = side < 0 ? 0.13 : 0.03
    panel(0, across(hinge, 0, free, 0, [0, paint(lit + 0.11)], [1, paint(lit + 0.02)]))
    const h = mix(hinge, free, 0.86),
      m = (T + B) / 2
    bar(
      [
        [h, m - 15],
        [h, m + 15],
      ],
      4,
      0.5,
    )
  }
}

/** Clothes tumble behind the glass, half under water. */
function wash(t: number) {
  const X = 180,
    Y = 212,
    r = 108
  const shake = 1.1 * smooth((t - 0.8) / 0.5)
  ctx.save()
  ctx.translate(shake * sin(t * 31), shake * 0.5 * sin(t * 37))
  once('washer', () => {
    box(54, 350, 26, 12, paint(0.55), 2)
    box(280, 350, 26, 12, paint(0.55), 2)
    ctx.save()
    ctx.shadowColor = rgb(DARK, 0.2)
    ctx.shadowBlur = 14 * px
    ctx.shadowOffsetY = 5 * px
    box(36, 22, 288, 332, paint(0.06), 10)
    ctx.restore()
    box(
      36,
      22,
      288,
      332,
      across(36, 0, 324, 0, [0, glint()], [0.1, rgb(LIGHT, 0)], [0.82, rgb(DARK, 0)], [1, rgb(DARK, 0.16)]),
      10,
    )
    box(36, 71, 288, 1.5, paint(0.2))
    box(36, 72.5, 288, 1.5, glint())
    box(56, 38, 70, 20, paint(0.13), 3)
    box(56, 56, 70, 2, glint(), 1)
    const ball = (cx: number, cy: number, rad: number, ...stops: [number, string][]) => {
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, 2 * PI)
      ctx.fillStyle = across(cx - rad * 0.7, cy - rad * 0.7, cx + rad * 0.7, cy + rad * 0.7, ...stops)
      ctx.fill()
    }
    ctx.save()
    ctx.shadowColor = rgb(DARK, 0.3)
    ctx.shadowBlur = 5 * px
    ctx.shadowOffsetY = 2 * px
    ball(292, 47, 12, [0, paint(0.02)], [1, paint(0.24)])
    ctx.restore()
    ctx.save()
    ctx.shadowColor = rgb(DARK, 0.26)
    ctx.shadowBlur = 10 * px
    ctx.shadowOffsetY = 4 * px
    ball(X, Y, r + 19, [0, paint(0.03)], [0.5, paint(0.16)], [1, paint(0.34)])
    ctx.restore()
    ball(X, Y, r + 6, [0, paint(0.42)], [0.6, paint(0.2)], [1, paint(0.08)])
  })
  const dial = t * 1.1
  bar(
    [
      [292 + 3 * sin(dial), 47 - 3 * cos(dial)],
      [292 + 9 * sin(dial), 47 - 9 * cos(dial)],
    ],
    2.4,
    0.6,
  )
  ctx.save()
  ctx.beginPath()
  ctx.arc(X, Y, r, 0, 2 * PI)
  ctx.clip()
  box(X - r, Y - r, 2 * r, 2 * r, across(0, Y - r, 0, Y + r, [0, 'rgb(43 50 66)'], [1, 'rgb(74 86 110)']))
  const s = Math.max(0, t - 0.1),
    turned = 2 * (s - 0.5 * (1 - exp(-s / 0.5)))
  const load: [GarmentId, Dye, number][] = [
    ['jeans', 'denim', 0.8],
    ['tee', 'striped', 0.98],
    ['hoodie', 'marigold', 0.84],
    ['sock', 'cream', 0.8],
    ['tee', 'forest', 0.84],
  ]
  load.forEach(([id, dye, size], i) => {
    const a = turned + (i * 2 * PI) / 5 + 0.4,
      out = 53 + 9 * sin(t * 1.9 + i * 2),
      h = heightOf(id) / 2,
      drop = settle((s - i * 0.09) / 0.7)
    const tumble: Cloth = (x, y, k) => [
      x + 13 * sin(k * 3.4 - t * 2.6 + i * 1.7),
      y + 5 * sin(x / 17 + t * 2.2 + i),
    ]
    ctx.save()
    ctx.translate(X + cos(a) * out, Y + sin(a) * out - (1 - drop) * 190)
    ctx.rotate(a + i * 0.9)
    piece(id, dye, { x: 0, y: -h * size, size, cloth: tumble })
    ctx.restore()
  })
  const level = Y + mix(r, 30, smooth((t - 0.2) / 1.3)),
    wave = (x: number) => level + 5 * sin(x / 27 + t * 3) + 2.6 * sin(x / 13 - t * 2.1)
  const water = new Path2D()
  water.moveTo(X - r, wave(X - r))
  for (let x = X - r; x <= X + r; x += 6) water.lineTo(x, wave(x))
  const surface = new Path2D(water)
  water.lineTo(X + r, Y + r)
  water.lineTo(X - r, Y + r)
  ctx.fillStyle = across(0, level, 0, Y + r, [0, 'rgb(150 186 232 / .5)'], [1, 'rgb(64 104 190 / .68)'])
  ctx.fill(water)
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgb(235 244 255 / .85)'
  ctx.stroke(surface)
  // The glass bulges: darker at the rim, with a window's light on it.
  const rim = ctx.createRadialGradient(X, Y, r * 0.72, X, Y, r)
  rim.addColorStop(0, rgb(DARK, 0))
  rim.addColorStop(1, rgb(DARK, 0.42))
  ctx.fillStyle = rim
  ctx.fillRect(X - r, Y - r, 2 * r, 2 * r)
  crease(ctx, [arcCurve(X, Y, r * 0.84, PI * 1.06, PI * 1.42)], 13, LIGHT, 0.5)
  ctx.restore()
  ctx.restore()
}

/** Clothes run out along a line and lift in the wind. */
function clothesline(t: number) {
  const sag = (x: number) => 104 + 15 * (1 - ((x - 180) / 200) ** 2) + 1.5 * sin(t * 1.5)
  bar(
    Array.from({ length: 46 }, (_, i): [number, number] => [i * 8, sag(i * 8)]),
    2.6,
    0.5,
  )
  const e = settle((t - 0.1) / 1.5),
    slide = (1 - e) * 390
  const pegged: [...Hung, peg: number, drop: number][] = [
    ['tee', 'pink', 72, 1.06, 26, -4],
    ['jeans', 'denim', 160, 1.08, 21, 1],
    ['hoodie', 'tomato', 252, 1.06, 28, -5],
    ['sock', 'cream', 317, 0.8, 5, 0],
  ]
  pegged.forEach(([id, dye, x, size, peg, drop], i) => {
    const at = x + slide,
      blow = wind(t, 24, i * 1.3),
      drag = 52 * (1 - e)
    piece(id, dye, {
      x: at,
      y: sag(Math.min(at, 380)) + drop,
      size,
      cloth: (a, b, k) => {
        const [bx, by] = blow(a, b, k)
        return [bx + drag * k ** 1.3, by]
      },
    })
    for (const s of id === 'sock' ? [0] : [-1, 1]) {
      const p = at + s * peg,
        y = sag(Math.min(p, 380))
      ctx.save()
      ctx.shadowColor = rgb(DARK, 0.3)
      ctx.shadowBlur = 3 * px
      ctx.shadowOffsetY = px
      box(
        p - 2.4,
        y - 8,
        4.8,
        17,
        across(p - 2.4, 0, p + 2.4, 0, [0, 'rgb(232 205 164)'], [1, 'rgb(184 146 98)']),
        1.5,
      )
      ctx.restore()
    }
  })
  // The line has no visible end: it fades at both edges.
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = across(
    0,
    0,
    360,
    0,
    [0, rgb(DARK, 0)],
    [0.06, rgb(DARK)],
    [0.94, rgb(DARK)],
    [1, rgb(DARK, 0)],
  )
  ctx.fillRect(0, 0, 360, 380)
  ctx.globalCompositeOperation = 'source-over'
}

/** An outfit comes together piece by piece, then shifts its weight from foot to foot. */
function dressed(t: number) {
  const X = 180,
    move = smooth((t - 1.6) / 0.6),
    hip = 5 * move * sin((t - 1.6) * 3.6)
  const floor = ctx.createRadialGradient(0, 0, 0, 0, 0, 74)
  floor.addColorStop(0, rgb(DARK, 0.24))
  floor.addColorStop(1, rgb(DARK, 0))
  ctx.save()
  ctx.translate(X, 362)
  ctx.scale(1, 0.13)
  ctx.fillStyle = floor
  ctx.globalAlpha = smooth((t - 0.3) / 0.6)
  ctx.fillRect(-80, -80, 160, 160)
  ctx.restore()
  const put = (
    id: GarmentId,
    dye: Dye,
    x: number,
    y: number,
    size: number,
    start: number,
    fromX: number,
    fromY: number,
    sway: (k: number) => number,
    tilt = 0,
    side = 1,
  ) => {
    const s = t - start,
      e = settle(s / 0.85)
    if (s <= 0) return
    const air: Cloth = (a, b, k) => [
      a * (1 + 0.2 * (1 - e) * k) - fromX * 0.5 * (1 - e) * k + sway(k),
      b + (1 - e) * k * 8 * cos(a / 13),
    ]
    ctx.save()
    ctx.translate(x + fromX * (1 - e), y + fromY * (1 - e))
    ctx.rotate(tilt + fromX * 0.008 * (1 - e))
    ctx.scale(side, 1)
    piece(id, dye, { x: 0, y: 0, size, alpha: smooth(s / 0.2), cloth: air })
    ctx.restore()
  }
  const lift = (side: number) => 5 * move * Math.max(0, side * sin((t - 1.6) * 3.6))
  put('sneaker', 'white', X - 35, 319 - lift(1), 0.74, 0.5, -90, 0, () => 0, lift(1) * 0.03, -1)
  put('sneaker', 'white', X + 35, 319 - lift(-1), 0.74, 0.62, 90, 0, () => 0, -lift(-1) * 0.03)
  put('jeans', 'denim', X, 171, 0.975, 0.1, -70, -30, (k) => hip * (1 - k))
  put('hoodie', 'marigold', X, 66, 1.08, 0.32, 70, -40, (k) => hip * (0.4 + 0.6 * k))
  put('cap', 'forest', X + hip * 0.5, 33, 1, 0.85, 0, -26, () => 0, -hip * 0.012)
}

const SCENES = [closet, wash, clothesline, dressed]
export const SCENE_COUNT = SCENES.length

export function drawScene(canvas: HTMLCanvasElement, scene: number, seconds: number) {
  open(canvas)
  SCENES[scene](seconds)
}
/** Frees the pictures kept for drawing. */
export function putAway() {
  forgetLayers()
  forgetSprites()
}
