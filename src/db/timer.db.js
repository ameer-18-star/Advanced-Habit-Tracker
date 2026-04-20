import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Save a completed timer session
export async function saveTimerSession(data) {
  const id = uuidv4()
  await db.timer_sessions.add({
    id,
    ...data,
    created_at: new Date().toISOString(),
  })
  return id
}

// Get all timer sessions sorted newest first
export async function getAllTimerSessions() {
  const sessions = await db.timer_sessions.toArray()
  return sessions.sort(
    (a, b) => new Date(b.started_at) - new Date(a.started_at)
  )
}

// Get timer sessions filtered by type
export async function getSessionsByType(type) {
  const sessions = await db.timer_sessions
    .filter(s => s.session_type === type)
    .toArray()
  return sessions.sort(
    (a, b) => new Date(b.started_at) - new Date(a.started_at)
  )
}

// Get timer sessions linked to a specific habit
export async function getSessionsByHabit(habitId) {
  const sessions = await db.timer_sessions
    .filter(s => s.habit_id === habitId)
    .toArray()
  return sessions.sort(
    (a, b) => new Date(b.started_at) - new Date(a.started_at)
  )
}

// Get sessions in a date range
export async function getSessionsInRange(fromDate, toDate) {
  return db.timer_sessions
    .filter(s => {
      const d = s.started_at?.split('T')[0]
      return d >= fromDate && d <= toDate
    })
    .toArray()
}

// Update session label, notes, or habit link
export async function updateTimerSession(id, data) {
  await db.timer_sessions.update(id, data)
}

// Delete a session
export async function deleteTimerSession(id) {
  await db.timer_sessions.delete(id)
}

// Get overall timer statistics
export async function getTimerStats() {
  const sessions = await db.timer_sessions.toArray()

  const totalSeconds = sessions.reduce(
    (sum, s) => sum + (s.duration_seconds || 0),
    0
  )

  const byType = sessions.reduce((acc, s) => {
    acc[s.session_type] = (acc[s.session_type] || 0) + 1
    return acc
  }, {})

  const avgSeconds =
    sessions.length > 0
      ? Math.round(totalSeconds / sessions.length)
      : 0

  // Most used habit with timer
  const habitCounts = {}
  for (const s of sessions) {
    if (s.habit_id) {
      habitCounts[s.habit_id] = (habitCounts[s.habit_id] || 0) + 1
    }
  }

  return {
    totalSessions: sessions.length,
    totalSeconds,
    avgSeconds,
    byType,
    habitCounts,
  }
}

// Save a timer preset (countdown or interval config)
export async function saveTimerPreset(preset) {
  const id = uuidv4()
  const existing = await db.settings.get('timer-presets')
  const presets = existing?.value || []
  presets.push({ id, ...preset })
  await db.settings.put({ id: 'timer-presets', value: presets })
  return id
}

// Get all saved timer presets
export async function getTimerPresets() {
  const record = await db.settings.get('timer-presets')
  return record?.value || []
}

// Delete a timer preset
export async function deleteTimerPreset(presetId) {
  const record = await db.settings.get('timer-presets')
  if (!record) return
  const filtered = (record.value || []).filter(p => p.id !== presetId)
  await db.settings.put({ id: 'timer-presets', value: filtered })
}