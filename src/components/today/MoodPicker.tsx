import { useRef } from 'react'
import type { CustomField } from '../../lib/database.types'
import { useTheme } from '../../hooks/useTheme'
import { moodStyle, moodVars, scalePosition, sliderRange } from '../../lib/moodScale'
import { btnQuiet } from '../../lib/styles'
import { ScaleInput } from '../ui/ScaleInput'

interface MoodPickerProps {
  field: CustomField
  value: number | null
  onChange: (value: number | null) => void
}

const MAX_STEPS = 11
const BANDS = 10

const stepClass = 'mood-fill tnum min-w-0 flex-1 text-[22px] font-bold transition-[height] duration-200'
const rise = (chosen: boolean) => (chosen ? 'h-[102px] rounded-t-[5px]' : 'h-[76px]')

export function MoodPicker({ field, value, onChange }: MoodPickerProps) {
  const { isDark } = useTheme()
  const { min, max } = sliderRange(field)
  const count = max - min + 1
  const lowLabel = field.config.lowLabel || 'Low'
  const highLabel = field.config.highLabel || 'High'
  const drag = useRef<{ active: boolean; moved: boolean; last: number | null }>({ active: false, moved: false, last: null })

  const clear = value !== null && (
    <button type="button" onClick={() => onChange(null)} className={btnQuiet}>Clear</button>
  )

  if (count > MAX_STEPS) {
    const chosen = value === null ? -1 : Math.round(scalePosition(value, min, max) * (BANDS - 1))
    return (
      <div className="px-5">
        <div aria-hidden="true" className="flex h-[104px] items-end">
          {Array.from({ length: BANDS }, (_, i) => (
            <div key={i} style={moodVars(i / (BANDS - 1), isDark)} className={`${stepClass} ${rise(i === chosen)}`} />
          ))}
        </div>
        <ScaleInput
          label={field.name}
          value={value}
          min={min}
          max={max}
          lowLabel={lowLabel}
          highLabel={highLabel}
          onChange={onChange}
        />
        {clear}
      </div>
    )
  }

  const steps = Array.from({ length: count }, (_, i) => min + i)

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d.active || e.buttons === 0) return
    const box = e.currentTarget.getBoundingClientRect()
    const i = Math.floor(((e.clientX - box.left) / box.width) * count)
    const next = steps[Math.min(count - 1, Math.max(0, i))]
    if (next === d.last) return
    d.moved = true
    d.last = next
    onChange(next)
  }

  const onKeyDown = (e: React.KeyboardEvent, step: number) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const next = Math.min(max, Math.max(min, step + by))
    onChange(next)
    const group = e.currentTarget.parentElement
    group?.querySelector<HTMLElement>(`[data-step="${next}"]`)?.focus()
  }

  return (
    <div className="px-5">
      <div
        role="radiogroup"
        aria-label={field.name}
        className="flex h-[104px] touch-pan-y select-none items-end"
        onPointerDown={e => {
          const step = (e.target as HTMLElement).closest<HTMLElement>('[data-step]')?.dataset.step
          drag.current = { active: true, moved: false, last: step === undefined ? null : Number(step) }
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => { drag.current.active = false }}
        onPointerCancel={() => { drag.current.active = false }}
      >
        {steps.map(step => (
          <button
            key={step}
            type="button"
            role="radio"
            data-step={step}
            aria-checked={value === step}
            aria-label={`${step} of ${max}`}
            tabIndex={value === step || (value === null && step === min) ? 0 : -1}
            onKeyDown={e => onKeyDown(e, step)}
            onClick={() => {
              // A drag ends with a click on a step; it must not clear the answer.
              if (drag.current.moved) { drag.current.moved = false; return }
              onChange(value === step ? null : step)
            }}
            style={moodStyle(step, field, isDark)}
            className={`${stepClass} ${rise(value === step)}`}
          >
            {value === step ? step : ''}
          </button>
        ))}
      </div>
      <div className="flex min-h-11 items-center justify-between gap-4 text-[15px] text-muted">
        <span>{lowLabel}</span>
        {clear}
        <span>{highLabel}</span>
      </div>
    </div>
  )
}
