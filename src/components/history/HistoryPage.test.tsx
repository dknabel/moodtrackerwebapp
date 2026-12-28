import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { format, subDays } from 'date-fns'
import { ThemeProvider } from '../ThemeProvider'
import { HistoryPage } from './HistoryPage'
import type { CustomField, FieldValue } from '../../lib/database.types'

const state = vi.hoisted(() => ({
  fields: [] as unknown[], values: [] as unknown[], error: null as string | null, desktop: false,
}))
const fetchExportData = vi.hoisted(() => vi.fn())
const downloadCsv = vi.hoisted(() => vi.fn())
vi.mock('../../hooks/useLogs', () => ({ useLogs: () => ({ logs: [], loading: false, error: state.error }) }))
vi.mock('../../hooks/useFields', () => ({ useFields: () => ({ fields: state.fields, loading: false, error: null }) }))
vi.mock('../../hooks/useFieldValuesBulk', () => ({ useFieldValuesBulk: () => ({ values: state.values, loading: false, error: null }) }))
vi.mock('../../hooks/useMedicationLogsBulk', () => ({ useMedicationLogsBulk: () => ({ logs: [], loading: false, error: null }) }))
vi.mock('../../hooks/useIsDesktop', () => ({ useIsDesktop: () => state.desktop }))
vi.mock('../../lib/exportData', () => ({ fetchExportData }))
vi.mock('../../lib/export', () => ({ buildCsvRows: () => 'csv', downloadCsv, downloadPdf: vi.fn() }))

const mood: CustomField = {
  id: 'm', user_id: 'u1', name: 'Mood', type: 'slider', config: { min: 1, max: 10 },
  sort_order: 0, active: true, show_in_charts: true, created_at: '',
}
const energy = { ...mood, id: 'e', name: 'Energy', sort_order: 1 }
const notes = { ...mood, id: 'n', name: 'Notes', type: 'text', config: {}, sort_order: 2 } as CustomField
const ago = (n: number) => format(subDays(new Date(2026, 5, 24), n), 'yyyy-MM-dd')
const value = (n: number, field_id: string, v: FieldValue['value']): FieldValue =>
  ({ id: `${n}${field_id}`, user_id: 'u1', field_id, date: ago(n), value: v, created_at: '' })

const Where = () => <output data-testid="where">{useLocation().pathname}</output>
const renderPage = () =>
  render(<ThemeProvider><MemoryRouter initialEntries={['/history']}><HistoryPage /><Where /></MemoryRouter></ThemeProvider>)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 24, 12))
  vi.clearAllMocks()
  Object.assign(state, {
    fields: [mood, energy, notes], error: null, desktop: false,
    values: [value(1, 'm', 7), value(1, 'e', 3), value(1, 'n', 'river walk'), value(3, 'm', 2)],
  })
})
afterEach(() => vi.useRealTimers())

describe('HistoryPage', () => {
  it('shows a row for each day back to the first entry', () => {
    renderPage()
    const days = within(screen.getByRole('region', { name: 'Days' }))
    expect(days.getByRole('heading', { name: 'June 2026' })).toBeInTheDocument()
    expect(days.getByRole('button', { name: 'Tuesday, June 23, 7 of 10, river walk' })).toBeInTheDocument()
    expect(days.getByRole('link', { name: 'Monday, June 22, nothing logged. Open this day' })).toBeInTheDocument()
    expect(days.queryByText('20')).not.toBeInTheDocument()
  })
  it('opens a row to show its answers and a link to the day', () => {
    renderPage()
    const row = screen.getByRole('button', { name: /June 23/ })
    fireEvent.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('3 of 10')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open this day' })).toHaveAttribute('href', `/log/${ago(1)}`)
  })
  it('goes straight to a missed day', () => {
    renderPage()
    fireEvent.click(screen.getByRole('link', { name: /June 22/ }))
    expect(screen.getByTestId('where')).toHaveTextContent(`/log/${ago(2)}`)
  })
  it('shows 90 days, then 90 more', () => {
    state.values = [value(120, 'm', 5)]
    renderPage()
    expect(screen.queryByRole('button', { name: /February 24/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show earlier days' }))
    expect(screen.getByRole('button', { name: /February 24/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show earlier days' })).not.toBeInTheDocument()
  })
  it('switches to the year', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Year' }))
    expect(screen.getByRole('img', { name: /2 days with a mood/ })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Days' })).not.toBeInTheDocument()
  })
  it('shows days and year together on a desktop, and opens a clicked day', () => {
    state.desktop = true
    renderPage()
    expect(screen.getByRole('region', { name: 'Days' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your last 12 months' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Year' })).not.toBeInTheDocument()
    const strip = screen.getByRole('img').querySelector(`[data-date="${ago(1)}"]`)!
    fireEvent.pointerMove(strip, { pointerType: 'mouse' })
    expect(screen.getByText('Tuesday, June 23, 7 of 10')).toBeInTheDocument()
    fireEvent.click(strip)
    expect(screen.getByTestId('where')).toHaveTextContent(`/log/${ago(1)}`)
  })
  it('hides the year when nothing can stand for mood', () => {
    state.fields = [notes]
    renderPage()
    expect(screen.queryByRole('button', { name: 'Year' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /June 23, river walk/ })).toBeInTheDocument()
  })
  it('tells a new account what to do', () => {
    state.values = []
    renderPage()
    expect(screen.getByText('Pick a mood on Today to add your first row.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Year' })).not.toBeInTheDocument()
  })
  it('says when history could not be loaded', () => {
    state.error = 'offline'
    renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('offline')
  })
  it('exports the chosen range and reports a failure', async () => {
    fetchExportData.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('no space'))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Export' }))
    fireEvent.click(screen.getByRole('button', { name: 'All time' }))
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    await vi.waitFor(() => expect(downloadCsv).toHaveBeenCalledWith('csv', 'mood-tracker-2026-06-24.csv'))
    expect(fetchExportData).toHaveBeenCalledWith('all')
    fireEvent.click(await screen.findByRole('button', { name: 'Export' }))
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no space')
  })
})
