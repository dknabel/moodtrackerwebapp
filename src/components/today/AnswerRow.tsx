import { useEffect, useId, useRef, type ReactNode } from 'react'

interface AnswerRowProps {
  label: string
  /** Empty when nothing has been answered. */
  summary: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}

export function AnswerRow({ label, summary, open, onToggle, children }: AnswerRowProps) {
  const id = useId()
  const row = useRef<HTMLDivElement>(null)

  // On a phone, a row near the bottom would otherwise open behind the tab bar.
  useEffect(() => {
    if (open) row.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  return (
    <div
      ref={row}
      className="scroll-mb-[calc(3.5rem+env(safe-area-inset-bottom))] scroll-mt-[env(safe-area-inset-top)] border-b border-line desk:scroll-mb-0"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left text-[17px]"
      >
        <span className="min-w-0 break-words">{label}</span>
        <span className={`max-w-[60%] truncate text-right ${summary ? 'font-semibold' : 'text-muted'}`}>
          {summary || 'Not set'}
        </span>
      </button>
      <div id={id} hidden={!open} className="pb-5 pt-0.5">{open && children}</div>
    </div>
  )
}
