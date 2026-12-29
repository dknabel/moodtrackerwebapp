interface ScaleInputProps {
  label: string
  /** null means not answered yet. */
  value: number | null
  min: number
  max: number
  lowLabel?: string
  highLabel?: string
  onChange: (value: number) => void
}

const MAX_BUTTONS = 11

/** A numbered scale: one button per value, or a slider when there are too many. */
export function ScaleInput({ label, value, min, max, lowLabel, highLabel, onChange }: ScaleInputProps) {
  const count = max - min + 1
  const middle = Math.floor((min + max) / 2)

  return (
    <div>
      {count <= MAX_BUTTONS ? (
        <div role="group" aria-label={label} className="flex gap-[3px]">
          {Array.from({ length: count }, (_, i) => min + i).map(n => (
            <button
              key={n}
              type="button"
              aria-pressed={value === n}
              onClick={() => onChange(n)}
              className="tnum h-11 min-w-0 flex-1 border border-line bg-panel text-[15px] text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:font-semibold aria-pressed:text-ground"
            >
              {n}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <input
            type="range"
            aria-label={label}
            aria-valuetext={value === null ? 'Not set' : undefined}
            min={min}
            max={max}
            value={value ?? middle}
            onChange={e => onChange(Number(e.target.value))}
            // Tapping the thumb where it already sits fires no change event.
            onClick={() => { if (value === null) onChange(middle) }}
            className={`h-11 min-w-0 flex-1 cursor-pointer accent-ink ${value === null ? 'opacity-50' : ''}`}
          />
          {value !== null && <span className="tnum min-w-8 text-right text-xl font-semibold">{value}</span>}
        </div>
      )}
      {(lowLabel || highLabel) && (
        <div className="mt-1.5 flex justify-between gap-4 text-[15px] text-muted">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </div>
      )}
    </div>
  )
}
