import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { TabNav } from './TabNav'

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-[100dvh] pb-[calc(3.5rem+env(safe-area-inset-bottom))] desk:pb-0">
      {/* Keeps the phone's clock readable when a page scrolls up behind it. */}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-ground" />
      <TabNav />
      <main className="mx-auto max-w-[640px] pt-[env(safe-area-inset-top)] desk:max-w-[1160px]">{children}</main>
    </div>
  )
}
