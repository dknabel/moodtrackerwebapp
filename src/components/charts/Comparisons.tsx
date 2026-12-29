import type { CustomField } from '../../lib/database.types'
import type { Comparison } from '../../lib/correlations'
import { useTheme } from '../../hooks/useTheme'
import { moodStyle, sliderRange } from '../../lib/moodScale'
import { sectionTitle } from '../../lib/styles'
import { barSize } from '../../lib/timeline'
import { BarRow } from './BarRow'

export function Comparisons({ comparisons, moodField }: { comparisons: Comparison[]; moodField: CustomField }) {
  const { isDark } = useTheme()
  const { min, max } = sliderRange(moodField)
  const title = `${moodField.name} on different days`

  return (
    <section aria-label={title}>
      <h2 className={sectionTitle}>{title}</h2>
      <p className="mt-1 text-[15px] text-muted">
        {comparisons.length === 0
          ? 'This needs at least 3 days of each kind. It fills in as you log.'
          : `Average ${moodField.name.toLowerCase()} out of ${max}. These happened together, which doesn't mean one caused the other.`}
      </p>
      {comparisons.map(c => (
        <ul key={c.id} className="border-b border-line py-3.5">
          {[c.high, c.low].map(side => (
            <BarRow
              key={side.label}
              label={side.label}
              detail={`${side.count} days`}
              size={barSize(side.avg, min, max)}
              value={side.avg.toFixed(1)}
              mood={moodStyle(side.avg, moodField, isDark)}
            />
          ))}
        </ul>
      ))}
    </section>
  )
}
