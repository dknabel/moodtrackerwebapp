import { Component, type ReactNode } from 'react'
import { btnPrimary, pageTitle } from '../lib/styles'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[100dvh] max-w-[440px] flex-col items-start justify-center gap-3 px-5">
          <h1 className={pageTitle}>Something went wrong</h1>
          <p className="text-muted">Your data is safe. Try reloading the app.</p>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className={btnPrimary}
          >
            Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
