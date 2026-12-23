/** Shared by the server functions. Keys stay here and never reach the browser. */
export const env = (name: string) => process.env[name]?.trim() || undefined

export const fail = (status: number, message: string) => Response.json({ message }, { status })

const MAX_BYTES = 3_000_000

/** Reads the picture, checks who is asking, and counts it against their daily limit. */
export async function admit(req: Request, kind: 'iron' | 'tag', limit: number): Promise<Uint8Array | Response> {
  const url = env('VITE_SUPABASE_URL')
  const key = env('VITE_SUPABASE_KEY')
  if (!url || !key) return fail(503, 'Supabase is not connected yet. See step 2 in SETUP.md.')

  const auth = req.headers.get('authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return fail(401, 'Sign in to use the AI.')
  if (!/^image\/(jpeg|png|webp)$/.test(req.headers.get('content-type') ?? '')) return fail(415, 'Send a JPEG, PNG or WebP picture.')
  const image = new Uint8Array(await req.arrayBuffer())
  if (!image.length || image.length > MAX_BYTES) return fail(413, 'This picture is too large to send.')

  // Supabase checks the sign-in and does the counting in one step.
  const res = await fetch(`${url}/rest/v1/rpc/use_ai`, {
    method: 'POST',
    headers: { apikey: key, authorization: auth, 'content-type': 'application/json' },
    body: JSON.stringify({ p_kind: kind, p_limit: limit }),
  }).catch(() => null)
  if (!res) return fail(502, 'The database did not answer. Try again in a minute.')
  if (res.status === 401 || res.status === 403) return fail(401, 'Sign in again to use the AI.')
  if (!res.ok) return fail(502, 'The AI counter is missing. Run supabase/schema.sql again.')
  if ((await res.json()) !== true) {
    return fail(429, `You have used today's ${limit} AI ${kind === 'iron' ? 'ironings' : 'descriptions'}. More tomorrow.`)
  }
  return image
}

export const number = (name: string, fallback: number) => {
  const n = Number(env(name))
  return Number.isFinite(n) && n > 0 ? n : fallback
}
