import { useSyncExternalStore } from 'react'

/** Matches the `desk` breakpoint in index.css. */
const query = () => window.matchMedia?.('(min-width: 900px)')

const subscribe = (onChange: () => void) => {
  const q = query()
  q?.addEventListener('change', onChange)
  return () => q?.removeEventListener('change', onChange)
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches ?? false)
}
