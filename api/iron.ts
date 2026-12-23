import { cloudflareReady, draw } from '../server/draw.js'
import { admit, env, fail, number } from '../server/lib.js'

export const maxDuration = 60

const BACKDROPS: Record<string, string> = { white: 'pure white #FFFFFF', gray: 'medium gray #8C8C90' }

export const prompt = (backdrop: string) =>
  `Edit this photo of one clothing item so it looks freshly steamed and neatly pressed for an online shop. ` +
  `Smooth out the wrinkles, creases and fold lines. Straighten it into a tidy, symmetrical front view with the whole item visible and centered. ` +
  `Keep the same item: identical color, fabric, texture, pattern, print, logo, lettering, buttons, pockets, seams, length and shape. ` +
  `Do not add, remove or restyle anything. No person, no mannequin, no hanger, no props. ` +
  `Plain solid ${BACKDROPS[backdrop]} background, soft even light, no shadow.`

export async function POST(req: Request): Promise<Response> {
  if (!cloudflareReady()) return fail(503, 'AI ironing is not connected yet. See step 4 in SETUP.md.')

  const image = await admit(req, 'iron', number('DAILY_IRON_LIMIT', 30))
  if (image instanceof Response) return image

  const backdrop = req.headers.get('x-backdrop') === 'gray' ? 'gray' : 'white'
  const photo = new Blob([image as Uint8Array<ArrayBuffer>], { type: req.headers.get('content-type')! })
  return draw(
    { prompt: prompt(backdrop), images: [photo], width: 1024, height: 1024, model: env('IRON_MODEL') },
    {
      slow: 'Ironing took too long. Try again.',
      usedUp: 'The free ironing allowance is used up for today. Save it as it is and iron it tomorrow.',
      failed: 'Ironing did not work this time. Try again.',
    },
  )
}
