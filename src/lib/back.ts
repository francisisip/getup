/**
 * Lets the browser's Back button, and the swipe from the edge on iPhones, close the panel on top.
 * While any panel is open there is one extra entry in the history. Going back uses it up,
 * which closes the panel. Closing the panel by hand removes the entry again.
 */
const open: (() => void)[] = []
let ours = false

const guarded = () => Boolean((history.state as { panel?: boolean } | null)?.panel)
const guard = () => {
  try {
    if (!guarded()) history.pushState({ panel: true }, '')
  } catch {
    /* Some embedded previews don't allow it. The close button still works. */
  }
}

/** Registers a panel. Returns a function that removes it. */
export function closeOnBack(close: () => void) {
  open.push(close)
  guard()
  return () => {
    open.splice(open.indexOf(close), 1)
    // Waits a moment, since one panel often closes just as the next one opens. When two close
    // together, only the first may go back, or it would leave the page as well.
    setTimeout(() => {
      if (ours || open.length || !guarded()) return
      ours = true
      history.back()
    }, 50)
  }
}

if (typeof window !== 'undefined') {
  addEventListener('popstate', () => {
    if (ours) {
      ours = false
      return
    }
    const top = open.at(-1)
    if (!top) return
    top()
    // The panel may stay, for example to ask about unsaved changes.
    setTimeout(() => {
      if (open.length) guard()
    }, 50)
  })
}
