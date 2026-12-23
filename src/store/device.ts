import type { Item, Store } from '../types'

/** Saves to this browser only. Used until Supabase is connected, and for the preview. */
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('closet', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('items', { keyPath: 'id' })
      req.result.createObjectStore('files')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

/** Safari has trouble storing Blobs in IndexedDB, so files are kept as bytes. */
interface Saved { type: string; bytes: ArrayBuffer }

export async function deviceStore(): Promise<Store> {
  // A blocked database (private tabs, some previews) falls back to memory.
  const db = await open().catch(() => null)
  const memory = { items: new Map<string, unknown>(), files: new Map<string, unknown>() }

  const run = <T>(name: 'items' | 'files', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest) =>
    new Promise<T>((resolve, reject) => {
      const tx = db!.transaction(name, mode)
      const req = fn(tx.objectStore(name))
      tx.oncomplete = () => resolve(req.result as T)
      tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('This browser could not save the change.'))
    })
  const put = async (name: 'items' | 'files', key: string, value: unknown) => {
    if (!db) memory[name].set(key, value)
    else await run(name, 'readwrite', (s) => (name === 'items' ? s.put(value) : s.put(value, key)))
  }
  const get = async <T>(name: 'items' | 'files', key: string) =>
    (db ? await run<T | undefined>(name, 'readonly', (s) => s.get(key)) : (memory[name].get(key) as T | undefined))
  const del = async (name: 'items' | 'files', key: string) => {
    if (!db) memory[name].delete(key)
    else await run(name, 'readwrite', (s) => s.delete(key))
  }

  const saveFile = async (blob: Blob) => {
    const path = crypto.randomUUID()
    await put('files', path, { type: blob.type, bytes: await blob.arrayBuffer() } satisfies Saved)
    return path
  }
  const urls = new Map<string, string>()

  const store: Store = {
    async list() {
      const all = db ? await run<Item[]>('items', 'readonly', (s) => s.getAll()) : ([...memory.items.values()] as Item[])
      return all.sort((a, b) => b.created_at.localeCompare(a.created_at))
    },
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
