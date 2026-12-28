import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ManageMedsModal } from './ManageMedsModal'
import type { Medication } from '../../lib/database.types'

const med: Medication = {
  id: 'm1', user_id: 'u1', name: 'Lithium', dose: '300mg',
  scheduled_time: '08:00', active: true, created_at: '',
}

const defaultProps = {
  medications: [] as Medication[],
  onAdd: vi.fn().mockResolvedValue(null),
  onUpdate: vi.fn().mockResolvedValue(null),
  onDeactivate: vi.fn().mockResolvedValue(null),
  onClose: vi.fn(),
}

beforeEach(() => vi.clearAllMocks())

describe('ManageMedsModal', () => {
  it('renders a list of medications', () => {
    render(<ManageMedsModal {...defaultProps} medications={[med]} />)
    expect(screen.getByText('Lithium')).toBeInTheDocument()
    expect(screen.getByText('300mg, 8:00 AM')).toBeInTheDocument()
  })

  it('calls onAdd with correct data when add form is submitted', async () => {
    const onAdd = vi.fn().mockResolvedValue(undefined)
    render(<ManageMedsModal {...defaultProps} onAdd={onAdd} />)
    await userEvent.type(screen.getByLabelText('Name'), 'Lamictal')
    await userEvent.type(screen.getByLabelText('Dose'), '100mg')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Lamictal', dose: '100mg' })
    )
  })

  it('does not call onAdd when name or dose is empty', async () => {
    const onAdd = vi.fn()
    render(<ManageMedsModal {...defaultProps} onAdd={onAdd} />)
    await userEvent.type(screen.getByLabelText('Name'), 'Lamictal')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('calls onDeactivate after confirming the dialog', async () => {
    const onDeactivate = vi.fn().mockResolvedValue(null)
    render(<ManageMedsModal {...defaultProps} medications={[med]} onDeactivate={onDeactivate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Lithium' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onDeactivate).not.toHaveBeenCalled()
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove' }))
    expect(onDeactivate).toHaveBeenCalledWith('m1')
  })

  it('does not deactivate when the dialog is cancelled', async () => {
    const onDeactivate = vi.fn().mockResolvedValue(null)
    render(<ManageMedsModal {...defaultProps} medications={[med]} onDeactivate={onDeactivate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Lithium' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    expect(onDeactivate).not.toHaveBeenCalled()
  })

  it('shows the error when deactivation fails', async () => {
    const onDeactivate = vi.fn().mockResolvedValue('RLS violation')
    render(<ManageMedsModal {...defaultProps} medications={[med]} onDeactivate={onDeactivate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Lithium' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove' }))
    expect(await screen.findByText(/RLS violation/)).toBeInTheDocument()
    expect(screen.getByDisplayValue('Lithium')).toBeInTheDocument()
  })

  it('calls onClose when Close button is clicked', async () => {
    const onClose = vi.fn()
    render(<ManageMedsModal {...defaultProps} onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('enters edit mode and calls onUpdate on save', async () => {
    const onUpdate = vi.fn().mockResolvedValue(null)
    render(<ManageMedsModal {...defaultProps} medications={[med]} onUpdate={onUpdate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Lithium' }))
    // clear dose field and type new value
    const doseInput = screen.getByDisplayValue('300mg')
    await userEvent.clear(doseInput)
    await userEvent.type(doseInput, '600mg')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onUpdate).toHaveBeenCalledWith('m1', expect.objectContaining({ dose: '600mg' }))
  })

  it('stays in edit mode and shows the error when saving fails', async () => {
    const onUpdate = vi.fn().mockResolvedValue('update failed')
    render(<ManageMedsModal {...defaultProps} medications={[med]} onUpdate={onUpdate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Lithium' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText(/update failed/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })

  it('closes when Escape is pressed', async () => {
    const onClose = vi.fn()
    render(<ManageMedsModal {...defaultProps} onClose={onClose} />)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('does not save an edit without a name or dose', async () => {
    const onUpdate = vi.fn()
    render(<ManageMedsModal {...defaultProps} medications={[med]} onUpdate={onUpdate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Lithium' }))
    await userEvent.clear(screen.getByLabelText('Dose'))
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })
})
