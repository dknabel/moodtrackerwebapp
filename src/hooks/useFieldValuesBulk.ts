import { supabase } from '../lib/supabase'
import type { FieldValue } from '../lib/database.types'
import { fetchAllRows } from '../lib/fetchAll'
import { useSupabaseQuery } from './useSupabaseQuery'

/** Every saved answer in a date range, or only one field's when `fieldId` is given. */
export function useFieldValuesBulk(fromDate: string, toDate: string, fieldId?: string) {
  const { data, loading, error } = useSupabaseQuery<FieldValue[]>(
    `field_values:${fromDate}:${toDate}:${fieldId ?? 'all'}`,
    () =>
      fetchAllRows((from, to) => {
        const query = supabase
          .from('field_values')
          .select('*', { count: 'exact' })
          .gte('date', fromDate)
          .lte('date', toDate)
        return (fieldId ? query.eq('field_id', fieldId) : query)
          .order('date')
          .order('id')
          .range(from, to)
      })
  )

  return { values: data ?? [], loading, error }
}
