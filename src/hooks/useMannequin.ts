import { useEffect, useRef, useState } from 'react'
import { useBlobUrl, useStore } from '../components/Pic'
import { dress } from '../lib/ai'
import { keyOf } from '../lib/stylist'
import type { Item, Outfit } from '../types'

/** The outfit's mannequin picture: the saved one, or a new one while it is being made. */
export function useMannequin(outfit: Outfit, pieces: Item[], onSaved: (o: Outfit) => void) {
  const store = useStore()
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState('')
  /** A picture that was made but could not be saved, so it isn't lost right away. */
  const [unsaved, setUnsaved] = useState<Blob>()
  const [saved, setSaved] = useState<string>()
  const unsavedUrl = useBlobUrl(unsaved)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  useEffect(() => {
    let on = true
    setSaved(undefined)
    if (outfit.model_path) {
      store.url(outfit.model_path).then(
        (u) => on && setSaved(u),
        () => on && setTrouble('The mannequin picture did not load.'),
      )
    }
    return () => {
      on = false
    }
  }, [store, outfit.model_path])

  const key = keyOf(pieces)
  const make = async () => {
    setBusy(true)
    setTrouble('')
    try {
      const picture = await dress(pieces, store)
      if (live.current) setUnsaved(picture)
      onSaved(await store.setModel(outfit, picture, key))
      if (live.current) setUnsaved(undefined)
    } catch (e) {
      if (live.current) setTrouble(e instanceof Error ? e.message : 'The mannequin did not work. Try again.')
    } finally {
      if (live.current) setBusy(false)
    }
  }
  return {
    url: unsavedUrl ?? saved,
    busy,
    trouble,
    make,
    /** The outfit changed after its picture was made. */
    old: !unsaved && !!outfit.model_path && outfit.model_key !== key,
    picture: async () => unsaved ?? (outfit.model_path ? await store.blob(outfit.model_path) : undefined),
  }
}
