import { useState, type FormEvent } from 'react'
import { APP_NAME } from '../config'
import { supabase } from '../store/supabase'

export function SignIn() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const { error } = await supabase!.auth.signInWithPassword({
      email: String(f.get('email')).trim(),
      password: String(f.get('password')),
    })
    setBusy(false)
    if (error)
      setError(/invalid/i.test(error.message) ? "That email and password don't match." : error.message)
  }
  return (
    <main className="signin">
      <h1>{APP_NAME}</h1>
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
        <button className="button hot" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="hint">New here? Ask the person who runs this closet to add you.</p>
      </form>
    </main>
  )
}
