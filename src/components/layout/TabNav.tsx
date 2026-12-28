import { Link, useLocation } from 'react-router-dom'
import { MoreMenu } from './MoreMenu'

const tabs = [
  { to: '/', label: 'Today' },
  { to: '/history', label: 'History' },
  { to: '/charts', label: 'Charts' },
  { to: '/reminders', label: 'Reminders' },
]

/** Fixed along the bottom on phones, across the top on wider screens. */
export function TabNav() {
  const { pathname } = useLocation()
  const current = pathname.startsWith('/log/') ? '/' : pathname

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] desk:static desk:border-b desk:border-t-0 desk:pb-0">
      <div className="mx-auto flex max-w-[640px] items-center px-5 desk:max-w-[1160px] desk:px-7">
        <nav aria-label="Pages" className="flex flex-1 justify-between desk:justify-start desk:gap-8">
          {tabs.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              aria-current={current === to ? 'page' : undefined}
              className="flex h-14 items-center text-[15px] text-muted aria-[current=page]:font-bold aria-[current=page]:text-ink desk:text-base"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden desk:block"><MoreMenu /></div>
      </div>
    </div>
  )
}
