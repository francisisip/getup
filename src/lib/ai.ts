import { HAS_CLOUD } from '../config'
import { supabase } from '../store/supabase'
import { pathOf, type Details, type Item, type Store } from '../types'
import { look, pixels, resize, sheetOf } from './image'
import { groups } from './mannequin'

export const AI_ON = HAS_CLOUD

async function post(path: string, body: Blob | FormData, headers: Record<string, string> = {}) {
  const session = (await supabase!.auth.getSession()).data.session
  if (!session) throw new Error('Sign in again to use the AI.')
  const res = await fetch(path, {
    method: 'POST',
    // The browser writes the type itself for forms, since it includes a separator.
    headers: {
      ...(body instanceof Blob ? { 'content-type': body.type } : {}),
      authorization: `Bearer ${session.access_token}`,
      ...headers,
    },
    body,
  }).catch(() => {
    throw new Error('No connection. Check your internet and try again.')
  })
  if (!res.ok) {
    const e = await res.json().catch(() => null)
    throw new Error(e?.message ?? 'The AI did not answer. Try again in a minute.')
  }
  return res
}

/** Puts a piece on a contrasting plain backdrop. Cloudflare takes inputs under 512 px. */
async function onPlain(piece: Blob) {
  const backdrop = look(await pixels(piece, 300)).light > 165 ? 'gray' : 'white'
  return {
    backdrop,
    small: await resize(piece, 508, 'image/jpeg', 0.95, backdrop === 'gray' ? '#8c8c90' : '#ffffff'),
  }
}

export async function iron(piece: Blob): Promise<Blob> {
  const { backdrop, small } = await onPlain(piece)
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

/** Dresses a mannequin in the outfit. Up to four pictures are sent, so small pieces share one. */
export async function dress(items: Item[], store: Store): Promise<Blob> {
  const plan = groups(items)
  const form = new FormData()
  form.append('plan', JSON.stringify(plan.map((g) => g.map(({ name, category }) => ({ name, category })))))
  for (const group of plan) {
    const pictures = await Promise.all(group.map((i) => store.blob(pathOf(i))))
    form.append(
      'image',
      pictures.length === 1 ? (await onPlain(pictures[0])).small : await sheetOf(pictures, 508),
      'piece.jpg',
    )
  }
  const res = await post('/api/mannequin', form)
  return resize(await res.blob(), 1024, 'image/jpeg', 0.88)
}
