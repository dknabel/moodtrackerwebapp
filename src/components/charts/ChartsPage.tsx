import { useMemo, useState } from 'react'
import { useFields } from '../../hooks/useFields'
import { useFieldValuesBulk } from '../../hooks/useFieldValuesBulk'
import { useLogs } from '../../hooks/useLogs'
import { useMedicationLogsBulk } from '../../hooks/useMedicationLogsBulk'
import { useMedications } from '../../hooks/useMedications'
import { useStreaks } from '../../hooks/useStreaks'
import { yearStart } from '../../lib/blanket'
import { buildComparisons } from '../../lib/correlations'
import { findMoodField } from '../../lib/moodScale'
import { hasSleepAnswer } from '../../lib/sleep'
import { pageTitle } from '../../lib/styles'
import { buildTracks, countTags, lastDays } from '../../lib/timeline'
import { Segmented } from '../ui/Segmented'
import { Skeleton } from '../ui/Skeleton'
import { Comparisons } from './Comparisons'
import { StreakTable } from './StreakTable'
import { TagCounts } from './TagCounts'
import { Timeline } from './Timeline'

const RANGES = [7, 30, 90].map(n => ({ value: n, label: String(n), name: `${n} days` }))

export function ChartsPage() {
  const [range, setRange] = useState(30)
  const days = useMemo(() => lastDays(range), [range])
  const from = useMemo(() => yearStart(), [])
  const to = days[days.length - 1]

  // One load covers every range and the days in a row.
  const { logs: savedLogs, loading: logsLoading, error: logsError } = useLogs(from, to)
  // A saved row can hold no answers, for example after a day was cleared.
  const logs = useMemo(() => savedLogs.filter(hasSleepAnswer), [savedLogs])
  const { activeFields, loading: fieldsLoading, error: fieldsError } = useFields()
  const { values, loading: valuesLoading, error: valuesError } = useFieldValuesBulk(from, to)
  const { medications, loading: medsLoading, error: medsError } = useMedications()
  const { logs: medLogs, loading: medLogsLoading, error: medLogsError } = useMedicationLogsBulk(from, to)
  const streaks = useStreaks(logs, activeFields, values, medLogs, medications)

  const moodField = useMemo(() => findMoodField(activeFields), [activeFields])
  const shown = useMemo(() => {
    const inRange = <T extends { date: string }>(rows: T[]) => rows.filter(r => r.date >= days[0])
    const rangeValues = inRange(values)
    const rangeLogs = inRange(logs)
    const rangeMedLogs = inRange(medLogs)
    return {
      hasData: rangeValues.length + rangeLogs.length + rangeMedLogs.length > 0,
      tracks: buildTracks({
        days, fields: activeFields, moodField, values: rangeValues, logs: rangeLogs, medications, medLogs: rangeMedLogs,
      }),
      comparisons: buildComparisons(activeFields, rangeValues, rangeLogs, moodField),
      tags: activeFields
        .filter(f => f.type === 'tags' && f.show_in_charts)
        .map(f => ({ id: f.id, name: f.name, counts: countTags(f, rangeValues, days) }))
        .filter(t => t.counts.length > 0),
    }
  }, [days, values, logs, medLogs, medications, activeFields, moodField])

  if (logsLoading || fieldsLoading || valuesLoading || medsLoading || medLogsLoading) {
    return (
      <div role="status" aria-label="Loading" className="px-5 pt-6">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="mt-10 h-[130px]" />
        {[0, 1, 2, 3].map(i => <Skeleton key={i} className="mt-10 h-11" />)}
      </div>
    )
  }

  const loadError = logsError ?? fieldsError ?? valuesError ?? medsError ?? medLogsError
  if (loadError) {
    return (
      <p role="alert" className="px-5 py-12 text-danger">
        Couldn't load your charts: {loadError}. Check your connection and reload.
      </p>
    )
  }

  const everLogged = values.length + logs.length + medLogs.length > 0

  return (
    <div className="px-5 pb-12">
      <header className="flex items-center justify-between gap-4 pb-2 pt-5">
        <h1 className={pageTitle}>Charts</h1>
        {everLogged && <Segmented label="Days shown" options={RANGES} value={range} onChange={setRange} />}
      </header>

      {!everLogged ? (
        <p className="py-6 text-lg text-muted">
          {moodField ? 'Pick a mood on Today and your charts start here.' : 'Answer something on Today and your charts start here.'}
        </p>
      ) : (
        <div className="desk:grid desk:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] desk:gap-14">
          {shown.hasData && shown.tracks.length > 0 ? (
            <Timeline key={range} days={days} tracks={shown.tracks} />
          ) : (
            <p className="py-4 text-lg text-muted">
              {shown.hasData ? 'Nothing to chart yet.' : `Nothing logged in the last ${range} days.`}
            </p>
          )}
          <div className="flex flex-col gap-9 pt-9 desk:pt-2">
            {shown.hasData && moodField && <Comparisons comparisons={shown.comparisons} moodField={moodField} />}
            {shown.tags.map(t => <TagCounts key={t.id} name={t.name} counts={t.counts} />)}
            <StreakTable
              rows={[
                { label: 'Logging', ...streaks.logging },
                ...streaks.toggles.map(t => ({ label: t.name, ...t.streak })),
                ...(medications.length > 0 ? [{ label: 'All medications', ...streaks.meds }] : []),
              ]}
            />
          </div>
        </div>
      )}
    </div>
  )
}
