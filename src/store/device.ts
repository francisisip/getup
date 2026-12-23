import type { Item, Outfit, Pass, Store, Wear } from '../types'

/** Saves to this browser only. Used until Supabase is connected, and for the preview. */
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('closet', 3)
    req.onupgradeneeded = () => {
      const has = req.result.objectStoreNames
      for (const name of ['items', 'outfits', 'wears', 'passes'])
        if (!has.contains(name)) req.result.createObjectStore(name, { keyPath: 'id' })
      if (!has.contains('files')) req.result.createObjectStore('files')
    }
    req.onblocked = () => reject(new Error('Close other tabs with this app open.'))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

/** Safari has trouble storing Blobs in IndexedDB, so files are kept as bytes. */
type Table = 'items' | 'files' | 'outfits' | 'wears' | 'passes'
interface Saved {
  type: string
  bytes: ArrayBuffer
}

export async function deviceStore(): Promise<Store> {
  // A blocked database (private tabs, some previews) falls back to memory.
  const db = await open().catch(() => null)
  const memory: Record<Table, Map<string, unknown>> = {
    items: new Map(),
    files: new Map(),
    outfits: new Map(),
    wears: new Map(),
    passes: new Map(),
  }

  const run = <T>(name: Table, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest) =>
    new Promise<T>((resolve, reject) => {
      const tx = db!.transaction(name, mode)
      const req = fn(tx.objectStore(name))
      tx.oncomplete = () => resolve(req.result as T)
      tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('This browser could not save the change.'))
    })
  const put = async (name: Table, key: string, value: unknown) => {
    if (!db) memory[name].set(key, value)
    else await run(name, 'readwrite', (s) => (name === 'files' ? s.put(value, key) : s.put(value)))
  }
  const get = async <T>(name: Table, key: string) =>
    db
      ? await run<T | undefined>(name, 'readonly', (s) => s.get(key))
      : (memory[name].get(key) as T | undefined)
  const del = async (name: Table, key: string) => {
    if (!db) memory[name].delete(key)
    else await run(name, 'readwrite', (s) => s.delete(key))
  }

  const saveFile = async (blob: Blob) => {
    const path = crypto.randomUUID()
    await put('files', path, { type: blob.type, bytes: await blob.arrayBuffer() } satisfies Saved)
    return path
  }
  const urls = new Map<string, string>()
  const everything = async <T extends { created_at: string }>(name: Table) => {
    const all = db ? await run<T[]>(name, 'readonly', (s) => s.getAll()) : ([...memory[name].values()] as T[])
    return all.sort((a, b) => b.created_at.localeCompare(a.created_at))
  }
  const stamp = () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() })

  const store: Store = {
    outfits: () => everything<Outfit>('outfits'),
    async saveOutfit(draft, id) {
      const old = id ? await get<Outfit>('outfits', id) : undefined
      const next: Outfit = { ...(old ?? stamp()), ...draft }
      await put('outfits', next.id, next)
      return next
    },
    async removeOutfit(o) {
      await del('outfits', o.id)
      if (o.model_path) await del('files', o.model_path)
    },
    async setModel(o, picture, key) {
      const next = { ...o, model_path: await saveFile(picture), model_key: key }
      await put('outfits', o.id, next)
      if (o.model_path) await del('files', o.model_path)
      return next
    },
    wears: () => everything<Wear>('wears'),
    async addWear(draft) {
      const next: Wear = { ...stamp(), ...draft }
      await put('wears', next.id, next)
      return next
    },
    removeWear: (id) => del('wears', id),
    passes: async () => (await everything<Pass>('passes')).slice(0, 20),
    async addPass(item_ids, reason) {
      const next: Pass = { ...stamp(), item_ids, reason }
      await put('passes', next.id, next)
      return next
    },

    list: () => everything<Item>('items'),
    async create(details, images) {
      const item: Item = {
        ...details,
        id: crypto.randomUUID(),
        in_laundry: false,
        picture: images.picture,
        original_path: await saveFile(images.original),
        shown_path: images.shown ? await saveFile(images.shown) : null,
        created_at: new Date().toISOString(),
      }
      await put('items', item.id, item)
      return item
    },
    async update(id, patch) {
      const old = await get<Item>('items', id)
      if (!old) throw new Error('That piece is no longer in your closet.')
      const next = { ...old, ...patch }
      await put('items', id, next)
      return next
    },
    async setPicture(item, picture, shown) {
      const next = { ...item, picture, shown_path: shown ? await saveFile(shown) : null }
      await put('items', item.id, next)
      if (item.shown_path) await del('files', item.shown_path)
      return next
    },
    async remove(item) {
      await del('items', item.id)
      await del('files', item.original_path)
      if (item.shown_path) await del('files', item.shown_path)
    },
    async url(path) {
      if (!urls.has(path)) urls.set(path, URL.createObjectURL(await store.blob(path)))
      return urls.get(path)!
    },
    async blob(path) {
      const f = await get<Saved>('files', path)
      if (!f) throw new Error('That picture is missing from this browser.')
      return new Blob([f.bytes], { type: f.type })
    },
  }
  return store
}
