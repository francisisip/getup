import { cloudflareReady, draw } from '../server/draw.js'
import { env, fail, gate, number, pictureType } from '../server/lib.js'
import { CATEGORY_IDS, type CategoryId } from '../shared/catalog.js'

export const maxDuration = 60

interface Piece {
  name: string
  category: CategoryId
}

const WORN: Record<CategoryId, string> = {
  hat: 'on the head',
  top: 'on the upper body',
  layer: 'worn open over the other clothes',
  dress: 'on the body',
  bottom: 'on the hips and legs',
  shoes: 'on the feet, both shoes',
  bag: 'hanging from one hand',
  accessory: 'worn where it belongs',
}
const NTH = ['first', 'second', 'third', 'fourth']

/** Reads which pieces each picture shows. Names are data, so they are trimmed and stripped of line breaks. */
export function readPlan(raw: unknown): Piece[][] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > 4) return null
  const plan = raw.map((group) =>
    (Array.isArray(group) ? group : []).slice(0, 6).flatMap((p) => {
      const category = CATEGORY_IDS.find((t) => t === p?.category)
      const name =
        typeof p?.name === 'string'
          ? p.name
              .replace(/[\s"]+/g, ' ')
              .trim()
              .slice(0, 80)
          : ''
      return category && name ? [{ name, category }] : []
    }),
  )
  return plan.every((g) => g.length) ? plan : null
}

export function prompt(plan: Piece[][]) {
  const all = plan.flat()
  const has = (t: CategoryId) => all.some((p) => p.category === t)
  const lines = plan.map((group, i) => {
    const items = group.map((p) => `"${p.name}" ${WORN[p.category]}`)
    return `From the ${NTH[i]} reference picture: ${items.join('; ')}.`
  })
  return [
    'Full-length studio photo of one plain store mannequin wearing a complete outfit. The mannequin is smooth matte light gray with a blank, featureless head: no face, no hair, no skin. It stands straight, facing the camera, arms relaxed at its sides.',
    ...lines,
    'Dress the mannequin in exactly these items. Keep the color, fabric, pattern, print, lettering, buttons, length and fit of each one the same as in its reference picture, at natural size on the body.',
    !has('bottom') && !has('dress')
      ? 'There are no trousers or skirt: leave the legs as bare gray mannequin.'
      : '',
    !has('top') && !has('dress') && !has('layer')
      ? 'There is no top: leave the upper body as bare gray mannequin.'
      : '',
    has('shoes') ? '' : 'There are no shoes: leave the feet as bare gray mannequin.',
    'Add no other clothes, jewelry, people, props or text. The whole mannequin is visible from the top of the head to the feet, centered, on a plain very light gray background with soft even light.',
  ]
    .filter(Boolean)
    .join('\n')
}

export async function POST(req: Request): Promise<Response> {
  if (!cloudflareReady()) return fail(503, 'The mannequin is not connected yet. See step 4 in SETUP.md.')
  if (!req.headers.get('authorization')) return fail(401, 'Sign in to use the AI.')
  const form = await req.formData().catch(() => null)
  const images = (form?.getAll('image') ?? []).filter((f): f is File => typeof f !== 'string')
  let plan: Piece[][] | null = null
  try {
    plan = readPlan(JSON.parse(String(form?.get('plan'))))
  } catch {
    /* refused below */
  }
  if (
    !plan ||
    plan.length !== images.length ||
    images.some((f) => f.type !== 'image/jpeg' || !f.size || f.size > 600_000)
  ) {
    return fail(400, 'That outfit could not be read. Try again.')
  }
  const heads = await Promise.all(images.map(async (f) => new Uint8Array(await f.slice(0, 12).arrayBuffer())))
  if (heads.some((h) => pictureType(h) !== 'image/jpeg')) return fail(415, 'Send JPEG pictures.')
  const refusal = await gate(req, 'model', number('DAILY_MANNEQUIN_LIMIT', 15))
  if (refusal) return refusal
  return draw(
    { prompt: prompt(plan), images, width: 768, height: 1024, model: env('MANNEQUIN_MODEL') },
    {
      slow: 'The mannequin took too long. Try again.',
      usedUp: "Today's free AI pictures are used up. They come back tomorrow.",
      failed: 'The mannequin did not work this time. Try again.',
    },
  )
}
