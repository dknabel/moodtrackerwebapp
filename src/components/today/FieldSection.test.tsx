import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FieldSection } from './FieldSection'
import type { CustomField } from '../../lib/database.types'

const base: Omit<CustomField, 'type' | 'config'> = {
  id: 'f1', user_id: 'u1', name: 'Stress', sort_order: 0,
  active: true, show_in_charts: true, created_at: '',
}

describe('FieldSection', () => {
  it('renders a slider with the field range', () => {
    const field: CustomField = { ...base, type: 'slider', config: { min: 1, max: 5, lowLabel: 'calm', highLabel: 'panicked' } }
    render(<FieldSection field={field} value={3} onChange={() => {}} />)
    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('min', '1')
    expect(slider).toHaveAttribute('max', '5')
    expect(screen.getByText('calm')).toBeInTheDocument()
    expect(screen.getByText('panicked')).toBeInTheDocument()
  })

  it('renders a stepper for number fields and increments', async () => {
    const field: CustomField = { ...base, name: 'Coffee', type: 'number', config: { unit: 'cups' } }
    const onChange = vi.fn()
    render(<FieldSection field={field} value={2} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Increase Coffee' }))
    expect(onChange).toHaveBeenCalledWith(3)
    expect(screen.getByRole('button', { name: 'Decrease Coffee' })).toBeInTheDocument()
  })

  it('offers Yes and No for toggle fields, with neither chosen until answered', async () => {
    const field: CustomField = { ...base, name: 'Meditated', type: 'toggle', config: {} }
    const onChange = vi.fn()
    render(<FieldSection field={field} value={null} onChange={onChange} />)
    const no = screen.getByRole('button', { name: 'No' })
    expect(no).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Yes' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(no)
    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('renders a textarea for text fields', async () => {
    const field: CustomField = { ...base, name: 'Notes', type: 'text', config: {} }
    const onChange = vi.fn()
    render(<FieldSection field={field} value="" onChange={onChange} />)
    await userEvent.type(screen.getByRole('textbox'), 'a')
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('renders tag chips and toggles selection', async () => {
    const field: CustomField = { ...base, name: 'Triggers', type: 'tags', config: { options: ['work', 'family'] } }
    const onChange = vi.fn()
    render(<FieldSection field={field} value={['work']} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'work' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'family' }))
    expect(onChange).toHaveBeenCalledWith(['work', 'family'])
    await userEvent.click(screen.getByRole('button', { name: 'work' }))
    expect(onChange).toHaveBeenCalledWith([])
  })

  it('treats an incompatible stored value as not set', () => {
    const field: CustomField = { ...base, type: 'slider', config: { min: 1, max: 10 } }
    render(<FieldSection field={field} value="was a note" onChange={() => {}} />)
    expect(screen.getByText('Not set')).toBeInTheDocument()
  })

  it('records the middle value when an unset slider is tapped without moving it', () => {
    const field: CustomField = { ...base, type: 'slider', config: { min: 1, max: 10 } }
    const onChange = vi.fn()
    render(<FieldSection field={field} value={null} onChange={onChange} />)
    fireEvent.click(screen.getByRole('slider'))
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('can record zero for an unset number', async () => {
    const field: CustomField = { ...base, name: 'Meals', type: 'number', config: {} }
    const onChange = vi.fn()
    render(<FieldSection field={field} value={null} onChange={onChange} />)
    expect(screen.getByText('Not set')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Decrease Meals' }))
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it.each([
    ['slider', 7], ['number', 0], ['toggle', false],
  ] as const)('clears an answered %s back to not set', async (type, value) => {
    const field: CustomField = { ...base, type, config: {} }
    const onChange = vi.fn()
    render(<FieldSection field={field} value={value} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Clear Stress' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('offers no clear button while unset', () => {
    const field: CustomField = { ...base, type: 'slider', config: {} }
    render(<FieldSection field={field} value={null} onChange={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Clear Stress' })).not.toBeInTheDocument()
  })
})
