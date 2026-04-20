import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Save a completed timer session
export async function saveTimerSession(session) {
  const id  = uuidv4()
  const now = new Date().toISOString()
  await db.timerSessions.add({
    id,
    habit_id:     session.habit_id     || null,
    habit_name:   session.habit_name   || 'Free Session',
    habit_icon:   session.habit_icon   || '⏱️',
    session_type: session.session_type || 'focus',
    duration_seconds: session.duration_seconds || 0,
    completed:    session.completed    ?? true,
    started_at:   session.started_at   || now,
    ended_at:     now,
    date:         session.date         || now.slice(0, 10),
    created_at:   now,
  })
  return id
}

// Get all timer sessions
export async function getAllTimerSessions() {
  return db.timerSessions
    .orderBy('created_at')
    .reverse()
    .toArray()
}

// Get sessions in a date range
export async function getTimerSessionsInRange(fromDate, toDate) {
  return db.timerSessions
    .filter(s => s.date >= fromDate && s.date <= toDate)
    .toArray()
}

// Delete a session
export async function deleteTimerSession(id) {
  await db.timerSessions.delete(id)
}

// Get total focus seconds for a date range
export async function getTotalFocusSeconds(fromDate, toDate) {
  const sessions = await getTimerSessionsInRange(fromDate, toDate)
  return sessions
    .filter(s => s.session_type === 'focus' && s.completed)
    .reduce((sum, s) => sum + (s.duration_seconds || 0), 0)
}