import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '../ThemeProvider'
import { MoodPicker } from './MoodPicker'
import type { CustomField, FieldConfig } from '../../lib/database.types'

const field = (config: FieldConfig = { min: 1, max: 10 }): CustomField => ({
  id: 'm', user_id: 'u1', name: 'Mood', type: 'slider', config, sort_order: 0,
  active: true, show_in_charts: true, created_at: '',
})
const setup = (value: number | null, config?: FieldConfig) => {
  const onChange = vi.fn()
  render(<ThemeProvider><MoodPicker field={field(config)} value={value} onChange={onChange} /></ThemeProvider>)
  return onChange
}

describe('MoodPicker', () => {
  it('starts with nothing chosen', () => {
    setup(null)
    const steps = screen.getAllByRole('radio')
    expect(steps).toHaveLength(10)
    steps.forEach(s => expect(s).toHaveAttribute('aria-checked', 'false'))
  })
  it('sets a mood with one tap', async () => {
    const onChange = setup(null)
    await userEvent.click(screen.getByRole('radio', { name: '7 of 10' }))
    expect(onChange).toHaveBeenCalledWith(7)
  })
  it('clears when the chosen mood is tapped again, or with Clear', async () => {
    const onChange = setup(7)
    await userEvent.click(screen.getByRole('radio', { name: '7 of 10' }))
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange.mock.calls).toEqual([[null], [null]])
  })
  it('moves with the arrow keys and stops at the ends', () => {
    const onChange = setup(9)
    fireEvent.keyDown(screen.getByRole('radio', { name: '9 of 10' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith(10)
    fireEvent.keyDown(screen.getByRole('radio', { name: '1 of 10' }), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith(1)
  })
  it('follows a drag without clearing on release', () => {
    const onChange = setup(3)
    const group = screen.getByRole('radiogroup')
    vi.spyOn(group, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100 } as DOMRect)
    fireEvent.pointerDown(group, { clientX: 25 })
    fireEvent.pointerMove(group, { clientX: 85, buttons: 1 })
    expect(onChange).toHaveBeenLastCalledWith(9)
    fireEvent.click(screen.getByRole('radio', { name: '3 of 10' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })
  it('uses the field labels, and a slider for a large range', () => {
    setup(60, { min: 0, max: 100, lowLabel: 'Awful', highLabel: 'Great' })
    expect(screen.getByRole('slider', { name: 'Mood' })).toHaveValue('60')
    expect(screen.getByText('60')).toBeInTheDocument()
    expect(screen.getByText('Awful')).toBeInTheDocument()
  })
})
