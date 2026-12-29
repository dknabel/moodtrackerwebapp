interface Option<T> {
  value: T
  label: string
  /** Spoken name when the visible label is shortened. */
  name?: string
}

interface SegmentedProps<T> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export function Segmented<T extends string | number>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border-[1.5px] border-ink">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          aria-label={o.name}
          onClick={() => onChange(o.value)}
          className="min-h-11 px-3.5 text-base text-ink first:rounded-l-[4px] last:rounded-r-[4px] aria-pressed:bg-ink aria-pressed:text-ground"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
