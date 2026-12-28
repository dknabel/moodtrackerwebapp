import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sheet } from './Sheet'

describe('Sheet', () => {
  it('is a labelled dialog that closes by button and by Escape', async () => {
    const onClose = vi.fn()
    render(<Sheet title="Edit medications" onClose={onClose}>content</Sheet>)
    expect(screen.getByRole('dialog', { name: 'Edit medications' })).toHaveTextContent('content')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
