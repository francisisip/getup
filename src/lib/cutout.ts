import { IS_PREVIEW } from '../config'
import { bounds, clearBackdrop, pixels, sweep, trim, type Pixels } from './image'

/**
 * Background removal with two methods. The smart one downloads a model (about 45 MB,
 * once) and copes with busy backgrounds. The simple one needs a plain background.
 */
const BUSY = 'closet:cutout-busy'
const SIMPLE = 'closet:cutout-simple'
const read = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k: string, v: string | null) => {
  try {
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)
  } catch {
    /* optional */
  }
}

// If the page died in the middle of the smart method, this phone ran out of memory. Stay simple.
if (read(BUSY)) {
  write(BUSY, null)
  write(SIMPLE, '1')
}

export const smartCutout = {
  get on() {
    return !IS_PREVIEW && read(SIMPLE) !== '1'
  },
  set(on: boolean) {
    write(SIMPLE, on ? null : '1')
  },
}

let worker: Worker | null = null
let count = 0
let line: Promise<unknown> = Promise.resolve()

function smart(blob: Blob, onProgress?: (share: number) => void): Promise<Blob> {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' })
    const w = worker
    const id = ++count
    let timer = 0
    const done = (fn: () => void, broken = false) => {
      clearTimeout(timer)
      w.removeEventListener('message', hear)
      w.removeEventListener('error', fail)
      write(BUSY, null)
      if (broken) {
        w.terminate()
        worker = null
      }
      fn()
    }
    const wait = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => done(() => reject(new Error('timeout')), true), 60_000)
    }
    const fail = () => done(() => reject(new Error('worker')), true)
    const hear = (e: MessageEvent) => {
      if (e.data.id !== id) return
      if (e.data.progress !== undefined) {
        wait()
        onProgress?.(e.data.progress)
        return
      }
      if (e.data.out) done(() => resolve(e.data.out))
      else done(() => reject(new Error(e.data.error)), true)
    }
    w.addEventListener('message', hear)
    w.addEventListener('error', fail)
    write(BUSY, '1')
    wait()
    w.postMessage({ id, blob })
  })
}

/** Where the surface is one plain color, also drop whatever matches it, unless that would eat into the clothes. */
function refine(smartOne: Pixels, raw: Pixels): Pixels {
  const swept = sweep(smartOne)
  const plain = clearBackdrop(raw)
  if (plain.even < 0.95 || plain.width !== swept.width || plain.height !== swept.height) return swept
  const both = new Uint8ClampedArray(swept.data)
  for (let i = 3; i < both.length; i += 4) both[i] = Math.min(both[i], plain.data[i])
  const joined = sweep({ ...swept, data: both })
  return bounds(joined).share > bounds(swept).share * 0.85 ? joined : swept
}

export interface Cutout {
  blob: Blob
  simple: boolean
}

/** One picture at a time, to keep memory low on phones. `ironed` pictures already have a plain, contrasting backdrop. */
export function cutout(
  blob: Blob,
  { onProgress, ironed = false }: { onProgress?: (share: number) => void; ironed?: boolean } = {},
): Promise<Cutout> {
  const job = line.then(async (): Promise<Cutout> => {
    const raw = await pixels(blob)
    // A picture that is already cut out (iPhone's "copy subject") only needs trimming.
    if (blob.type === 'image/png' && bounds(raw).share < 0.95) return { blob: await trim(raw), simple: false }
    const plain = clearBackdrop(raw, { holes: ironed })
    const share = bounds(plain).share
    const usable = share > 0.02 && share < 0.97
    if (ironed && usable && plain.even > 0.97) return { blob: await trim(sweep(plain)), simple: false }
    if (smartCutout.on) {
      try {
        const p = refine(await pixels(await smart(blob, onProgress)), raw)
        if (bounds(p).share > 0.02) return { blob: await trim(p), simple: false }
      } catch {
        /* fall through to the simple method */
      }
    }
    if (!usable) throw new Error('The background could not be separated.')
    return { blob: await trim(sweep(plain)), simple: true }
  })
  line = job.catch(() => {})
  return job
}

// Closing the tab on purpose is not a crash.
addEventListener('pagehide', () => write(BUSY, null))
