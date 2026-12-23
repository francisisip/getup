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
  const account = env('CLOUDFLARE_ACCOUNT_ID')
  const token = env('CLOUDFLARE_API_TOKEN')
  if (!account || !token) return fail(503, 'AI ironing is not connected yet. See step 4 in SETUP.md.')

  const image = await admit(req, 'iron', number('DAILY_IRON_LIMIT', 30))
  if (image instanceof Response) return image

  const backdrop = req.headers.get('x-backdrop') === 'gray' ? 'gray' : 'white'
  const form = new FormData()
  form.append('prompt', prompt(backdrop))
  form.append('input_image_0', new Blob([image as Uint8Array<ArrayBuffer>], { type: req.headers.get('content-type')! }), 'piece.jpg')
  form.append('width', '1024')
  form.append('height', '1024')
  form.append('seed', String(Math.floor(Math.random() * 1e9)))

  const model = env('IRON_MODEL') ?? '@cf/black-forest-labs/flux-2-klein-4b'
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
    signal: AbortSignal.timeout(55_000),
  }).catch(() => null)
  if (!res) return fail(504, 'Ironing took too long. Try again.')

  const text = await res.text()
  let out: { result?: { image?: string }; errors?: { code?: number; message?: string }[] } = {}
  try { out = JSON.parse(text) } catch { /* handled below */ }
  const picture = out.result?.image
  if (!res.ok || !picture) {
    const e = out.errors?.[0]
    console.error('Cloudflare', res.status, e?.code, e?.message ?? text.slice(0, 300))
    if (res.status === 429 || e?.code === 4006 || /neurons/i.test(e?.message ?? '')) {
      return fail(429, 'The free ironing allowance is used up for today. Save it as it is and iron it tomorrow.')
    }
    if (res.status === 401 || res.status === 403) return fail(502, 'Cloudflare rejected the key. Check CLOUDFLARE_API_TOKEN in Vercel.')
    return fail(502, 'Ironing did not work this time. Try again.')
  }
  const bytes = Buffer.from(picture, 'base64')
  const type = bytes[0] === 0x89 ? 'image/png' : bytes[0] === 0x52 ? 'image/webp' : 'image/jpeg'
  return new Response(bytes, { headers: { 'content-type': type, 'cache-control': 'no-store' } })
}
