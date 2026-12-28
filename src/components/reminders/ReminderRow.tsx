import { useEffect, useRef, type ReactNode } from 'react'
import { formatTime } from '../../lib/dates'
import { Switch } from '../ui/Switch'

interface ReminderRowProps {
  name: string
  /** Shown after the name, such as a dose. */
  detail?: string
  time: string
  enabled: boolean
  switchDisabled: boolean
  editDisabled?: boolean
  open: boolean
  onToggleOpen: () => void
  onSwitch: (enabled: boolean) => void
  /** The form, shown while open. */
  children: ReactNode
}

export function ReminderRow({
  name, detail, time, enabled, switchDisabled, editDisabled, open, onToggleOpen, onSwitch, children,
}: ReminderRowProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const shownTime = formatTime(time)

  // Closing the form removes the focused button, so keyboard users return to the row.
  const wasOpen = useRef(open)
  useEffect(() => {
    if (wasOpen.current && !open && document.activeElement === document.body) buttonRef.current?.focus()
    wasOpen.current = open
  }, [open])

  return (
    <div className="border-b border-line">
      <div className={`flex items-center gap-3 ${enabled ? '' : 'text-muted'}`}>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-label={`${shownTime} ${[name, detail].filter(Boolean).join(', ')}`}
          disabled={editDisabled}
          onClick={onToggleOpen}
          className="min-h-[68px] min-w-0 flex-1 py-2 text-left"
        >
          <span className="tnum block text-[22px] font-semibold leading-tight">{shownTime}</span>
          <span className="block break-words">{[name, detail].filter(Boolean).join(', ')}</span>
        </button>
        <Switch label={`${name} at ${shownTime}`} checked={enabled} disabled={switchDisabled} onChange={onSwitch} />
      </div>
      {open && children}
    </div>
  )
}
