import { db } from './database'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'

// Log a completed pomodoro session
export async function logPomodoro(habitId, habitName, habitIcon) {
  const id    = uuidv4()
  const now   = new Date().toISOString()
  const today = format(new Date(), 'yyyy-MM-dd')

  await db.pomodoros.add({
    id,
    habit_id:   habitId   || null,
    habit_name: habitName || 'Free Session',
    habit_icon: habitIcon || '🍅',
    date:       today,
    created_at: now,
  })
  return id
}

// Get all pomodoros for a specific date
export async function getPomodorosForDate(date) {
  return db.pomodoros
    .where('date')
    .equals(date)
    .toArray()
}

// Get pomodoros for a date range
export async function getPomodorosInRange(fromDate, toDate) {
  return db.pomodoros
    .filter(p => p.date >= fromDate && p.date <= toDate)
    .toArray()
}

// Get pomodoro count for a habit on a specific date
export async function getHabitPomodoroCount(habitId, date) {
  const rows = await db.pomodoros
    .filter(p =>
      p.habit_id === habitId &&
      p.date     === date
    )
    .toArray()
  return rows.length
}

// Delete a pomodoro entry
export async function deletePomodoro(id) {
  await db.pomodoros.delete(id)
}

// Get weekly pomodoro counts grouped by date
export async function getWeeklyPomodoros(fromDate, toDate) {
  const rows = await getPomodorosInRange(fromDate, toDate)
  const map  = {}
  rows.forEach(p => {
    map[p.date] = (map[p.date] || 0) + 1
  })
  return map
}