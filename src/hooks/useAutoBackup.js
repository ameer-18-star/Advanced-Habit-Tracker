import { useEffect, useRef } from 'react'
import { useAppStore } from '../store/index'
import {
  isSignedIn,
  uploadToDrive,
} from '../utils/googleDrive'
import { exportBackup } from '../db/backup.db'
import { format } from 'date-fns'

export function useAutoBackup() {
  const { settings, updateSettings } = useAppStore()
  const hasRunRef = useRef(false)

  useEffect(() => {
    if (!settings.autoBackupEnabled) return
    if (!isSignedIn()) return
    if (hasRunRef.current) return

    // Check if we already backed up today
    const lastBackup = settings.lastDriveBackup
    const today      = format(new Date(), 'yyyy-MM-dd')

    if (lastBackup) {
      const lastDate = lastBackup.split('T')[0]
      if (lastDate === today) return
    }

    hasRunRef.current = true

    // Run backup after 5 seconds to not block startup
    const timer = setTimeout(async () => {
      try {
        const json = await exportBackup()
        await uploadToDrive(json)
        const now = new Date().toISOString()
        updateSettings({ lastDriveBackup: now })
        console.log('Auto backup completed:', now)
      } catch (err) {
        console.warn('Auto backup failed:', err.message)
      }
    }, 5000)

    return () => clearTimeout(timer)
  }, [settings.autoBackupEnabled, settings.lastDriveBackup])
}