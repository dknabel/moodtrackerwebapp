import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useFields } from '../../hooks/useFields'
import { useFieldValuesBulk } from '../../hooks/useFieldValuesBulk'
import { useIsDesktop } from '../../hooks/useIsDesktop'
import { useLogs } from '../../hooks/useLogs'
import { useMedicationLogsBulk } from '../../hooks/useMedicationLogsBulk'
import { useTheme } from '../../hooks/useTheme'
import { buildBlanketDays, groupByMonth, yearStart } from '../../lib/blanket'
import { findMoodField } from '../../lib/moodScale'
import { btnSecondary, linkText, pageTitle } from '../../lib/styles'
import { Segmented } from '../ui/Segmented'
import { Skeleton } from '../ui/Skeleton'
import { DayRow } from './DayRow'
import { ExportPanel } from './ExportPanel'
import { YearBlanket } from './YearBlanket'

const PAGE = 90

type View = 'days' | 'year'
const VIEWS: { value: View; label: string }[] = [
  { value: 'days', label: 'Days' },
  { value: 'year', label: 'Year' },
]

export function HistoryPage() {
  const to = useMemo(() => format(new Date(), 'yyyy-MM-dd'), [])
  const from = useMemo(() => yearStart(), [])
  const { logs, loading: logsLoading, error: logsError } = useLogs(from, to)
  const { fields, loading: fieldsLoading, error: fieldsError } = useFields()
  const { values, loading: valuesLoading, error: valuesError } = useFieldValuesBulk(from, to)
  const { logs: medLogs, loading: medsLoading, error: medsError } = useMedicationLogsBulk(from, to)
  const { isDark } = useTheme()
  const isDesktop = useIsDesktop()

  const [view, setView] = useState<View>('days')
  const [shown, setShown] = useState(PAGE)
  const [openDate, setOpenDate] = useState<string | null>(null)
  const [exportOpen, setExportOpen] = useState(false)

  const moodField = useMemo(() => findMoodField(fields), [fields])
  const days = useMemo(
    () => buildBlanketDays({ from, to, logs, values, medLogs, fields, moodField }),
    [from, to, logs, values, medLogs, fields, moodField]
  )

  if (logsLoading || fieldsLoading || valuesLoading || medsLoading) {
    return (
      <div role="status" aria-label="Loading" className="pt-6">
        <Skeleton className="mx-5 h-9 w-32" />
        <div className="mt-8 flex flex-col gap-px">
          {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-[46px]" />)}
        </div>
      </div>
    )
  }

  const loadError = logsError ?? fieldsError ?? valuesError ?? medsError
  if (loadError) {
    return (
      <p role="alert" className="px-5 py-12 text-danger">
        Couldn't load your history: {loadError}. Check your connection and reload.
      </p>
    )
  }

  const hasYear = moodField !== null && days.length > 0
  const showDays = isDesktop || !hasYear || view === 'days'
  const showYear = hasYear && (isDesktop || view === 'year')

  return (
    <div className="pb-10">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-3 pt-5">
        <h1 className={pageTitle}>History</h1>
        <div className="flex items-center gap-4">
          <button type="button" aria-expanded={exportOpen} onClick={() => setExportOpen(o => !o)} className={`min-h-11 ${linkText}`}>
            Export
          </button>
          {hasYear && !isDesktop && <Segmented label="View" options={VIEWS} value={view} onChange={setView} />}
        </div>
      </header>
      {exportOpen && <ExportPanel onDone={() => setExportOpen(false)} />}

      {days.length === 0 ? (
        <p className="px-5 py-6 text-lg text-muted">
          {moodField ? 'Pick a mood on Today to add your first row.' : 'Answer something on Today to add your first row.'}
        </p>
      ) : (
        <div className="desk:grid desk:grid-cols-2 desk:gap-14">
          {showDays && (
            <section aria-label="Days">
              {groupByMonth(days.slice(0, shown)).map(group => (
                <div key={group.month}>
                  <h2 className="px-5 pb-2 pt-4 text-lg font-semibold">{format(parseISO(`${group.month}-01`), 'MMMM yyyy')}</h2>
                  {group.days.map(day => (
                    <DayRow
                      key={day.date}
                      day={day}
                      moodField={moodField}
                      isDark={isDark}
                      open={openDate === day.date}
                      onToggle={() => setOpenDate(d => (d === day.date ? null : day.date))}
                    />
                  ))}
                </div>
              ))}
              {days.length > shown && (
                <button type="button" onClick={() => setShown(n => n + PAGE)} className={`${btnSecondary} mx-5 mt-6`}>
                  Show earlier days
                </button>
              )}
            </section>
          )}
          {showYear && (
            <section aria-label="Year" className="px-5 pt-3 desk:sticky desk:top-0 desk:self-start">
              <h2 className="text-lg font-semibold">Your last 12 months</h2>
              <YearBlanket days={days} moodField={moodField} />
            </section>
          )}
        </div>
      )}
    </div>
  )
}
