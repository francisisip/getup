/** Picture helpers that run in the browser. */

export interface Pixels {
  data: Uint8ClampedArray
  width: number
  height: number
}

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

const toBlob = (c: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('This picture could not be processed.'))),
      type,
      quality,
    ),
  )

export async function load(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } catch {
    throw new Error('This file could not be opened as a picture. Try a JPEG or PNG.')
  } finally {
    // The decoded image stays usable after its link is released.
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
}

/** Shrinks a picture so its longest side is at most `max`, on an optional plain backdrop. */
export async function resize(
  blob: Blob,
  max: number,
  type = 'image/jpeg',
  quality = 0.86,
  backdrop?: string,
) {
  const img = await load(blob)
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
  const c = canvasOf(img.naturalWidth * k, img.naturalHeight * k)
  const x = c.getContext('2d')!
  if (backdrop || type === 'image/jpeg') {
    x.fillStyle = backdrop ?? '#fff'
    x.fillRect(0, 0, c.width, c.height)
  }
  x.imageSmoothingQuality = 'high'
  x.drawImage(img, 0, 0, c.width, c.height)
  return toBlob(c, type, quality)
}

export async function pixels(blob: Blob, max = 1100): Promise<Pixels> {
  const img = await load(blob)
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
  const c = canvasOf(img.naturalWidth * k, img.naturalHeight * k)
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(img, 0, 0, c.width, c.height)
  return x.getImageData(0, 0, c.width, c.height)
}

/** Places several pieces side by side in one square picture. */
export async function sheetOf(blobs: Blob[], size: number): Promise<Blob> {
  const c = canvasOf(size, size)
  const x = c.getContext('2d')!
  x.fillStyle = '#c9c9ce'
  x.fillRect(0, 0, size, size)
  x.imageSmoothingQuality = 'high'
  const across = Math.ceil(Math.sqrt(blobs.length))
  const down = Math.ceil(blobs.length / across)
  const [w, h] = [size / across, size / down]
  for (const [i, blob] of blobs.entries()) {
    const img = await load(blob)
    const k = Math.min((w * 0.9) / img.naturalWidth, (h * 0.9) / img.naturalHeight)
    const [iw, ih] = [img.naturalWidth * k, img.naturalHeight * k]
    x.drawImage(img, (i % across) * w + (w - iw) / 2, Math.floor(i / across) * h + (h - ih) / 2, iw, ih)
  }
  return toBlob(c, 'image/jpeg', 0.95)
}

/** The box around everything that isn't see-through, and how much of the picture it fills. */
export function bounds({ data, width, height }: Pixels) {
  let x0 = width,
    y0 = height,
    x1 = -1,
    y1 = -1,
    solid = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 24) continue
      solid++
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return { x0, y0, x1, y1, share: solid / (width * height) }
}

/** Crops the see-through edges so every piece lines up in the closet. */
export async function trim(p: Pixels, max = 900): Promise<Blob> {
  const b = bounds(p)
  if (b.share < 0.01) throw new Error('No clothing was found in this picture.')
  const full = canvasOf(p.width, p.height)
  full
    .getContext('2d')!
    .putImageData(new ImageData(p.data as Uint8ClampedArray<ArrayBuffer>, p.width, p.height), 0, 0)
  const w = b.x1 - b.x0 + 1
  const h = b.y1 - b.y0 + 1
  const k = Math.min(1, max / Math.max(w, h))
  const c = canvasOf(w * k, h * k)
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.drawImage(full, b.x0, b.y0, w, h, 0, 0, c.width, c.height)
  return toBlob(c, 'image/png')
}

/**
 * Simple background removal for photos on a plain surface: clears everything
 * connected to the edges that matches the edge color. No downloads needed.
 */
export function clearBackdrop(p: Pixels, { tolerance = 34, holes = false } = {}): Pixels & { even: number } {
  const { width: w, height: h } = p
  const d = new Uint8ClampedArray(p.data)
  const edge: number[] = []
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x)
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1)
  const mid = (ch: number) => edge.map((i) => d[i * 4 + ch]).sort((a, b) => a - b)[edge.length >> 1]
  const base = [mid(0), mid(1), mid(2)]
  const far = (i: number) => Math.hypot(d[i * 4] - base[0], d[i * 4 + 1] - base[1], d[i * 4 + 2] - base[2])
  const step = (i: number, j: number) =>
    Math.hypot(d[i * 4] - d[j * 4], d[i * 4 + 1] - d[j * 4 + 1], d[i * 4 + 2] - d[j * 4 + 2])

  /** Share of the picture's edge that really is one plain color. */
  const even = edge.filter((i) => far(i) < tolerance).length / edge.length

  const gone = new Uint8Array(w * h)
  const queue: number[] = []
  for (const i of edge)
    if (!gone[i] && far(i) < tolerance * 1.6) {
      gone[i] = 1
      queue.push(i)
    }
  while (queue.length) {
    const i = queue.pop()!
    const x = i % w
    const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]
    for (const j of next) {
      if (j < 0 || j >= w * h || gone[j]) continue
      const f = far(j)
      // Soft shadows drift slowly from the backdrop color, garment edges jump.
      if (f < tolerance || (f < tolerance * 2 && step(i, j) < 5)) {
        gone[j] = 1
        queue.push(j)
      }
    }
  }
  if (holes) {
    // Backdrop seen through a bag handle or a bent sleeve, which the edges can't reach.
    const seen = new Uint8Array(w * h)
    for (let s = 0; s < w * h; s++) {
      if (gone[s] || seen[s] || far(s) > tolerance * 0.5) continue
      const area = [s]
      seen[s] = 1
      for (let k = 0; k < area.length; k++) {
        const i = area[k],
          x = i % w
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (j >= 0 && j < w * h && !seen[j] && !gone[j] && far(j) < tolerance * 0.7) {
            seen[j] = 1
            area.push(j)
          }
        }
      }
      if (area.length > w * h * 0.004)
        area.forEach((i) => {
          gone[i] = 1
        })
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (gone[i]) {
      d[i * 4 + 3] = 0
      continue
    }
    const x = i % w
    let open = 0
    if (x > 0 && gone[i - 1]) open++
    if (x < w - 1 && gone[i + 1]) open++
    if (i >= w && gone[i - w]) open++
    if (i < w * (h - 1) && gone[i + w]) open++
    if (open) d[i * 4 + 3] = Math.min(d[i * 4 + 3], 255 - open * 60)
  }
  return { data: d, width: w, height: h, even }
}

/** Removes faint haze and stray specks, keeping every part at least a tenth the size of the largest. */
export function sweep(p: Pixels): Pixels {
  const { width: w, height: h } = p
  const d = new Uint8ClampedArray(p.data)
  for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, (d[i] - 70) * 1.7))
  const part = new Int32Array(w * h)
  const sizes = [0]
  const stack: number[] = []
  for (let s = 0; s < w * h; s++) {
    if (part[s] || !d[s * 4 + 3]) continue
    const id = sizes.length
    let n = 0
    part[s] = id
    stack.push(s)
    while (stack.length) {
      const i = stack.pop()!,
        x = i % w
      n++
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && !part[j] && d[j * 4 + 3]) {
          part[j] = id
          stack.push(j)
        }
      }
    }
    sizes.push(n)
  }
  const least = Math.max(...sizes) / 10
  for (let i = 0; i < w * h; i++) if (part[i] && sizes[part[i]] < least) d[i * 4 + 3] = 0
  return { data: d, width: w, height: h }
}

const NAMES: [string, number, number, number][] = [
  ['Black', 24, 24, 27],
  ['Gray', 130, 130, 132],
  ['White', 243, 243, 240],
  ['Cream', 235, 222, 196],
  ['Beige', 205, 182, 145],
  ['Brown', 105, 70, 45],
  ['Navy', 30, 40, 78],
  ['Blue', 60, 105, 185],
  ['Light blue', 160, 195, 225],
  ['Green', 55, 120, 70],
  ['Olive', 98, 98, 55],
  ['Yellow', 235, 200, 70],
  ['Orange', 230, 125, 45],
  ['Red', 190, 35, 45],
  ['Burgundy', 95, 25, 42],
  ['Pink', 235, 165, 185],
  ['Purple', 115, 70, 150],
]

/** Main color and brightness of the solid part of a cut-out. */
export function look(p: Pixels) {
  const votes = new Map<string, number>()
  let light = 0,
    n = 0
  for (let i = 0; i < p.data.length; i += 4 * 7) {
    if (p.data[i + 3] < 200) continue
    const [r, g, b] = [p.data[i], p.data[i + 1], p.data[i + 2]]
    light += 0.2126 * r + 0.7152 * g + 0.0722 * b
    n++
    let best = '',
      dist = Infinity
    for (const [name, R, G, B] of NAMES) {
      const e = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2
      if (e < dist) {
        dist = e
        best = name
      }
    }
    votes.set(best, (votes.get(best) ?? 0) + 1)
  }
  const color = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
  return { color, light: n ? light / n : 128 }
}

/** Saves see-through pictures as WebP, about a fifth of the PNG size. Safari can't do this itself. */
export async function compact(blob: Blob): Promise<Blob> {
  if (blob.type !== 'image/png') return blob
  try {
    const { encode } = await import('@jsquash/webp')
    const p = await pixels(blob)
    const out = new Blob([await encode(p as ImageData, { quality: 86, alpha_quality: 95 })], {
      type: 'image/webp',
    })
    return out.size > 0 && out.size < blob.size ? out : blob
  } catch {
    return blob
  }
}
