import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { supabase } from '../../lib/supabase'

export type EditScreen = 'fields' | 'meds'

const itemClass = 'flex min-h-12 w-full items-center px-4 text-left text-base text-ink hover:bg-ground'

export function MoreMenu() {
  const { isDark, toggle } = useTheme()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // The edit screens live on Today, which holds the answers they affect.
  const edit = (screen: EditScreen) =>
    navigate(pathname.startsWith('/log/') ? pathname : '/', { state: { edit: screen } })

  const items = [
    { label: 'Edit what you track', action: () => edit('fields') },
    { label: 'Edit medications', action: () => edit('meds') },
    { label: isDark ? 'Switch to light' : 'Switch to dark', action: toggle },
    { label: 'Sign out', action: () => { void supabase.auth.signOut() } },
  ]

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="min-h-11 text-base"
      >
        More
      </button>
      {open && (
        <ul className="absolute right-0 top-full z-40 w-56 overflow-hidden rounded-md border border-line bg-panel py-1">
          {items.map(({ label, action }) => (
            <li key={label}>
              <button type="button" className={itemClass} onClick={() => { setOpen(false); action() }}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
