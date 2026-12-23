import { HAS_CLOUD } from '../config'
import { supabase } from '../store/supabase'
import type { Details } from '../types'
import { look, pixels, resize } from './image'

export const AI_ON = HAS_CLOUD

async function post(path: string, body: Blob, headers: Record<string, string> = {}) {
  const session = (await supabase!.auth.getSession()).data.session
  if (!session) throw new Error('Sign in again to use the AI.')
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': body.type, authorization: `Bearer ${session.access_token}`, ...headers },
    body,
  }).catch(() => { throw new Error('No connection. Check your internet and try again.') })
  if (!res.ok) {
    const e = await res.json().catch(() => null)
    throw new Error(e?.message ?? 'The AI did not answer. Try again in a minute.')
  }
  return res
}

/** Sends the cut-out piece on a contrasting plain backdrop. Cloudflare takes inputs under 512 px. */
export async function iron(piece: Blob): Promise<Blob> {
  const backdrop = look(await pixels(piece, 300)).light > 165 ? 'gray' : 'white'
  const small = await resize(piece, 508, 'image/jpeg', 0.95, backdrop === 'gray' ? '#8c8c90' : '#ffffff')
  const res = await post('/api/iron', small, { 'x-backdrop': backdrop })
  return res.blob()
}

export async function describe(photo: Blob): Promise<Partial<Details>> {
  const res = await post('/api/tag', await resize(photo, 768, 'image/jpeg', 0.8))
  return res.json()
}

export async function suggest(body: object): Promise<{ name: string; why: string; pieces: number[] }[]> {
  const res = await post('/api/style', new Blob([JSON.stringify(body)], { type: 'application/json' }))
  return (await res.json()).outfits
}
