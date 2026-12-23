import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState } from 'react'
import { Home } from './components/Home'
import { StoreContext } from './components/Pic'
import { SignIn } from './components/SignIn'
import { HAS_CLOUD } from './config'
import { useCloset } from './hooks/useCloset'
import { deviceStore } from './store/device'
import { cloudStore, forgetLinks, supabase } from './store/supabase'
import type { Store } from './types'

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(HAS_CLOUD ? undefined : null)
  const [device, setDevice] = useState<Store | null>(null)
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // However the session ended, links to private photos shouldn't stay on this device.
      if (event === 'SIGNED_OUT') forgetLinks()
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!HAS_CLOUD) void deviceStore().then(setDevice)
  }, [])

  const store = useMemo(
    () => (HAS_CLOUD ? (userId ? cloudStore(supabase!, userId) : null) : device),
    [userId, device],
  )
  const closet = useCloset(store)

  if (HAS_CLOUD && session === null) return <SignIn />
  if (closet.error) {
    return (
      <main className="notice">
        <h1>Your closet didn't open</h1>
        <p>{closet.error}</p>
        <button type="button" className="button" onClick={() => void closet.reload()}>
          Try again
        </button>
      </main>
    )
  }
  if (!store || !closet.items) {
    return (
      <main className="notice" role="status">
        Opening your closet…
      </main>
    )
  }
  return (
    <StoreContext.Provider value={store}>
      <Home closet={{ ...closet, items: closet.items }} email={session?.user.email} />
    </StoreContext.Provider>
  )
}
