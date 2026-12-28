import { useId, type ReactNode } from 'react'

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
  return (
    <div className="border-b border-line">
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
