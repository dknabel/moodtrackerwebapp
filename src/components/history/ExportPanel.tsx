import { useState } from 'react'
import { format } from 'date-fns'
import { buildCsvRows, downloadCsv, downloadPdf } from '../../lib/export'
import { fetchExportData, type ExportRange } from '../../lib/exportData'
import { btnPrimary } from '../../lib/styles'
import { Segmented } from '../ui/Segmented'

type ExportFormat = 'csv' | 'pdf'

const RANGES: { value: ExportRange; label: string }[] = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: 'all', label: 'All time' },
]
const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'csv', label: 'CSV' },
  { value: 'pdf', label: 'PDF' },
]

export function ExportPanel({ onDone }: { onDone: () => void }) {
  const [range, setRange] = useState<ExportRange>('90')
  const [fileFormat, setFileFormat] = useState<ExportFormat>('csv')
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const download = async () => {
    setExporting(true)
    setError(null)
    try {
      const data = await fetchExportData(range)
      const filename = `mood-tracker-${format(new Date(), 'yyyy-MM-dd')}`
      if (fileFormat === 'csv') {
        await downloadCsv(buildCsvRows(data), `${filename}.csv`)
      } else {
        await downloadPdf(data, range === 'all' ? 'All time' : `Last ${range} days`, `${filename}.pdf`)
      }
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unknown problem')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="mx-5 mb-4 flex flex-col items-start gap-4 border-y border-line py-5">
      <div>
        <p className="mb-1.5 text-[15px] text-muted">Days to include</p>
        <Segmented label="Days to include" options={RANGES} value={range} onChange={setRange} />
      </div>
      <div>
        <p className="mb-1.5 text-[15px] text-muted">File type</p>
        <Segmented label="File type" options={FORMATS} value={fileFormat} onChange={setFileFormat} />
      </div>
      {error && <p role="alert" className="text-danger">Couldn't make the file: {error}</p>}
      <button type="button" onClick={() => void download()} disabled={exporting} className={btnPrimary}>
        {exporting ? 'Preparing' : 'Download'}
      </button>
    </div>
  )
}
