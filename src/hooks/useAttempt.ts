import { useCallback, useState } from 'react'

/** Runs something that can fail, keeping track of whether it is busy and what went wrong. */
export function useAttempt(prefix = "That didn't work.") {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const attempt = useCallback(
    async (fn: () => Promise<void>) => {
      setBusy(true)
      setError('')
      try {
        await fn()
      } catch (e) {
        setError(`${prefix} ${e instanceof Error ? e.message : ''}`.trim())
      } finally {
        setBusy(false)
      }
    },
    [prefix],
  )
  return { busy, error, setError, attempt }
}
