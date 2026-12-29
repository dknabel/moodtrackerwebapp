import { describe, it, expect, vi } from 'vitest'
import { fetchAllRows } from './fetchAll'

/** A server holding `total` rows that never returns more than `cap` at once. */
const server = (total: number, cap = 1000) => {
  const rows = Array.from({ length: total }, (_, i) => ({ id: i }))
  return vi.fn((from: number, to: number) =>
    Promise.resolve({ data: rows.slice(from, Math.min(to + 1, from + cap)), error: null, count: total }))
}

describe('fetchAllRows', () => {
  it('collects every row past the 1,000 row limit', async () => {
    const page = server(2500)
    const { data } = await fetchAllRows(page)
    expect(data).toHaveLength(2500)
    expect(new Set(data!.map(r => r.id)).size).toBe(2500)
    expect(page.mock.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
  })

  it('still collects every row when the server limit is lower', async () => {
    const { data } = await fetchAllRows(server(700, 300))
    expect(data).toHaveLength(700)
  })

  it('makes one request when everything fits', async () => {
    const page = server(1000)
    await fetchAllRows(page)
    expect(page).toHaveBeenCalledTimes(1)
  })

  it('returns no rows for an empty table', async () => {
    expect(await fetchAllRows(server(0))).toEqual({ data: [], error: null })
  })

  it('stops if rows are deleted while loading', async () => {
    const page = vi.fn()
      .mockResolvedValueOnce({ data: [{ id: 1 }], error: null, count: 5 })
      .mockResolvedValue({ data: [], error: null, count: 1 })
    expect((await fetchAllRows(page)).data).toEqual([{ id: 1 }])
  })

  it('reports an error instead of partial rows', async () => {
    const page = vi.fn()
      .mockResolvedValueOnce({ data: [{ id: 1 }], error: null, count: 2 })
      .mockResolvedValueOnce({ data: null, error: { message: 'timeout' }, count: null })
    expect(await fetchAllRows(page)).toEqual({ data: null, error: { message: 'timeout' } })
  })
})
