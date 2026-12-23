import { useState, type FormEvent } from 'react'
import { HAS_CLOUD, IS_PREVIEW } from '../config'
import { smartCutout } from '../lib/cutout'
import { forgetLinks, supabase } from '../store/supabase'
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
  const [note, setNote] = useState('')
  const change = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const { error } = await supabase!.auth.updateUser({
      password: String(new FormData(form).get('password')),
    })
    setNote(error ? error.message : 'Password changed.')
    if (!error) form.reset()
  }
  return (
    <Sheet title="Account" onClose={onClose}>
      <p>
        {HAS_CLOUD ? (
          <>
            Signed in as <strong>{email}</strong>.
          </>
        ) : IS_PREVIEW ? (
          'This is a preview. Pieces you add stay in this browser.'
        ) : (
          'Not connected yet. Pieces you add stay in this browser.'
        )}{' '}
        {count} {count === 1 ? 'piece' : 'pieces'} in your closet.
      </p>
      {!IS_PREVIEW && (
        <label className="switch">
          <input
            type="checkbox"
            checked={smart}
            onChange={(e) => {
              smartCutout.set(e.target.checked)
              setSmart(e.target.checked)
            }}
          />
          <span>
            Smart background removal
            <small>
              Turn this off if the page reloads by itself when you add a photo. Plain backgrounds will still
              be removed.
            </small>
          </span>
        </label>
      )}
      {HAS_CLOUD && (
        <>
          <form className="password" onSubmit={change}>
            <div className="field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                name="password"
                type="password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </div>
            <button className="button light">Change password</button>
          </form>
          {note && <p role="status">{note}</p>}
          <button
            type="button"
            className="button dark"
            onClick={() => {
              forgetLinks()
              void supabase!.auth.signOut()
            }}
          >
            Sign out
          </button>
        </>
      )}
    </Sheet>
  )
}
