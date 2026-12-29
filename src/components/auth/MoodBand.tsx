import { useTheme } from '../../hooks/useTheme'
import { moodVars } from '../../lib/moodScale'

const STEPS = 10

/** The ten mood colours as a knitted band. */
export function MoodBand() {
  const { isDark } = useTheme()
  return (
    <div aria-hidden="true" className="flex h-[calc(120px+env(safe-area-inset-top))] desk:h-40">
      {Array.from({ length: STEPS }, (_, i) => (
        <div key={i} style={moodVars(i / (STEPS - 1), isDark)} className="mood-fill flex-1" />
      ))}
    </div>
  )
}
