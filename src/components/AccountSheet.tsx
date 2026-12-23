import { useState, type FormEvent } from 'react'
import { HAS_CLOUD, IS_PREVIEW } from '../config'
import { useAttempt } from '../hooks/useAttempt'
import { COLORWAYS, savedColorway, wearColorway } from '../lib/colorway'
import { smartCutout } from '../lib/cutout'
import { supabase } from '../store/supabase'
import { Switch } from './Controls'
import { Sheet } from './Sheet'

export function AccountSheet({
  email,
  count,
  onClose,
}: {
  email?: string
  count: number
  onClose: () => void
}) {
  const [smart, setSmart] = useState(smartCutout.on)
  const [colorway, setColorway] = useState(savedColorway)
  return (
    <Sheet title="Account" onClose={onClose}>
      <div>
        {HAS_CLOUD && <p>{email}</p>}
        <p className="hint">
          {count} {count === 1 ? 'piece' : 'pieces'} in your closet.
          {!HAS_CLOUD && ' Pieces you add here stay in this browser.'}
        </p>
      </div>
      <fieldset>
        <legend>Colorway</legend>
        <div className="colorways">
          {COLORWAYS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={colorway === c.id}
              onClick={() => {
                wearColorway(c.id)
                setColorway(c.id)
              }}
            >
              <span className="swatch" data-colorway={c.id}>
                <i />
                <i />
              </span>
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>
      {!IS_PREVIEW && (
        <Switch
          checked={smart}
          onChange={(on) => {
            smartCutout.set(on)
            setSmart(on)
          }}
        >
          Smart background removal
          <small>
            Turn this off if the page reloads by itself when you add a photo. Plain backgrounds will still be
            removed.
          </small>
        </Switch>
      )}
      {HAS_CLOUD && (
        <>
          <PasswordForm email={email!} />
          <button type="button" className="button plain" onClick={() => void supabase!.auth.signOut()}>
            Sign out
          </button>
        </>
      )}
    </Sheet>
  )
}

function PasswordForm({ email }: { email: string }) {
  const { busy, error, attempt } = useAttempt('')
  const [done, setDone] = useState(false)
  const change = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    setDone(false)
    void attempt(async () => {
      // Asked again, so someone who picks up an unlocked phone cannot take over the account.
      const check = await supabase!.auth.signInWithPassword({ email, password: String(f.get('current')) })
      if (check.error) {
        throw new Error(
          /invalid/i.test(check.error.message) ? "The current password isn't right." : check.error.message,
        )
      }
      const { error } = await supabase!.auth.updateUser({ password: String(f.get('next')) })
      if (error) throw new Error(error.message)
      form.reset()
      setDone(true)
    })
  }
  return (
    <form className="stack" onSubmit={change}>
      <div className="field">
        <label htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          name="current"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="next-password">New password</label>
        <input
          id="next-password"
          name="next"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
        />
      </div>
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
      {done && <p role="status">Password changed.</p>}
      <button className="button plain" disabled={busy}>
        {busy ? 'Changing…' : 'Change password'}
      </button>
    </form>
  )
}
