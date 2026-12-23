import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { HAS_CLOUD, SUPABASE_KEY, SUPABASE_URL } from '../config'
import type { Item, Outfit, Pass, Store, Wear } from '../types'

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

/** Thrown when a table or column the app needs has not been added yet. */
export class NeedsUpdate extends Error {}

const must = <T>(r: { data: T | null; error: { message: string; code?: string } | null }): T => {
  if (r.error?.code === 'PGRST205' || r.error?.code === '42P01' || r.error?.code === 'PGRST204')
    throw new NeedsUpdate(r.error.message)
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

  /** Supabase returns at most 1,000 rows at a time. */
  const everything = async <T>(table: string, newest: string) => {
    const all: T[] = []
    for (let from = 0; ; from += 1000) {
      const page = must<T[]>(
        await client
          .from(table)
          .select('*')
          .order(newest, { ascending: false })
          .order('id')
          .range(from, from + 999),
      )
      all.push(...page)
      if (page.length < 1000) return all
    }
  }

  const store: Store = {
    outfits: () => everything<Outfit>('outfits', 'created_at'),
    async saveOutfit(draft, id) {
      const row = { name: draft.name, occasions: draft.occasions, pieces: draft.pieces }
      const table = client.from('outfits')
      return must<Outfit>(await (id ? table.update(row).eq('id', id) : table.insert(row)).select().single())
    },
    async removeOutfit(o) {
      must(await client.from('outfits').delete().eq('id', o.id).select())
      if (o.model_path) await files.remove([o.model_path])
    },
    async setModel(o, picture, key) {
      const model_path = await upload(picture)
      try {
        const next = must<Outfit>(
          await client
            .from('outfits')
            .update({ model_path, model_key: key })
            .eq('id', o.id)
            .select()
            .single(),
        )
        if (o.model_path) await files.remove([o.model_path])
        return next
      } catch (e) {
        await files.remove([model_path])
        if (e instanceof NeedsUpdate)
          throw new Error("Run supabase/mannequin.sql in Supabase's SQL Editor to keep mannequin pictures.")
        throw e
      }
    },
    wears: () => everything<Wear>('wears', 'day'),
    async addWear(draft) {
      return must<Wear>(await client.from('wears').insert(draft).select().single())
    },
    async removeWear(id) {
      must(await client.from('wears').delete().eq('id', id).select())
    },

    async passes() {
      return must<Pass[]>(
        await client.from('passes').select('*').order('created_at', { ascending: false }).limit(20),
      )
    },
    async addPass(item_ids, reason) {
      return must<Pass>(await client.from('passes').insert({ item_ids, reason }).select().single())
    },

    async list() {
      const all = await everything<Item>('items', 'created_at')
      const now = Date.now()
      const need = all
        .map((i) => (i.picture === 'original' || !i.shown_path ? i.original_path : i.shown_path))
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
          await client
            .from('items')
            .insert({ ...details, picture: images.picture, original_path, shown_path })
            .select()
            .single(),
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
