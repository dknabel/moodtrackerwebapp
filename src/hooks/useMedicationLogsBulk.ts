import { supabase } from '../lib/supabase'
import type { MedicationLog } from '../lib/database.types'
import { fetchAllRows } from '../lib/fetchAll'
import { useSupabaseQuery } from './useSupabaseQuery'

export function useMedicationLogsBulk(fromDate: string, toDate: string) {
  const { data, loading, error } = useSupabaseQuery<MedicationLog[]>(
    `medication_logs:${fromDate}:${toDate}`,
    () =>
      fetchAllRows((from, to) =>
        supabase
          .from('medication_logs')
          .select('*', { count: 'exact' })
          .gte('date', fromDate)
          .lte('date', toDate)
          .order('date')
          .order('id')
          .range(from, to))
  )

  return { logs: data ?? [], loading, error }
}
