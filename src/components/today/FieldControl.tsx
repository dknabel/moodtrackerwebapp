import { Minus, Plus } from 'lucide-react'
import type { CustomField, FieldAnswer } from '../../lib/database.types'
import { emptyFieldValue, isCompatibleValue } from '../../lib/fields'
import { sliderRange } from '../../lib/moodScale'
import { btnQuiet, choice, input } from '../../lib/styles'
import { ScaleInput } from '../ui/ScaleInput'

interface FieldControlProps {
  field: CustomField
  value: FieldAnswer
  onChange: (value: FieldAnswer) => void
}

const stepClass = 'grid size-11 place-items-center rounded-md border border-line bg-panel disabled:opacity-40'

export function FieldControl({ field, value, onChange }: FieldControlProps) {
  // A stale value from before a type change reads as not answered.
  const answer = isCompatibleValue(field.type, value) ? value : emptyFieldValue(field.type)
  const clear = answer !== null && (
    <button type="button" onClick={() => onChange(null)} className={`${btnQuiet} mt-1`}>Clear answer</button>
  )

  switch (field.type) {
    case 'slider':
      return (
        <>
          <ScaleInput
            label={field.name}
            value={answer as number | null}
            {...sliderRange(field)}
            lowLabel={field.config.lowLabel}
            highLabel={field.config.highLabel}
            onChange={onChange}
          />
          {clear}
        </>
      )
    case 'number': {
      const n = answer as number | null
      return (
        <>
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label={`Decrease ${field.name}`}
              disabled={n === 0}
              onClick={() => onChange(Math.max(0, (n ?? 0) - 1))}
              className={stepClass}
            >
              <Minus className="size-5" />
            </button>
            <span className="tnum min-w-8 text-center text-[22px] font-semibold" aria-live="polite">{n ?? '–'}</span>
            <button
              type="button"
              aria-label={`Increase ${field.name}`}
              onClick={() => onChange((n ?? 0) + 1)}
              className={stepClass}
            >
              <Plus className="size-5" />
            </button>
            {field.config.unit && <span className="text-muted">{field.config.unit}</span>}
          </div>
          {clear}
        </>
      )
    }
    case 'toggle':
      return (
        <>
          <div role="group" aria-label={field.name} className="flex gap-2">
            {([['Yes', true], ['No', false]] as const).map(([text, option]) => (
              <button
                key={text}
                type="button"
                aria-pressed={answer === option}
                onClick={() => onChange(option)}
                className={`${choice} min-w-16`}
              >
                {text}
              </button>
            ))}
          </div>
          {clear}
        </>
      )
    case 'text':
      return (
        <textarea
          aria-label={field.name}
          rows={4}
          value={answer as string}
          onChange={e => onChange(e.target.value)}
          className={`${input} block resize-y`}
        />
      )
    case 'tags': {
      const selected = answer as string[]
      return (
        <div role="group" aria-label={field.name} className="flex flex-wrap gap-2">
          {(field.config.options ?? []).map(tag => {
            const on = selected.includes(tag)
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? selected.filter(t => t !== tag) : [...selected, tag])}
                className={choice}
              >
                {tag}
              </button>
            )
          })}
        </div>
      )
    }
  }
}
