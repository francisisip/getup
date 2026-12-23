import { createContext, useContext, useEffect, useState } from 'react'
import { pathOf, type Item, type Store } from '../types'

export const StoreContext = createContext<Store | null>(null)
export const useStore = () => useContext(StoreContext)!

/** A piece's picture, loaded through whichever store is in use. */
export function Pic({ item, alt = '' }: { item: Item; alt?: string }) {
  const store = useStore()
  const path = pathOf(item)
  const [src, setSrc] = useState<string>()
  const [bad, setBad] = useState(false)
  useEffect(() => {
    let live = true
    setBad(false)
    store.url(path).then(
      (u) => live && setSrc(u),
      () => live && setBad(true),
    )
    return () => {
      live = false
    }
  }, [store, path])
  if (bad) return <span className="pic-missing">Picture didn't load</span>
  return src ? (
    <img
      src={src}
      alt={alt}
      className={item.picture === 'original' ? 'photo' : ''}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setBad(true)}
    />
  ) : (
    <span className="pic-wait" />
  )
}

/** Keeps an object URL alive for as long as the blob is on screen. */
export function useBlobUrl(blob?: Blob | null) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) {
      setUrl(undefined)
      return
    }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}
