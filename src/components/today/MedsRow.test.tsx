import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MedsRow } from './MedsRow'
import { useMedicationLogs } from '../../hooks/useMedicationLogs'

vi.mock('../../hooks/useMedicationLogs')
const mockLogs = vi.mocked(useMedicationLogs)
const setTaken = vi.fn()
const onEdit = vi.fn()

const med = {
  id: 'm1', user_id: 'u1', name: 'Vitamin D', dose: '1000 IU',
  scheduled_time: '08:00', active: true, created_at: '',
}
const log = { id: 'l1', user_id: 'u1', date: '2026-06-24', medication_id: 'm1', taken: true, taken_at: null, created_at: '' }

beforeEach(() => {
  vi.clearAllMocks()
  setTaken.mockResolvedValue(null)
  mockLogs.mockReturnValue({ logs: [], loading: false, error: null, setTaken })
})

const renderRow = (over: Partial<Parameters<typeof MedsRow>[0]> = {}) =>
  render(<MedsRow date="2026-06-24" medications={[med]} loading={false} error={null} open onToggle={() => {}} onEdit={onEdit} {...over} />)

describe('MedsRow', () => {
  it('shows name, dose and time, and marks a dose taken', async () => {
    renderRow()
    const button = screen.getByRole('button', { name: 'Vitamin D, 1000 IU, 8:00 AM' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(setTaken).toHaveBeenCalledWith('m1', true)
  })
  it('counts doses taken and can undo one', async () => {
    mockLogs.mockReturnValue({ logs: [log], loading: false, error: null, setTaken })
    renderRow()
    expect(screen.getByText('1 of 1 taken')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Vitamin D/ }))
    expect(setTaken).toHaveBeenCalledWith('m1', false)
  })
  it('offers to add medications when there are none', async () => {
    renderRow({ medications: [] })
    expect(screen.getByText('None added')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add medications' }))
    expect(onEdit).toHaveBeenCalled()
  })
  it('shows a loading problem instead of the empty state', () => {
    renderRow({ medications: [], error: 'fetch broke' })
    expect(screen.getByText(/fetch broke/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add medications' })).not.toBeInTheDocument()
  })
  it('says when marking a dose fails', async () => {
    setTaken.mockResolvedValue('upsert failed')
    renderRow()
    await userEvent.click(screen.getByRole('button', { name: /Vitamin D/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('upsert failed')
  })
})
