import { calculateSleepHours, type SleepValues } from '../../lib/sleep'
import { formatTime } from '../../lib/dates'
import { btnQuiet, input } from '../../lib/styles'
import { ScaleInput } from '../ui/ScaleInput'

interface SleepControlProps {
  values: SleepValues
  onChange: (values: SleepValues) => void
}

export function SleepControl({ values, onChange }: SleepControlProps) {
  const setWakeTime = (wake_time: string) => {
    const sleep_hours = values.bedtime && wake_time
      ? calculateSleepHours(values.bedtime, wake_time)
      : null
    onChange({ ...values, wake_time, sleep_hours })
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <label htmlFor="wake_time" className="mb-1.5 block text-[15px] text-muted">Woke up</label>
        <input
          id="wake_time"
          type="time"
          value={values.wake_time}
          onChange={e => setWakeTime(e.target.value)}
          className={input}
        />
        <p className="mt-1.5 text-[15px] text-muted">
          {values.bedtime
            ? `Counted from a ${formatTime(values.bedtime)} bedtime.`
            : 'Hours slept are worked out from the bedtime you set the night before.'}
        </p>
      </div>
      <div>
        <p className="mb-1.5 text-[15px] text-muted">How well did you sleep?</p>
        <ScaleInput
          label="How well did you sleep?"
          value={values.sleep_quality}
          min={1}
          max={5}
          lowLabel="Poorly"
          highLabel="Very well"
          onChange={v => onChange({ ...values, sleep_quality: v })}
        />
        {values.sleep_quality !== null && (
          <button
            type="button"
            aria-label="Clear sleep quality"
            onClick={() => onChange({ ...values, sleep_quality: null })}
            className={btnQuiet}
          >
            Clear answer
          </button>
        )}
      </div>
      <div>
        <label htmlFor="tonight_bedtime" className="mb-1.5 block text-[15px] text-muted">Going to bed tonight</label>
        <input
          id="tonight_bedtime"
          type="time"
          value={values.tonight_bedtime}
          onChange={e => onChange({ ...values, tonight_bedtime: e.target.value })}
          className={input}
        />
      </div>
    </div>
  )
}
