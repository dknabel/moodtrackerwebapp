import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RemindersPage } from './RemindersPage'
import type { Reminder, Medication } from '../../lib/database.types'

const dailyReminder: Reminder = {
  id: 'r1', user_id: 'u1', kind: 'daily_log', medication_id: null,
  time: '21:00', label: 'Evening check-in', enabled: true, created_at: '',
}
const med: Medication = {
  id: 'm1', user_id: 'u1', name: 'Lithium', dose: '300mg',
  scheduled_time: '08:00', active: true, created_at: '',
}
const medReminder: Reminder = {
  id: 'r2', user_id: 'u1', kind: 'medication', medication_id: 'm1',
  time: '08:00', label: null, enabled: true, created_at: '',
}

const mockAddReminder = vi.fn().mockResolvedValue(null)
const mockUpdateReminder = vi.fn().mockResolvedValue(null)
const mockDeleteReminder = vi.fn().mockResolvedValue(null)
let remindersState: Reminder[]
let loadError: string | null = null

vi.mock('../../hooks/useReminders', () => ({
  useReminders: () => ({
    reminders: remindersState, loading: false, error: loadError,
    addReminder: mockAddReminder,
    updateReminder: mockUpdateReminder,
    deleteReminder: mockDeleteReminder,
  }),
}))
vi.mock('../../hooks/useMedications', () => ({
  useMedications: () => ({ medications: [med], loading: false, error: null }),
}))

const mockIsNativePlatform = vi.fn(() => true)
const mockRequestPermission = vi.fn().mockResolvedValue(true)
vi.mock('../../lib/notifications', () => ({
  isNativePlatform: () => mockIsNativePlatform(),
  requestNotificationPermission: () => mockRequestPermission(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockIsNativePlatform.mockReturnValue(true)
  mockRequestPermission.mockResolvedValue(true)
  remindersState = [dailyReminder]
  loadError = null
})

const renderPage = () => render(<MemoryRouter><RemindersPage /></MemoryRouter>)
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('switch', { name }))

describe('RemindersPage', () => {
  it('lists check-ins and medications with their times', () => {
    remindersState = [dailyReminder, medReminder]
    renderPage()
    expect(screen.getByRole('button', { name: '9:00 PM Evening check-in' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '8:00 AM Lithium, 300mg' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Lithium at 8:00 AM' })).toBeChecked()
  })

  it('adds a check-in with a message', async () => {
    renderPage()
    click('Add a check-in')
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '09:00' } })
    fireEvent.change(screen.getByLabelText('Message (optional)'), { target: { value: 'Morning check-in' } })
    click('Add check-in')
    await waitFor(() => expect(mockAddReminder).toHaveBeenCalledWith({
      kind: 'daily_log', medication_id: null, time: '09:00', label: 'Morning check-in',
    }))
    await waitFor(() => expect(screen.queryByLabelText('Time')).not.toBeInTheDocument())
  })

  it('writes an edit once, only when saved', async () => {
    renderPage()
    click(/Evening check-in/)
    const message = screen.getByLabelText('Message (optional)')
    message.focus()
    fireEvent.change(message, { target: { value: 'E' } })
    fireEvent.change(message, { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '20:15' } })
    expect(mockUpdateReminder).not.toHaveBeenCalled()
    click('Save changes')
    await waitFor(() => expect(mockUpdateReminder).toHaveBeenCalledWith('r1', { time: '20:15', label: null }))
    expect(mockUpdateReminder).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByRole('button', { name: /Evening check-in/ })).toHaveFocus())
  })

  it('deletes a check-in only after confirming', async () => {
    renderPage()
    click(/Evening check-in/)
    click('Delete check-in')
    expect(mockDeleteReminder).not.toHaveBeenCalled()
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(mockDeleteReminder).toHaveBeenCalledWith('r1'))
  })

  it('turns on a medication reminder at its scheduled time', async () => {
    remindersState = []
    renderPage()
    toggle('Lithium at 8:00 AM')
    await waitFor(() => expect(mockAddReminder).toHaveBeenCalledWith({
      kind: 'medication', medication_id: 'm1', time: '08:00', label: null,
    }))
  })

  it('turns an existing reminder off without asking for permission', async () => {
    remindersState = [medReminder]
    renderPage()
    toggle('Lithium at 8:00 AM')
    await waitFor(() => expect(mockUpdateReminder).toHaveBeenCalledWith('r2', { enabled: false }))
    expect(mockRequestPermission).not.toHaveBeenCalled()
  })

  it('explains what to do when notifications are refused', async () => {
    remindersState = []
    mockRequestPermission.mockResolvedValue(false)
    renderPage()
    toggle('Lithium at 8:00 AM')
    expect(await screen.findByRole('alert')).toHaveTextContent(/Settings/)
    expect(mockAddReminder).not.toHaveBeenCalled()
  })

  it('says when a change could not be saved and keeps the form open', async () => {
    mockUpdateReminder.mockResolvedValueOnce('offline')
    renderPage()
    click(/Evening check-in/)
    click('Save changes')
    expect(await screen.findByRole('alert')).toHaveTextContent('offline')
    expect(screen.getByLabelText('Time')).toBeInTheDocument()
  })

  it('on the website, disables switches, says why, and still adds check-ins', async () => {
    mockIsNativePlatform.mockReturnValue(false)
    renderPage()
    expect(screen.getByText('Reminders arrive on your phone. Turn them on in the iPhone or Android app.')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Lithium at 8:00 AM' })).toBeDisabled()
    click('Add a check-in')
    click('Add check-in')
    await waitFor(() => expect(mockAddReminder).toHaveBeenCalled())
    expect(mockRequestPermission).not.toHaveBeenCalled()
  })

  it('says when reminders could not be loaded', () => {
    loadError = 'timeout'
    renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('timeout')
  })
})
