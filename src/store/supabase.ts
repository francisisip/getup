import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { HAS_CLOUD, SUPABASE_KEY, SUPABASE_URL } from '../config'
import type { Item, Store } from '../types'

export const supabase: SupabaseClient | null = HAS_CLOUD ? createClient(SUPABASE_URL!, SUPABASE_KEY!) : null

const BUCKET = 'closet'
const WEEK = 60 * 60 * 24 * 7
const CACHE = 'closet:urls'

/** Signed links are reused for six days, so the browser can cache pictures and Supabase sends less data. */
type Links = Record<string, { url: string; until: number }>
let links: Links = {}
try {
  links = JSON.parse(localStorage.getItem(CACHE) ?? '{}')
} catch {
  links = {}
}
const keepLinks = () => {
  const now = Date.now()
  links = Object.fromEntries(Object.entries(links).filter(([, v]) => v.until > now))
  try {
    localStorage.setItem(CACHE, JSON.stringify(links))
  } catch {
    /* The links are only a shortcut. */
  }
}
export const forgetLinks = () => {
  links = {}
  keepLinks()
}

const must = <T>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}

export function cloudStore(client: SupabaseClient, userId: string): Store {
  const files = client.storage.from(BUCKET)

  const upload = async (blob: Blob) => {
    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${userId}/${crypto.randomUUID()}.${ext}`
    must(await files.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }))
    return path
  }

  const store: Store = {
    async list() {
      const all: Item[] = []
      for (let from = 0; ; from += 1000) {
        const page = must<Item[]>(
          await client.from('items').select('*').order('created_at', { ascending: false }).order('id').range(from, from + 999),
        )
        all.push(...page)
        if (page.length < 1000) break
      }
      const now = Date.now()
      const need = all.map((i) => (i.picture === 'original' || !i.shown_path ? i.original_path : i.shown_path))
        .filter((p) => !(links[p]?.until > now))
      for (let i = 0; i < need.length; i += 200) {
        const { data } = await files.createSignedUrls(need.slice(i, i + 200), WEEK)
        for (const d of data ?? []) {
          if (d.path && d.signedUrl) links[d.path] = { url: d.signedUrl, until: now + (WEEK - 86400) * 1000 }
        }
      }
      keepLinks()
      return all
    },

    async create(details, images) {
      const original_path = await upload(images.original)
      let shown_path: string | null = null
      try {
        shown_path = images.shown ? await upload(images.shown) : null
        return must<Item>(
          await client.from('items').insert({ ...details, picture: images.picture, original_path, shown_path }).select().single(),
        )
      } catch (e) {
        await files.remove([original_path, ...(shown_path ? [shown_path] : [])])
        throw e
      }
    },

    async update(id, patch) {
      return must<Item>(await client.from('items').update(patch).eq('id', id).select().single())
    },

    async setPicture(item, picture, shown) {
      const shown_path = shown ? await upload(shown) : null
      const next = must<Item>(
        await client.from('items').update({ picture, shown_path }).eq('id', item.id).select().single(),
      )
      if (item.shown_path) await files.remove([item.shown_path])
      return next
    },

    async remove(item) {
      must(await client.from('items').delete().eq('id', item.id).select())
      await files.remove([item.original_path, ...(item.shown_path ? [item.shown_path] : [])])
    },

    async url(path) {
      const hit = links[path]
      if (hit && hit.until > Date.now()) return hit.url
      const { signedUrl } = must(await files.createSignedUrl(path, WEEK))
      links[path] = { url: signedUrl, until: Date.now() + (WEEK - 86400) * 1000 }
      keepLinks()
      return signedUrl
    },

    async blob(path) {
      return must<Blob>(await files.download(path))
    },
  }
  return store
}
