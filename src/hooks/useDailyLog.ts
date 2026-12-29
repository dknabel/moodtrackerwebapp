import { useRef } from 'react'
import { supabase } from '../lib/supabase'
import type { DailyLog, DailyLogUpdate } from '../lib/database.types'
import { useSupabaseQuery } from './useSupabaseQuery'

export function useDailyLog(date: string) {
  const { data: log, loading, error, mutate } = useSupabaseQuery<DailyLog | null>(
    `daily_log:${date}`,
    () => supabase.from('daily_logs').select('*').eq('date', date).maybeSingle()
  )

  // Saves queue up behind each other, so `log` can predate the row the save before this one wrote.
  const sentFor = useRef<string | null>(null)

  const save = async (values: DailyLogUpdate) => {
    const { data } = await supabase.auth.getUser()
    const user = data?.user
    if (!user) return { error: 'Not authenticated' }

    // An empty row would say nothing, so only write one to clear a row that may already exist.
    const isEmpty = Object.values(values).every(v => v === null || v === undefined)
    if (isEmpty && !log && sentFor.current !== date) return { error: null }
    sentFor.current = date

    const record = { ...values, user_id: user.id, date }
    const { data: saved, error } = await supabase
      .from('daily_logs')
      .upsert(record, { onConflict: 'user_id,date' })
      .select()
      .single()
    if (error) return { error: error.message }
    mutate(() => saved)
    return { error: null }
  }

  return { log: log ?? null, loading, error, save }
}
