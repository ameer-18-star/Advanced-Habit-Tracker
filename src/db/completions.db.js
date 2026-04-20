import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Log or update a completion for a habit on a date
export async function logCompletion(habitId, scheduledDate, data) {
  const existing = await db.completions
    .filter(c => c.habit_id === habitId && c.scheduled_date === scheduledDate)
    .first()

  const now = new Date().toISOString()

  if (existing) {
    await db.completions.update(existing.id, {
      ...data,
      updated_at: now,
    })
    return existing.id
  } else {
    const id = uuidv4()
    await db.completions.add({
      id,
      habit_id: habitId,
      scheduled_date: scheduledDate,
      ...data,
      created_at: now,
    })
    return id
  }
}

// Get a single completion for a habit on a date
export async function getCompletion(habitId, dateStr) {
  return db.completions
    .filter(c => c.habit_id === habitId && c.scheduled_date === dateStr)
    .first()
}

// Get all completions for a specific date
export async function getCompletionsForDate(dateStr) {
  return db.completions
    .where('scheduled_date')
    .equals(dateStr)
    .toArray()
}

// Get completions for a habit — optionally filtered by date range
export async function getCompletionsForHabit(habitId, fromDate, toDate) {
  if (fromDate && toDate) {
    return db.completions
      .filter(c =>
        c.habit_id === habitId &&
        c.scheduled_date >= fromDate &&
        c.scheduled_date <= toDate
      )
      .toArray()
  }
  // No date range — return all completions for this habit
  return db.completions
    .where('habit_id')
    .equals(habitId)
    .sortBy('scheduled_date')
}

// Get all completions between two dates
export async function getCompletionsInRange(fromDate, toDate) {
  return db.completions
    .filter(c =>
      c.scheduled_date >= fromDate &&
      c.scheduled_date <= toDate
    )
    .toArray()
}

// Delete a single completion record
export async function deleteCompletion(id) {
  await db.completions.delete(id)
}

// Calculate streak for a habit
export async function calculateStreak(habitId) {
  const completions = await db.completions
    .filter(c => c.habit_id === habitId && c.status === 'completed')
    .toArray()

  if (completions.length === 0) return { current: 0, best: 0 }

  const dates = [...new Set(completions.map(c => c.scheduled_date))]
    .sort()
    .reverse()

  let best   = 1
  let streak = 1
  for (let i = 1; i < dates.length; i++) {
    const diff =
      (new Date(dates[i - 1]) - new Date(dates[i])) / 86400000
    if (diff === 1) {
      streak++
      if (streak > best) best = streak
    } else {
      streak = 1
    }
  }

  const today     = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000)
    .toISOString().split('T')[0]

  let current = 0
  if (dates[0] === today || dates[0] === yesterday) {
    current = 1
    for (let i = 1; i < dates.length; i++) {
      const diff =
        (new Date(dates[i - 1]) - new Date(dates[i])) / 86400000
      if (diff === 1) current++
      else break
    }
  }

  return { current, best }
}