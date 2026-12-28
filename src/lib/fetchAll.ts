const PAGE = 1000

interface PageResponse<T> {
  data: T[] | null
  error: { message: string } | null
  count: number | null
}

/**
 * Loads every row of a query. The database caps rows per request, so a year of
 * answers would otherwise be cut short without any error. The query must have a
 * stable order and ask for `count: 'exact'`.
 */
export async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<PageResponse<T>>
): Promise<{ data: T[] | null; error: { message: string } | null }> {
  const rows: T[] = []
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + PAGE - 1)
    if (error) return { data: null, error }
    if (!data || data.length === 0) break
    rows.push(...data)
    if (count === null ? data.length < PAGE : rows.length >= count) break
  }
  return { data: rows, error: null }
}
