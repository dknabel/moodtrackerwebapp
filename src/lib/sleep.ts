import { formatTime } from './dates'

export function calculateSleepHours(bedtime: string, wakeTime: string): number {
  const [bedH, bedM] = bedtime.split(':').map(Number)
  const [wakeH, wakeM] = wakeTime.split(':').map(Number)

  const bedMinutes = bedH * 60 + bedM
  const rawWakeMinutes = wakeH * 60 + wakeM
  const wakeMinutes = rawWakeMinutes < bedMinutes ? rawWakeMinutes + 24 * 60 : rawWakeMinutes

  const hours = (wakeMinutes - bedMinutes) / 60
  return Math.round(hours * 10) / 10
}

export interface SleepValues {
  bedtime: string
  wake_time: string
  sleep_hours: number | null
  /** 1 to 5; null means not answered yet. */
  sleep_quality: number | null
  tonight_bedtime: string
}

export function formatHours(hours: number): string {
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
}

/** Whether sleep was answered. A bedtime alone doesn't count: it is filled in from the night before. */
export function hasSleepAnswer(
  v: { wake_time: string | null; sleep_hours: number | null; sleep_quality: number | null; tonight_bedtime: string | null }
): boolean {
  return v.sleep_hours !== null || v.sleep_quality !== null || Boolean(v.wake_time) || Boolean(v.tonight_bedtime)
}

/** Short form of the sleep answers; empty when nothing is filled in. */
export function sleepSummary(v: SleepValues): string {
  const hours = v.sleep_hours === null ? '' : formatHours(v.sleep_hours)
  const quality = v.sleep_quality === null ? '' : `quality ${v.sleep_quality} of 5`
  if (hours && quality) return `${hours}, ${quality}`
  if (hours) return hours
  if (quality) return `Quality ${v.sleep_quality} of 5`
  if (v.wake_time) return `Up at ${formatTime(v.wake_time)}`
  return v.tonight_bedtime ? `Bed at ${formatTime(v.tonight_bedtime)}` : ''
}
