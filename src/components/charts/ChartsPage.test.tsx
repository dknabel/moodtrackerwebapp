import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { format, subDays } from 'date-fns'
import { ThemeProvider } from '../ThemeProvider'
import { ChartsPage } from './ChartsPage'
import type { CustomField, FieldValue } from '../../lib/database.types'

const state = vi.hoisted(() => ({ fields: [] as unknown[], values: [] as unknown[], logs: [] as unknown[], error: null as string | null }))
vi.mock('../../hooks/useLogs', () => ({ useLogs: () => ({ logs: state.logs, loading: false, error: state.error }) }))
vi.mock('../../hooks/useFields', () => ({ useFields: () => ({ fields: state.fields, activeFields: state.fields, loading: false, error: null }) }))
vi.mock('../../hooks/useFieldValuesBulk', () => ({ useFieldValuesBulk: () => ({ values: state.values, loading: false, error: null }) }))
vi.mock('../../hooks/useMedications', () => ({ useMedications: () => ({ medications: [], loading: false, error: null }) }))
vi.mock('../../hooks/useMedicationLogsBulk', () => ({ useMedicationLogsBulk: () => ({ logs: [], loading: false, error: null }) }))

const now = new Date(2026, 5, 24, 12)
const mood: CustomField = {
  id: 'm', user_id: 'u1', name: 'Mood', type: 'slider', config: { min: 1, max: 10 },
  sort_order: 0, active: true, show_in_charts: true, created_at: '',
}
const walked: CustomField = { ...mood, id: 'w', name: 'Walked', type: 'toggle', config: {}, sort_order: 1 }
const tags: CustomField = { ...mood, id: 'g', name: 'What was going on', type: 'tags', config: {}, sort_order: 2 }
const value = (ago: number, field_id: string, v: FieldValue['value']): FieldValue =>
  ({ id: `${ago}${field_id}`, user_id: 'u1', field_id, date: format(subDays(now, ago), 'yyyy-MM-dd'), value: v, created_at: '' })
const renderPage = () => render(<ThemeProvider><ChartsPage /></ThemeProvider>)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  Object.assign(state, {
    error: null, logs: [], fields: [mood, walked, tags],
    values: [
      ...[0, 1, 2].flatMap(i => [value(i, 'm', 8), value(i, 'w', true)]),
      ...[4, 5, 6].flatMap(i => [value(i, 'm', 4), value(i, 'w', false)]),
      value(0, 'g', ['Rest']), value(1, 'g', ['Rest', 'Work']),
    ],
  })
})
afterEach(() => vi.useRealTimers())

describe('ChartsPage', () => {
  it('starts at 30 days with a summary for each row', () => {
    renderPage()
    expect(screen.getByText('Last 30 days')).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'Read one day' })).toHaveAttribute('aria-valuemax', '30')
    expect(screen.getByText('Average 6.0')).toBeInTheDocument()
    expect(screen.getByText('3 of 6 days')).toBeInTheDocument()
  })
  it('reads a day with the arrow keys and clears with Escape', () => {
    renderPage()
    const timeline = screen.getByRole('slider')
    fireEvent.keyDown(timeline, { key: 'ArrowLeft' })
    expect(screen.getByText('Wednesday, June 24')).toBeInTheDocument()
    expect(within(timeline).getByText('8 of 10')).toBeInTheDocument()
    for (let i = 0; i < 3; i++) fireEvent.keyDown(timeline, { key: 'ArrowLeft' })
    expect(screen.getByText('Sunday, June 21')).toBeInTheDocument()
    expect(within(timeline).getAllByText('Not set')).toHaveLength(2)
    expect(timeline).toHaveAttribute('aria-valuetext', expect.stringContaining('Mood Not set'))
    fireEvent.keyDown(timeline, { key: 'Escape' })
    expect(screen.getByText('Last 30 days')).toBeInTheDocument()
  })
  it('changes the range', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuemax', '7')
  })
  it('compares mood, counts tags and shows days in a row', () => {
    renderPage()
    expect(screen.getByText('Walked: yes').closest('li')).toHaveTextContent('3 days8.0')
    expect(within(screen.getByRole('region', { name: 'What was going on' })).getAllByRole('listitem').map(l => l.textContent)).toEqual(['Rest2', 'Work1'])
    expect(screen.getByRole('row', { name: 'Logging 3 3' })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /medications/i })).not.toBeInTheDocument()
  })
  it('explains when there is too little to compare', () => {
    state.values = [value(0, 'm', 5)]
    renderPage()
    expect(screen.getByText(/at least 3 days of each kind/)).toBeInTheDocument()
  })
  it('tells a new account what to do', () => {
    state.values = []
    renderPage()
    expect(screen.getByText('Pick a mood on Today and your charts start here.')).toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })
  it('does not count a saved row without sleep answers as logged', () => {
    state.values = []
    state.logs = [{ date: '2026-06-24', bedtime: '23:00:00', wake_time: null, sleep_hours: null, sleep_quality: null, tonight_bedtime: null }]
    const { unmount } = renderPage()
    expect(screen.getByText('Pick a mood on Today and your charts start here.')).toBeInTheDocument()
    unmount()
    state.logs = [{ ...state.logs[0] as object, sleep_quality: 4 }]
    renderPage()
    expect(screen.getByRole('row', { name: 'Logging 1 1' })).toBeInTheDocument()
  })
  it('says when there is nothing in the chosen range but keeps days in a row', () => {
    state.values = [value(60, 'm', 5)]
    renderPage()
    expect(screen.getByText('Nothing logged in the last 30 days.')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'Logging 0 1' })).toBeInTheDocument()
  })
  it('works without a mood slider', () => {
    state.fields = [walked]
    renderPage()
    expect(screen.getByRole('slider')).toBeInTheDocument()
    expect(screen.queryByText('Mood on different days')).not.toBeInTheDocument()
  })
  it('says when charts could not be loaded', () => {
    state.error = 'offline'
    renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('offline')
  })
})
