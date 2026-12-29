import { supabase } from '../lib/supabase'
import type { DailyLog } from '../lib/database.types'
import { fetchAllRows } from '../lib/fetchAll'
import { useSupabaseQuery } from './useSupabaseQuery'

export function useLogs(fromDate: string, toDate: string) {
  const { data, loading, error } = useSupabaseQuery<DailyLog[]>(
    `daily_logs:${fromDate}:${toDate}`,
    () =>
      fetchAllRows((from, to) =>
        supabase
          .from('daily_logs')
          .select('*', { count: 'exact' })
          .gte('date', fromDate)
          .lte('date', toDate)
          .order('date', { ascending: false })
          .order('id')
          .range(from, to))
  )

  return { logs: data ?? [], loading, error }
}
