import { format, subDays } from 'date-fns'
import { fetchAllRows } from './fetchAll'
import { supabase } from './supabase'
import type { CustomField, DailyLog, FieldValue, Medication, MedicationLog } from './database.types'

export type ExportRange = '30' | '90' | 'all'

export interface ExportData {
  logs: DailyLog[]
  medications: Medication[]
  medLogs: MedicationLog[]
  fields: CustomField[]
  fieldValues: FieldValue[]
}

export async function fetchExportData(range: ExportRange): Promise<ExportData> {
  const today = format(new Date(), 'yyyy-MM-dd')

  const from = range === 'all'
    ? null
    : format(subDays(new Date(), range === '30' ? 30 : 90), 'yyyy-MM-dd')

  const history = <T>(table: string, newestFirst = false) =>
    fetchAllRows<T>((start, end) => {
      const query = supabase.from(table).select('*', { count: 'exact' }).lte('date', today)
      return (from ? query.gte('date', from) : query)
        .order('date', { ascending: !newestFirst })
        .order('id')
        .range(start, end)
    })

  const [logsRes, medsRes, medLogsRes, fieldsRes, valuesRes] = await Promise.all([
    history<DailyLog>('daily_logs', true),
    supabase
      .from('medications')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: true }),
    history<MedicationLog>('medication_logs'),
    supabase.from('custom_fields').select('*').order('sort_order', { ascending: true }),
    history<FieldValue>('field_values'),
  ])

  const error =
    logsRes.error ?? medsRes.error ?? medLogsRes.error ?? fieldsRes.error ?? valuesRes.error
  if (error) throw new Error(error.message)

  return {
    logs: logsRes.data ?? [],
    medications: medsRes.data ?? [],
    medLogs: medLogsRes.data ?? [],
    fields: fieldsRes.data ?? [],
    fieldValues: valuesRes.data ?? [],
  }
}
