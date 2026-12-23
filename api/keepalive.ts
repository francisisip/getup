import { createHash, timingSafeEqual } from 'node:crypto'
import { env, fail } from '../server/lib.js'

const digest = (s: string) => createHash('sha256').update(s).digest()

/** Vercel calls this once a day (see vercel.json) so the free Supabase project stays awake. */
export async function GET(req: Request): Promise<Response> {
  const secret = env('CRON_SECRET')
  if (!secret || !timingSafeEqual(digest(req.headers.get('authorization') ?? ''), digest(`Bearer ${secret}`)))
    return fail(401, 'Not allowed.')
  const url = env('VITE_SUPABASE_URL')
  const key = env('VITE_SUPABASE_KEY')
  if (!url || !key) return fail(503, 'Supabase is not connected yet.')
  const res = await fetch(`${url}/rest/v1/rpc/heartbeat`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: '{}',
  }).catch(() => null)
  return res?.ok ? Response.json({ ok: true }) : fail(502, 'Supabase did not answer.')
}
