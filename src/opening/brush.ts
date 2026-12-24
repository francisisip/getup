/** Drawing tools for the opening animations: colors, soft shading and simple solid shapes. */

export type RGB = readonly [number, number, number]
/** x0 y0, two control points, x3 y3 */
export type Curve = [number, number, number, number, number, number, number, number]
type Stop = [at: number, color: string]
type Pen = CanvasRenderingContext2D

/** The page being drawn on. A scene is 360 wide and 380 high, and `px` is how many pixels one unit covers. */
export let ctx: Pen
export let px = 1
/** The colorway's ground and ink. */
let tone: { ground: RGB; ink: RGB; night: boolean }

/** Reads `#ffffff`, or `#fff`, which is what the build shortens it to. */
export function hex(color: string) {
  const digits = color.trim().slice(1)
  const pairs = digits.length === 3 ? [...digits].map((d) => d + d) : digits.match(/../g)!
  return pairs.map((pair) => parseInt(pair, 16)) as unknown as RGB
}
export function open(canvas: HTMLCanvasElement) {
  const scale = Math.min(3, devicePixelRatio || 1)
  const width = Math.max(1, Math.round(canvas.clientWidth * scale))
  const height = Math.round((width * 380) / 360)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  px = width / 360
  const css = getComputedStyle(canvas)
  const ground = hex(css.getPropertyValue('--ground'))
  const ink = hex(css.getPropertyValue('--ink'))
  tone = { ground, ink, night: ground[0] < ink[0] }
  ctx = canvas.getContext('2d')!
  ctx.setTransform(px, 0, 0, px, 0, 0)
  ctx.clearRect(0, 0, 360, 380)
  ctx.lineJoin = ctx.lineCap = 'round'
}
/** Draws somewhere else for a moment. */
export function drawOn(other: Pen, draw: () => void) {
  const page = ctx
  ctx = other
  draw()
  ctx = page
}

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const { sin, cos, exp, PI } = Math
/** Quick at first, goes a touch too far, then rests. */
export const settle = (x: number) => (x <= 0 ? 0 : 1 - exp(-5.2 * x) * cos(4.4 * x))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k

export const rgb = (c: readonly number[], a = 1) => `rgb(${c.map(Math.round).join(' ')} / ${a})`
export const toward = (a: RGB, b: RGB, k: number) => a.map((v, i) => mix(v, b[i], k)) as unknown as RGB
export const DARK: RGB = [18, 22, 40]
export const LIGHT: RGB = [255, 253, 248]
/** Furniture is made of the colorway: the ground with some ink in it. */
export const paint = (ink: number) => rgb(toward(tone.ground, tone.ink, ink))
/** Light catching an edge, which is fainter on dark furniture. */
export const glint = () => rgb(LIGHT, tone.night ? 0.06 : 0.7)

export const pathOf = (stroke: Curve[], closed = false) => {
  const p = new Path2D()
  stroke.forEach((c, i) => {
    if (!i) p.moveTo(c[0], c[1])
    p.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7])
  })
  if (closed) p.closePath()
  return p
}
/** Many thin layers of a wide stroke make a soft edge. Safari has no blur filter for canvas. */
export function soft(c: Pen, path: Path2D, width: number, color: RGB, alpha: number, layers = 14) {
  c.strokeStyle = rgb(color, 1 - (1 - alpha) ** (1 / layers))
  for (let i = 1; i <= layers; i++) {
    c.lineWidth = width * (i / layers) ** 1.35
    c.stroke(path)
  }
}
/** A fold: soft like the above, widest in the middle and gone at both ends. */
export function crease(c: Pen, stroke: Curve[], width: number, color: RGB, alpha: number, layers = 9) {
  const pts = stroke.flatMap(([x0, y0, x1, y1, x2, y2, x3, y3], n) =>
    Array.from({ length: 11 }, (_, i) => {
      const u = i / 10,
        v = 1 - u,
        at = (a: number, b: number, d: number, e: number) =>
          v ** 3 * a + 3 * v * v * u * b + 3 * v * u * u * d + u ** 3 * e
      return [at(x0, x1, x2, x3), at(y0, y1, y2, y3), (n + u) / stroke.length]
    }),
  )
  c.fillStyle = rgb(color, 1 - (1 - alpha) ** (1 / layers))
  for (let l = 1; l <= layers; l++) {
    const edge: [number, number][][] = [[], []]
    pts.forEach(([x, y, u], i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy) || 1
      const w = (width / 2) * (l / layers) * sin(PI * mix(0.04, 0.96, u)) ** 0.8
      edge[0].push([x - (dy / len) * w, y + (dx / len) * w])
      edge[1].unshift([x + (dy / len) * w, y - (dx / len) * w])
    })
    c.beginPath()
    edge.flat().forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.fill()
  }
}

const layers = new Map<string, HTMLCanvasElement>()
/** Draws something that never changes once, then reuses the picture. */
export function once(name: string, make: () => void) {
  const key = name + px + tone.ground
  if (!layers.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = ctx.canvas.width
    canvas.height = ctx.canvas.height
    const pen = canvas.getContext('2d')!
    pen.scale(px, px)
    pen.lineCap = pen.lineJoin = 'round'
    drawOn(pen, make)
    layers.set(key, canvas)
  }
  ctx.drawImage(layers.get(key)!, 0, 0, 360, 380)
}
export const forgetLayers = () => layers.clear()
export function box(x: number, y: number, w: number, h: number, fill: string | CanvasGradient, radius = 0) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.fillStyle = fill
  ctx.fill()
}
export function across(x0: number, y0: number, x1: number, y1: number, ...stops: Stop[]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach(([at, c]) => g.addColorStop(at, c))
  return g
}
/** A round bar, such as the rail or the washing line. */
export function bar(points: [number, number][], width: number, dark = 0.5) {
  const p = new Path2D()
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  ctx.lineWidth = width
  ctx.strokeStyle = paint(dark)
  ctx.stroke(p)
  ctx.save()
  ctx.translate(0, -width * 0.2)
  ctx.lineWidth = width * 0.3
  ctx.strokeStyle = rgb(LIGHT, 0.55)
  ctx.stroke(p)
  ctx.restore()
}
export const arcCurve = (x: number, y: number, r: number, a: number, b: number): Curve => {
  const q = (4 / 3) * Math.tan((b - a) / 4) * r
  return [
    x + r * cos(a),
    y + r * sin(a),
    x + r * cos(a) - q * sin(a),
    y + r * sin(a) + q * cos(a),
    x + r * cos(b) + q * sin(b),
    y + r * sin(b) - q * cos(b),
    x + r * cos(b),
    y + r * sin(b),
  ]
}
