// src/hooks/useNotificationSync.ts
import { useEffect } from 'react'
import { App as CapacitorApp } from '@capacitor/app'
import { supabase } from '../lib/supabase'
import type { Reminder, Medication } from '../lib/database.types'
import { isNativePlatform, syncScheduledNotifications, type ScheduledReminder } from '../lib/notifications'

export function buildScheduledReminders(reminders: Reminder[], medications: Medication[]): ScheduledReminder[] {
  return reminders
    .filter(reminder => reminder.enabled)
    .flatMap(reminder => {
      if (reminder.kind === 'medication') {
        const medication = medications.find(m => m.id === reminder.medication_id)
        if (!medication) return []
        return [{
          id: reminder.id,
          time: reminder.time,
          title: 'Medication reminder',
          body: `Time to take ${medication.name}`,
        }]
      }
      return [{
        id: reminder.id,
        time: reminder.time,
        title: reminder.label || 'Daily check-in',
        body: "Time to log today's mood",
      }]
    })
}

let signedOut = false

async function reconcile(): Promise<void> {
  if (signedOut) return syncScheduledNotifications([])
  const [reminders, medications] = await Promise.all([
    supabase.from('reminders').select('*'),
    supabase.from('medications').select('*').eq('active', true),
  ])
  // A failed load is not an empty list: keep what the phone already has scheduled.
  if (reminders.error || medications.error) return
  // Signing out while these loaded: the pass that follows clears the phone.
  if (signedOut) return
  await syncScheduledNotifications(buildScheduledReminders(reminders.data ?? [], medications.data ?? []))
}

let running: Promise<void> | null = null
let runAgain = false

async function reconcileUntilCurrent(): Promise<void> {
  do {
    runAgain = false
    try {
      await reconcile()
    } catch (error) {
      console.error('Could not update scheduled notifications', error)
    }
  } while (runAgain)
  running = null
}

/**
 * Makes the phone's scheduled notifications match the saved reminders. Each pass cancels and
 * reschedules everything, so passes never overlap; a call during one adds a final fresh pass.
 */
export function refreshNotifications(): Promise<void> {
  if (!isNativePlatform()) return Promise.resolve()
  if (running) runAgain = true
  else running = reconcileUntilCurrent()
  return running
}

export function useNotificationSync(): void {
  useEffect(() => {
    if (!isNativePlatform()) return

    signedOut = false
    void refreshNotifications()

    let listener: { remove: () => void } | null = null
    void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) return
      void refreshNotifications()
    }).then(handle => {
      listener = handle
    })
    // This runs on sign-out: the reminders name medications, so they must not stay on the phone.
    return () => {
      listener?.remove()
      signedOut = true
      void refreshNotifications()
    }
  }, [])
}
