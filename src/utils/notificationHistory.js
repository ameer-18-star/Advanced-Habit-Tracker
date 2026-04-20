/**
 * notificationHistory.js
 * Logs every fired notification to localStorage.
 * Max 200 entries, auto-trims oldest.
 */

const KEY      = 'habit-tracker-notif-history'
const MAX_LOGS = 200

export function logNotification({ title, body, tag, habitId, type }) {
  try {
    const history = getNotificationHistory()
    const entry   = {
      id:        Date.now(),
      title,
      body,
      tag:       tag || '',
      habitId:   habitId || null,
      type:      type || 'reminder',   // reminder | missed | streak | summary | weekly
      firedAt:   new Date().toISOString(),
      completed: false,   // updated later if habit gets completed
    }

    history.unshift(entry)

    // Trim to max
    if (history.length > MAX_LOGS) history.splice(MAX_LOGS)

    localStorage.setItem(KEY, JSON.stringify(history))
    return entry
  } catch {
    return null
  }
}

export function getNotificationHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function markNotificationCompleted(habitId, date) {
  try {
    const history = getNotificationHistory()
    const dateStr = date || new Date().toISOString().split('T')[0]

    let changed = false
    history.forEach(entry => {
      if (
        entry.habitId === habitId &&
        entry.firedAt.startsWith(dateStr) &&
        !entry.completed
      ) {
        entry.completed = true
        changed         = true
      }
    })

    if (changed) localStorage.setItem(KEY, JSON.stringify(history))
  } catch {}
}

export function clearNotificationHistory() {
  localStorage.removeItem(KEY)
}