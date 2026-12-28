import type { CSSProperties } from 'react'

interface BarRowProps {
  label: string
  detail?: string
  /** 0 to 1. */
  size: number
  value: string
  /** From moodStyle(), when the bar stands for a mood. */
  mood?: CSSProperties
}

export function BarRow({ label, detail, size, value, mood }: BarRowProps) {
  return (
    <li className="grid min-h-[38px] grid-cols-[132px_minmax(0,1fr)_36px] items-center gap-2.5 py-1">
      <span className="min-w-0 break-words leading-tight">
        <span>{label}</span>
        {detail && <span className="block text-sm text-muted">{detail}</span>}
      </span>
      <span
        aria-hidden="true"
        style={{ ...mood, width: `${size * 100}%` }}
        className={`block h-[22px] rounded-r ${mood ? 'mood-fill' : 'bg-muted'}`}
      />
      <span className="tnum text-right font-semibold">{value}</span>
    </li>
  )
}
