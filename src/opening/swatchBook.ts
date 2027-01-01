import { CREAM, invent, type Cloth, type Look } from './cloth'

/*
 * The opening screen: fabric swatches slide over one another while the name, cut from cloth, turns over
 * letter by letter. Everything is a function of the seconds since it began, apart from the random fabrics.
 */
type Pen = CanvasRenderingContext2D
const { cos, PI, min, max, floor, abs, round } = Math
const FONT = "'Jost Variable', Futura, sans-serif"
/** Seconds each swatch stays. The second one lies still when the screen's 2.6 seconds are over. */
const BEAT = 1.6

const clamp = (x: number) => min(1, max(0, x))
/** Grows a little too far, then settles. */
const settle = (x: number) => {
  const left = clamp(x) - 1
  return 1 + 2.4 * left ** 3 + 1.4 * left ** 2
}
/** Eases in and out. */
const glide = (x: number) => (clamp(x) < 0.5 ? 4 * clamp(x) ** 3 : 1 - (2 - 2 * clamp(x)) ** 3 / 2)

/** Waits for the name's heavy weight, but not long: on a slow connection it changes when the font arrives. */
export const fontReady = () =>
  Promise.race([document.fonts.load(`800 20px ${FONT}`), new Promise((done) => setTimeout(done, 600))])

/** Swatches with pinked edges are laid over one another. */
function drawSwatches(c: Pen, w: number, h: number, u: number, now: Look, next: Look, k: number) {
  c.fillStyle = now.swatch(c, u * 1.35)
  c.fillRect(0, 0, w, h)
  if (k <= 0) return
  const { side } = next
  const [across, along] = side % 2 ? [w, h] : [h, w]
  const teeth = 13 * u
  const edge = across / 2 - (across + 40 * u) * k
  c.save()
  c.translate(w / 2, h / 2)
  c.rotate((side * PI) / 2)
  c.beginPath()
  c.moveTo(-along / 2 - teeth, across / 2 + 60 * u)
  for (let x = -along / 2 - teeth, i = 1; x <= along / 2 + teeth * 2; x += teeth, i++) {
    c.lineTo(x, edge + (i % 2) * teeth)
  }
  c.lineTo(along / 2 + teeth * 2, across / 2 + 60 * u)
  c.closePath()
  c.shadowColor = 'rgb(0 0 0 / .45)'
  c.shadowBlur = 26 * u * devicePixelRatio
  c.fillStyle = '#fff'
  c.fill()
  c.shadowColor = 'transparent'
  c.clip()
  c.rotate((-side * PI) / 2)
  c.fillStyle = next.swatch(c, u * 1.35)
  c.fillRect(-w, -h, w * 2, h * 2)
  c.restore()
}

/**
 * The name, cut from cloth. The letters are always dark and their edge is always cream, so dark parts of
 * a swatch stop at the edge and light parts stop at the letter.
 */
function drawName(c: Pen, w: number, h: number, u: number, now: Look, next: Look, s: number, age: number) {
  const size = min(w / 2.5, h / 4)
  const gap = size * 0.02
  const rows = ['get', 'up']
  // The first line's baseline, with both lines centred on the screen.
  const top = h / 2 - size * 0.17
  c.font = `800 ${size}px ${FONT}`
  const letters: { a: string; x: number; y: number; wide: number; tall: number; cloth: Cloth }[] = []
  rows.forEach((row, r) => {
    const widths = [...row].map((a) => c.measureText(a).width + gap)
    let x = (w - widths.reduce((a, b) => a + b)) / 2
    ;[...row].forEach((a, j) => {
      const i = letters.length
      // "get" goes first, then "up", both when they arrive and when they turn over.
      const wait = r * 0.4 + j * 0.07
      const here = settle((age - 0.1 - wait) / 0.45)
      const k = glide((s - 0.1 - wait * 0.7) / 0.42)
      letters.push({
        a,
        x: x + widths[j] / 2,
        y: top + r * size * 0.86,
        wide: here * max(0.02, abs(cos(k * PI))),
        tall: here,
        cloth: (k < 0.5 ? now : next).letters[i],
      })
      x += widths[j]
    })
  })
  const each = (draw: (letter: (typeof letters)[number]) => void) => {
    for (const letter of letters) {
      if (!letter.tall) continue
      c.save()
      c.translate(letter.x, letter.y)
      c.scale(letter.wide, letter.tall)
      draw(letter)
      c.restore()
    }
  }
  c.textAlign = 'center'
  c.lineJoin = c.lineCap = 'round'
  // Edges first for all letters, so that no edge covers its neighbour.
  c.strokeStyle = CREAM
  c.lineWidth = size * 0.07
  c.shadowColor = 'rgb(0 0 0 / .5)'
  c.shadowBlur = 16 * u * devicePixelRatio
  c.shadowOffsetY = 6 * u * devicePixelRatio
  each((l) => c.strokeText(l.a, 0, 0))
  c.shadowColor = 'transparent'
  each((l) => c.strokeText(l.a, 0, 0))
  each((l) => {
    c.fillStyle = l.cloth(c, size / 230)
    c.fillText(l.a, 0, 0)
  })
}

/** Returns what draws the screen as it is some seconds after it began. */
export function openSwatchBook(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  let beat = 0
  let now = invent()
  let next = invent(now)

  return (age: number) => {
    const scale = min(2, devicePixelRatio || 1)
    const [w, h] = [canvas.clientWidth, canvas.clientHeight]
    const [wide, high] = [round(w * scale), round(h * scale)]
    if (canvas.width !== wide || canvas.height !== high) {
      canvas.width = wide
      canvas.height = high
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    const t = max(0, age - 0.6)
    while (beat < floor(t / BEAT)) {
      beat++
      now = next
      next = invent(now)
    }
    // Each swatch lies still for a moment before the next one comes.
    const s = max(0, t - beat * BEAT - 0.5)
    const u = min(w / 390, h / 700)
    drawSwatches(c, w, h, u, now, next, glide(s / 0.7))
    drawName(c, w, h, u, now, next, s, age)
  }
}
