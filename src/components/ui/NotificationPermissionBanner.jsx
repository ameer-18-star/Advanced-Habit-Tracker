import { useState, useEffect } from 'react'
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '../../utils/notifications'

export default function NotificationPermissionBanner() {
  const [permission, setPermission] = useState(
    getNotificationPermission()
  )
  const [dismissed, setDismissed] = useState(
    localStorage.getItem('notif-banner-dismissed') === 'true'
  )

  useEffect(() => {
    setPermission(getNotificationPermission())
  }, [])

  // Only show if permission is not yet granted and not dismissed
  if (permission === 'granted')    return null
  if (permission === 'unsupported') return null
  if (dismissed)                   return null

  async function handleEnable() {
    const result = await requestNotificationPermission()
    setPermission(result)
  }

  function handleDismiss() {
    setDismissed(true)
    localStorage.setItem('notif-banner-dismissed', 'true')
  }

  return (
    <div className='mx-6 mt-4 mb-0 bg-indigo-900/30
      border border-indigo-700/50 rounded-xl p-4
      flex items-center gap-4 animate-fade-in-up'>

      <span className='text-2xl flex-shrink-0'>🔔</span>

      <div className='flex-1 min-w-0'>
        <p className='text-sm font-bold text-white'>
          Enable Notifications
        </p>
        <p className='text-xs text-slate-400 mt-0.5'>
          Get reminders for your habits at the right time
        </p>
      </div>

      <div className='flex items-center gap-2 flex-shrink-0'>
        <button
          onClick={handleEnable}
          className='px-3 py-1.5 bg-indigo-600
            hover:bg-indigo-500 text-white text-xs
            font-bold rounded-lg transition-colors'
        >
          Enable
        </button>
        <button
          onClick={handleDismiss}
          className='text-slate-500 hover:text-slate-300
            transition-colors text-sm'
        >
          ✕
        </button>
      </div>
    </div>
  )
}