import type { FormEvent } from 'react'
import { APP_NAME } from '../config'
import { useAttempt } from '../hooks/useAttempt'
import { supabase } from '../store/supabase'

export function SignIn() {
  const { busy, error, attempt } = useAttempt('')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    void attempt(async () => {
      const { error } = await supabase!.auth.signInWithPassword({
        email: String(f.get('email')).trim(),
        password: String(f.get('password')),
      })
      if (!error) return
      throw new Error(/invalid/i.test(error.message) ? "That email and password don't match." : error.message)
    })
  }
  return (
    <main className="sign-in">
      <h1 className="wordmark">{APP_NAME}</h1>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="hint">New here? Ask the person who runs this closet to add you.</p>
      </form>
    </main>
  )
}
