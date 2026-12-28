import type { CustomField, FieldAnswer } from '../../lib/database.types'
import { emptyFieldValue, isCompatibleValue } from '../../lib/fields'
import { focusRing } from '../../lib/styles'
import { ClearButton } from '../ui/ClearButton'
import { Slider } from '../ui/Slider'
import { Stepper } from '../ui/Stepper'

interface FieldSectionProps {
  field: CustomField
  value: FieldAnswer
  onChange: (value: FieldAnswer) => void
}

export function FieldSection({ field, value, onChange }: FieldSectionProps) {
  // A stale value from before a type change reads as not set.
  const safe = isCompatibleValue(field.type, value) ? value : emptyFieldValue(field.type)

  const clear = safe !== null && <ClearButton label={field.name} onClick={() => onChange(null)} />

  switch (field.type) {
    case 'slider': {
      const min = field.config.min ?? 1
      const max = field.config.max ?? 10
      return (
        <div className="flex flex-col gap-3">
          <Slider
            label={field.name}
            value={safe as number | null}
            min={min}
            max={max}
            lowLabel={field.config.lowLabel}
            highLabel={field.config.highLabel}
            hideLabel
            onChange={onChange}
          />
          {clear}
        </div>
      )
    }
    case 'number':
      return (
        <div className="flex flex-col gap-3">
          <Stepper label={field.name} value={safe as number | null} unit={field.config.unit} onChange={onChange} />
          {clear}
        </div>
      )
    case 'toggle':
      return (
        <div className="flex flex-col gap-3">
          <div role="group" aria-label={field.name} className="flex gap-2">
            {([['Yes', true], ['No', false]] as const).map(([text, answer]) => (
              <button
                key={text}
                type="button"
                aria-pressed={safe === answer}
                onClick={() => onChange(answer)}
                className={`px-4 py-1.5 rounded-full text-sm border ${focusRing} ${
                  safe === answer
                    ? 'bg-signal text-bg border-signal'
                    : 'border-line text-ink hover:border-ink'
                }`}
              >
                {text}
              </button>
            ))}
          </div>
          {clear}
        </div>
      )
    case 'text':
      return (
        <div className="flex flex-col gap-3">
          <label htmlFor={`field-${field.id}`} className="sr-only">{field.name}</label>
          <textarea
            id={`field-${field.id}`}
            rows={4}
            value={safe as string}
            onChange={e => onChange(e.target.value)}
            className="w-full rounded-lg border border-line bg-surface text-ink placeholder:text-faint p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-signal"
          />
        </div>
      )
    case 'tags': {
      const selected = safe as string[]
      const toggleTag = (tag: string) =>
        onChange(selected.includes(tag) ? selected.filter(t => t !== tag) : [...selected, tag])
      return (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {(field.config.options ?? []).map(opt => {
              const isOn = selected.includes(opt)
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => toggleTag(opt)}
                  className={`px-3 py-1.5 rounded-full text-sm border ${
                    isOn
                      ? 'bg-signal text-bg border-signal'
                      : 'border-line text-ink hover:border-ink'
                  }`}
                >
                  {opt}
                </button>
              )
            })}
          </div>
        </div>
      )
    }
  }
}
