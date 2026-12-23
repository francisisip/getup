import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Closet } from './components/Closet'
import { StoreContext } from './components/Pic'
import { SignIn } from './components/SignIn'
import { HAS_CLOUD, IS_PREVIEW } from './config'
import { deviceStore } from './store/device'
import { cloudStore, supabase } from './store/supabase'
import type { Item, Store } from './types'

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(HAS_CLOUD ? undefined : null)
  const [device, setDevice] = useState<Store | null>(null)
  const [items, setItems] = useState<Item[]>()
  const [error, setError] = useState('')
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (!HAS_CLOUD) void deviceStore().then(setDevice) }, [])

  const store = useMemo(() => (HAS_CLOUD ? (userId ? cloudStore(supabase!, userId) : null) : device), [userId, device])
  const refresh = useCallback(async () => {
    if (!store) return
    setError('')
    try {
      let all = await store.list()
      if (IS_PREVIEW && !all.length) {
        await (await import('./preview/samples')).addSamples(store)
        all = await store.list()
      }
      setItems(all)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown problem')
    }
  }, [store])
  useEffect(() => { setItems(undefined); void refresh() }, [refresh])

  if (HAS_CLOUD && session === null) return <SignIn />
  if (error) return (
    <main className="signin"><h1>Your closet didn't open</h1><p>{error}</p><button className="button hot" onClick={() => void refresh()}>Try again</button></main>
  )
  if (!store || !items) return <main className="loading" role="status">Opening your closet…</main>
  return (
    <StoreContext.Provider value={store}>
      <Closet items={items} setItems={(fn) => setItems((all) => fn(all ?? []))} email={session?.user.email} />
    </StoreContext.Provider>
  )
}
