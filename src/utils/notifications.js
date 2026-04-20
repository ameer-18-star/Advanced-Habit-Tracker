/**
 * Browser Notification API wrapper
 * Handles permission requests and notification firing
 */

// Request notification permission from the browser
export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('Browser does not support notifications')
    return 'denied'
  }

  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied')  return 'denied'

  const result = await Notification.requestPermission()
  return result
}

// Check current permission status
export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported'
  return Notification.permission
}

// Fire a notification
export function fireNotification({
  title,
  body,
  icon  = '/favicon.ico',
  tag,
  data  = {},
  onClick,
}) {
  if (!('Notification' in window)) return null
  if (Notification.permission !== 'granted') return null

  try {
    const notification = new Notification(title, {
      body,
      icon,
      tag,
      data,
      requireInteraction: false,
    })

    if (onClick) {
      notification.onclick = () => {
        window.focus()
        onClick(data)
        notification.close()
      }
    }

    // Auto close after 8 seconds
    setTimeout(() => notification.close(), 8000)

    return notification
  } catch (err) {
    console.warn('Notification error:', err)
    return null
  }
}

// Format time string HH:MM to display format
export function formatReminderTime(timeStr) {
  if (!timeStr) return ''
  const [h, m] = timeStr.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour   = h % 12 || 12
  return `${hour}:${String(m).padStart(2, '0')} ${period}`
}

// Check if current time matches a HH:MM reminder time
// within a 1-minute window
export function isReminderTime(reminderTime) {
  if (!reminderTime) return false
  const now     = new Date()
  const nowH    = now.getHours()
  const nowM    = now.getMinutes()
  const [rH, rM] = reminderTime.split(':').map(Number)
  return nowH === rH && nowM === rM
}

// Get today's date string
export function getTodayStr() {
  return new Date().toISOString().split('T')[0]
}