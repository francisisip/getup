/** Shared by the server functions. Keys stay here and never reach the browser. */
export const env = (name: string) => process.env[name]?.trim() || undefined

export const fail = (status: number, message: string) => Response.json({ message }, { status })

const MAX_BYTES = 3_000_000

/** Reads the first bytes of a picture, since the type a browser claims can be anything. */
export function pictureType(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const starts = (bytes: number[], at = 0) => bytes.every((x, i) => b[at + i] === x)
  if (starts([0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (starts([0x89, 0x50, 0x4e, 0x47])) return 'image/png'
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp'
  return null
}

const WORDS = {
  iron: 'ironings',
  tag: 'descriptions',
  style: 'stylist requests',
  model: 'mannequin pictures',
}

/** Checks who is asking and counts it against their daily limit. Returns a refusal, or null to go ahead. */
export async function gate(req: Request, kind: keyof typeof WORDS, limit: number): Promise<Response | null> {
  const url = env('VITE_SUPABASE_URL')
  const key = env('VITE_SUPABASE_KEY')
  if (!url || !key) return fail(503, 'Supabase is not connected yet. See step 2 in SETUP.md.')
  const auth = req.headers.get('authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return fail(401, 'Sign in to use the AI.')

  // Supabase checks the sign-in and does the counting in one step.
  const res = await fetch(`${url}/rest/v1/rpc/use_ai`, {
    method: 'POST',
    headers: { apikey: key, authorization: auth, 'content-type': 'application/json' },
    body: JSON.stringify({ p_kind: kind, p_limit: limit }),
  }).catch(() => null)
  if (!res) return fail(502, 'The database did not answer. Try again in a minute.')
  if (res.status === 401 || res.status === 403) return fail(401, 'Sign in again to use the AI.')
  if (!res.ok)
    return fail(
      502,
      `The database needs an update. Run supabase/${kind === 'style' || kind === 'model' ? 'stylist' : 'schema'}.sql in Supabase's SQL Editor.`,
    )
  if ((await res.json()) !== true)
    return fail(429, `You have used today's ${limit} ${WORDS[kind]}. More tomorrow.`)
  return null
}

/** The same check for requests that carry a picture. Returns the picture. */
export async function admit(
  req: Request,
  kind: 'iron' | 'tag',
  limit: number,
): Promise<Uint8Array | Response> {
  if (!req.headers.get('authorization')) return fail(401, 'Sign in to use the AI.')
  if (Number(req.headers.get('content-length')) > MAX_BYTES)
    return fail(413, 'This picture is too large to send.')
  const image = new Uint8Array(await req.arrayBuffer())
  if (image.length > MAX_BYTES) return fail(413, 'This picture is too large to send.')
  if (!pictureType(image)) return fail(415, 'Send a JPEG, PNG or WebP picture.')
  return (await gate(req, kind, limit)) ?? image
}

export const number = (name: string, fallback: number) => {
  const n = Number(env(name))
  return Number.isFinite(n) && n > 0 ? n : fallback
}
