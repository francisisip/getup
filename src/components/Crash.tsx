import { Component, type ReactNode } from 'react'

/** Shows a way back instead of an empty page if the app breaks. Saved clothes are not affected. */
export class Crash extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="notice">
        <h1>Something went wrong</h1>
        <p>Everything you saved is still there. Reload to carry on.</p>
        <button type="button" className="button" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    )
  }
}
