interface SliderProps {
  label: string
  /** null means not answered yet. */
  value: number | null
  min?: number
  max?: number
  lowLabel?: string
  highLabel?: string
  /** Visually hide the label (kept sr-only for screen readers). */
  hideLabel?: boolean
  onChange: (value: number) => void
}

export function Slider({ label, value, min = 1, max = 10, lowLabel, highLabel, hideLabel = false, onChange }: SliderProps) {
  const position = value ?? Math.floor((min + max) / 2)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-sm">
        <span className={hideLabel ? 'sr-only' : 'text-ink'}>{label}</span>
        {value === null
          ? <span className="text-muted">Not set</span>
          : <span className="font-mono text-lg tnum text-signal">{value}</span>}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        aria-label={label}
        aria-valuetext={value === null ? 'Not set' : undefined}
        value={position}
        onChange={e => onChange(Number(e.target.value))}
        // Tapping the thumb where it already sits fires no change event.
        onClick={() => { if (value === null) onChange(position) }}
        onKeyDown={e => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault()
            onChange(value === null ? position : Math.min(max, value + 1))
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault()
            onChange(value === null ? position : Math.max(min, value - 1))
          }
        }}
        className={`w-full h-2 cursor-pointer ${value === null ? 'accent-faint opacity-50' : 'accent-signal'}`}
      />
      {(lowLabel || highLabel) && (
        <div className="flex justify-between text-xs text-faint">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </div>
      )}
    </div>
  )
}
