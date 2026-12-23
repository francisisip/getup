import { env, fail } from './lib.js'

export const cloudflareReady = () => Boolean(env('CLOUDFLARE_ACCOUNT_ID') && env('CLOUDFLARE_API_TOKEN'))

/** Sends pictures and a prompt to Cloudflare's image model, and returns the new picture. */
export async function draw(
  {
    prompt,
    images,
    width,
    height,
    model,
  }: { prompt: string; images: Blob[]; width: number; height: number; model?: string },
  say: { slow: string; usedUp: string; failed: string },
): Promise<Response> {
  const form = new FormData()
  form.append('prompt', prompt)
  images.forEach((image, i) => form.append(`input_image_${i}`, image, `piece${i}.jpg`))
  form.append('width', String(width))
  form.append('height', String(height))
  form.append('seed', String(Math.floor(Math.random() * 1e9)))

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${env('CLOUDFLARE_ACCOUNT_ID')}/ai/run/${model ?? '@cf/black-forest-labs/flux-2-klein-4b'}`,
    {
      method: 'POST',
      headers: { authorization: `Bearer ${env('CLOUDFLARE_API_TOKEN')}` },
      body: form,
      signal: AbortSignal.timeout(55_000),
    },
  ).catch(() => null)
  if (!res) return fail(504, say.slow)

  const text = await res.text()
  let out: { result?: { image?: string }; errors?: { code?: number; message?: string }[] } = {}
  try {
    out = JSON.parse(text)
  } catch {
    /* handled below */
  }
  const picture = out.result?.image
  if (!res.ok || !picture) {
    const e = out.errors?.[0]
    console.error('Cloudflare', res.status, e?.code, e?.message ?? text.slice(0, 300))
    if (res.status === 429 || e?.code === 4006 || /neurons/i.test(e?.message ?? ''))
      return fail(429, say.usedUp)
    if (res.status === 401 || res.status === 403)
      return fail(502, 'Cloudflare rejected the key. Check CLOUDFLARE_API_TOKEN in Vercel.')
    return fail(502, say.failed)
  }
  const bytes = Buffer.from(picture, 'base64')
  const type = bytes[0] === 0x89 ? 'image/png' : bytes[0] === 0x52 ? 'image/webp' : 'image/jpeg'
  return new Response(bytes, { headers: { 'content-type': type, 'cache-control': 'no-store' } })
}
