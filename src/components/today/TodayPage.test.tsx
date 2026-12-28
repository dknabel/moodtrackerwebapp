import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, render, screen, act, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { format } from 'date-fns'
import { TodayPage } from './TodayPage'
import { ThemeProvider } from '../ThemeProvider'
import { useFields } from '../../hooks/useFields'
import type { CustomField } from '../../lib/database.types'

const field = (over: Partial<CustomField>): CustomField => ({
  id: 'f1', user_id: 'u1', name: 'Mood', type: 'slider',
  config: { min: 1, max: 10 }, sort_order: 0, active: true,
  show_in_charts: true, created_at: '', ...over,
})

const mockSave = vi.fn().mockResolvedValue({ error: null })
const mockSaveAll = vi.fn().mockResolvedValue({ error: null })

vi.mock('../../hooks/useDailyLog', () => ({
  useDailyLog: vi.fn(() => ({ log: null, loading: false, error: null, save: mockSave })),
}))
vi.mock('../../hooks/useFields', () => ({
  useFields: vi.fn(() => ({
    activeFields: [field({ id: 'f2', name: 'Meditated', type: 'toggle', config: {} }), field({ sort_order: 1 })],
    fields: [], loading: false, error: null,
  })),
}))
vi.mock('../../hooks/useFieldValues', () => ({
  useFieldValues: vi.fn(() => ({ values: { f1: 7 }, loading: false, error: null, saveAll: mockSaveAll })),
}))
const desktop = vi.hoisted(() => ({ on: false }))
vi.mock('../../hooks/useIsDesktop', () => ({ useIsDesktop: () => desktop.on }))
const useFieldValuesBulk = vi.hoisted(() => vi.fn())
vi.mock('../../hooks/useFieldValuesBulk', () => ({ useFieldValuesBulk }))
useFieldValuesBulk.mockReturnValue({ values: [], loading: false, error: null })
vi.mock('../../hooks/useMedications', () => ({
  useMedications: () => ({ medications: [], loading: false, error: null }),
}))
vi.mock('../../hooks/useMedicationLogs', () => ({
  useMedicationLogs: () => ({ logs: [], loading: false, error: null, setTaken: vi.fn() }),
}))
vi.mock('../../lib/supabase', () => ({ supabase: {} }))

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

const rows = () => screen.getAllByRole('button').filter(b => b.hasAttribute('aria-controls'))

const renderPage = () => render(<ThemeProvider><MemoryRouter><TodayPage /></MemoryRouter></ThemeProvider>)

const renderAt = (path: string) =>
  render(
    <ThemeProvider><MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<div>HOME</div>} />
        <Route path="/log/:date" element={<TodayPage />} />
      </Routes>
    </MemoryRouter></ThemeProvider>
  )

describe('TodayPage', () => {
  it('asks for mood first, then the other answers, sleep and medications', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'How was today?' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '7 of 10' })).toHaveAttribute('aria-checked', 'true')
    expect(rows().map(r => r.textContent)).toEqual(['MeditatedNot set', 'SleepNot set', 'MedicationsNone added'])
  })

  it('opens one answer at a time', async () => {
    renderPage()
    await userEvent.click(rows()[0])
    expect(screen.getByRole('button', { name: 'Yes' })).toBeInTheDocument()
    await userEvent.click(rows()[1])
    expect(screen.queryByRole('button', { name: 'Yes' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Woke up')).toBeInTheDocument()
  })

  it('saves nothing for a mood that was cleared', async () => {
    vi.useFakeTimers()
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(mockSaveAll).toHaveBeenCalledWith({ f1: null, f2: null })
  })

  it('loads the year only on a wide screen, and shows the mood being picked', () => {
    renderPage()
    expect(useFieldValuesBulk).not.toHaveBeenCalled()
    cleanup()
    desktop.on = true
    renderPage()
    desktop.on = false
    expect(useFieldValuesBulk).toHaveBeenCalledWith(expect.any(String), expect.any(String), 'f1')
    expect(screen.getByRole('img', { name: /1 day with a mood, average 7.0/ })).toBeInTheDocument()
  })

  it('still works when nothing can stand for mood', () => {
    vi.mocked(useFields).mockReturnValueOnce({
      activeFields: [field({ id: 'f2', name: 'Meditated', type: 'toggle', config: {} })],
      fields: [], loading: false, error: null,
    } as unknown as ReturnType<typeof useFields>)
    renderPage()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(rows()).toHaveLength(3)
  })

  it('autosaves sleep columns and field values after edits settle', async () => {
    vi.useFakeTimers()
    renderPage()
    fireEvent.click(screen.getByRole('radio', { name: '9 of 10' }))
    expect(mockSave).not.toHaveBeenCalled()
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(mockSaveAll).toHaveBeenCalledWith({ f1: 9, f2: null })
    const sleepPayload = mockSave.mock.calls[0][0]
    expect(sleepPayload).toEqual({
      bedtime: null, wake_time: null, sleep_hours: null, sleep_quality: null, tonight_bedtime: null,
    })
    expect(sleepPayload).not.toHaveProperty('mood_rating')
  })

  it('flushes a pending save on unmount', async () => {
    // Real timers: unmount happens well before the 1s debounce fires, so a
    // save here proves the unmount flush ran.
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('radio', { name: '9 of 10' }))
    unmount()
    await waitFor(() => expect(mockSaveAll).toHaveBeenCalledWith({ f1: 9, f2: null }))
  })

  it('does not save when nothing has been edited', async () => {
    vi.useFakeTimers()
    const { unmount } = renderPage()
    await act(async () => { await vi.advanceTimersByTimeAsync(3000) })
    unmount()
    await act(async () => { await Promise.resolve() })
    expect(mockSave).not.toHaveBeenCalled()
    expect(mockSaveAll).not.toHaveBeenCalled()
  })

  it('shows the save error with a way to try again when saving fails', async () => {
    vi.useFakeTimers()
    mockSaveAll.mockResolvedValueOnce({ error: 'boom' })
    renderPage()
    fireEvent.click(screen.getByRole('radio', { name: '9 of 10' }))
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(screen.getByRole('alert')).toHaveTextContent('boom')
    expect(screen.getByRole('banner')).not.toContainElement(screen.getByRole('alert'))
    vi.useRealTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.queryByText(/boom/)).not.toBeInTheDocument())
    expect(mockSaveAll).toHaveBeenCalledTimes(2)
  })
})

describe('TodayPage date param validation', () => {
  it('redirects to home instead of crashing on a malformed date', () => {
    renderAt('/log/not-a-date')
    expect(screen.getByText('HOME')).toBeInTheDocument()
  })

  it('redirects to home on an impossible calendar date', () => {
    renderAt('/log/2026-13-99')
    expect(screen.getByText('HOME')).toBeInTheDocument()
  })

  it('asks about that day for a past date', () => {
    renderAt('/log/2026-06-15')
    expect(screen.getByText('Monday, June 15')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'How was this day?' })).toBeInTheDocument()
  })

  it('asks about today for the current date', () => {
    renderAt(`/log/${format(new Date(), 'yyyy-MM-dd')}`)
    expect(screen.getByRole('heading', { name: 'How was today?' })).toBeInTheDocument()
  })
})

describe('TodayPage date navigation', () => {
  it('steps back one day with the previous arrow', async () => {
    renderAt('/log/2026-06-15')
    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(screen.getByText(/June 14/)).toBeInTheDocument()
  })

  it('steps forward one day with the next arrow', async () => {
    renderAt('/log/2026-06-15')
    await userEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(screen.getByText(/June 16/)).toBeInTheDocument()
  })

  it('disables the next arrow on today', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
  })

  it('returns to today via the link', async () => {
    renderAt('/log/2026-06-15')
    await userEvent.click(screen.getByRole('button', { name: 'Back to today' }))
    expect(screen.getByText('HOME')).toBeInTheDocument()
  })

  it('hides the link when already on today', () => {
    renderPage()
    expect(screen.queryByRole('button', { name: 'Back to today' })).not.toBeInTheDocument()
  })

  it('jumps to a chosen date with the date picker', async () => {
    renderAt('/log/2026-06-15')
    fireEvent.change(screen.getByLabelText('Choose date'), { target: { value: '2026-06-10' } })
    expect(await screen.findByText(/June 10/)).toBeInTheDocument()
  })
})
