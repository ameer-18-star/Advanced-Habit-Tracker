import { useEffect } from 'react'
import { useAppStore } from '../store/index'

const REMINDER_KEY    = 'habit-tracker-last-backup-date'
const REMINDER_DAYS   = 7   // warn after 7 days
const SNOOZE_KEY      = 'habit-tracker-backup-snooze'
const SNOOZE_HOURS    = 24  // snooze for 24 hours

export function useBackupReminder() {
  const { addToast, settings } = useAppStore()

  useEffect(() => {
    // Only run once after a 3s delay so it doesn't block startup
    const timer = setTimeout(() => checkAndRemind(), 3000)
    return () => clearTimeout(timer)
  }, [])

  function checkAndRemind() {
    // Check if snoozed
    const snooze = localStorage.getItem(SNOOZE_KEY)
    if (snooze && Date.now() < Number(snooze)) return

    const lastBackup = localStorage.getItem(REMINDER_KEY)
      || settings?.lastDriveBackup
      || null

    if (!lastBackup) {
      // Never backed up
      showReminder('never')
      return
    }

    const daysSince = Math.floor(
      (Date.now() - new Date(lastBackup).getTime()) / 86_400_000
    )

    if (daysSince >= REMINDER_DAYS) {
      showReminder(daysSince)
    }
  }

  function showReminder(daysSince) {
    const message = daysSince === 'never'
      ? "📦 You've never backed up your data. Back up now to keep it safe!"
      : `📦 No backup in ${daysSince} days. Consider backing up your habits.`

    addToast({
      type:      'warning',
      message,
      icon:      '💾',
      duration:  12000,
      action: {
        label:   'Back Up Now',
        onClick: () => {
          window.location.hash = '#/settings'
        },
      },
      onSnooze: () => {
        // Snooze for 24 hours
        localStorage.setItem(
          SNOOZE_KEY,
          String(Date.now() + SNOOZE_HOURS * 3_600_000)
        )
      },
    })
  }
}

// Call this whenever a backup succeeds — records the date
export function recordBackupDate() {
  localStorage.setItem(REMINDER_KEY, new Date().toISOString())
  localStorage.removeItem(SNOOZE_KEY)
}