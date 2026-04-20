import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Get all active habits (not archived, not deleted)
export async function getAllHabits() {
  return db.habits
    .filter(h => !h.is_archived && !h.deleted_at)
    .toArray()
}

// Get habits due for a specific date
export async function getHabitsForDate(dateStr) {
  const all = await getAllHabits()
  return all.filter(h => isHabitDueOnDate(h, dateStr))
}

// Check if a habit is due on a given date
export function isHabitDueOnDate(habit, dateStr) {
  const date = new Date(dateStr)
  const start = new Date(habit.start_date)

  // Not started yet
  if (date < start) return false

  // Past end date
  if (habit.end_date && date > new Date(habit.end_date)) return false

  // Currently paused
  if (
    habit.is_paused &&
    habit.paused_until &&
    date <= new Date(habit.paused_until)
  ) return false

  // One time task — only due on its start date
  if (habit.type === 'one_time_task') {
    return habit.start_date === dateStr
  }

  const fc = habit.frequency_config || {}

  switch (habit.frequency_type) {
    case 'daily':
      return true

    case 'weekly': {
      const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
      const dayName = dayNames[date.getDay()]
      return (fc.days || []).includes(dayName)
    }

    case 'monthly': {
      return (fc.days_of_month || []).includes(date.getDate())
    }

    case 'every_n_days': {
      const diffMs = date.getTime() - start.getTime()
      const diffDays = Math.floor(diffMs / 86400000)
      return diffDays % (fc.n || 1) === 0
    }

    case 'some_days_per_period':
      return true

    case 'specific_days':
      return (fc.dates || []).includes(dateStr)

    default:
      return true
  }
}

// Create a new habit
export async function createHabit(data) {
  const now = new Date().toISOString()
  const id = uuidv4()
  const count = await db.habits.count()

  await db.habits.add({
    id,
    ...data,
    streak_current: 0,
    streak_best: 0,
    is_archived: false,
    is_paused: false,
    deleted_at: null,
    display_order: data.display_order ?? count,
    created_at: now,
    updated_at: now,
  })

  return id
}

// Update an existing habit
export async function updateHabit(id, data) {
  await db.habits.update(id, {
    ...data,
    updated_at: new Date().toISOString(),
  })
}

// Archive a habit
export async function archiveHabit(id) {
  await db.habits.update(id, {
    is_archived: true,
    archived_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })
}

// Soft delete a habit
export async function deleteHabit(id) {
  await db.habits.update(id, {
    deleted_at: new Date().toISOString(),
  })
}

// Pause a habit until a specific date
export async function pauseHabit(id, pausedUntil) {
  await db.habits.update(id, {
    is_paused: true,
    paused_until: pausedUntil,
    updated_at: new Date().toISOString(),
  })
}

// Update order and section after drag and drop
export async function updateHabitOrder(updates) {
  await db.transaction('rw', db.habits, async () => {
    for (const u of updates) {
      await db.habits.update(u.id, {
        display_order: u.display_order,
        section: u.section,
        updated_at: new Date().toISOString(),
      })
    }
  })
}

// Duplicate a habit
export async function duplicateHabit(id) {
  const original = await db.habits.get(id)
  if (!original) return null

  const now = new Date().toISOString()
  const newId = uuidv4()
  const count = await db.habits.count()

  await db.habits.add({
    ...original,
    id: newId,
    name: original.name + ' (Copy)',
    streak_current: 0,
    streak_best: 0,
    is_archived: false,
    deleted_at: null,
    display_order: count,
    created_at: now,
    updated_at: now,
  })

  return newId
}

// Resume a paused habit early
export async function resumeHabit(id) {
  await db.habits.update(id, {
    is_paused: false,
    paused_until: null,
    updated_at: new Date().toISOString(),
  })
}


// Bulk update section for multiple habits
export async function bulkUpdateSection(habitIds, section) {
  const now = new Date().toISOString()
  await Promise.all(
    habitIds.map(id =>
      db.habits.update(id, { section, updated_at: now })
    )
  )
}

// Bulk update priority for multiple habits
export async function bulkUpdatePriority(habitIds, priority) {
  const now = new Date().toISOString()
  await Promise.all(
    habitIds.map(id =>
      db.habits.update(id, { priority, updated_at: now })
    )
  )
}

// Bulk archive habits
export async function bulkArchiveHabits(habitIds) {
  const now = new Date().toISOString()
  await Promise.all(
    habitIds.map(id =>
      db.habits.update(id, {
        is_archived:  true,
        is_active:    false,
        updated_at:   now,
      })
    )
  )
}

// Bulk delete habits
export async function bulkDeleteHabits(habitIds) {
  await Promise.all(
    habitIds.map(id => db.habits.delete(id))
  )
}

// Get all archived habits
export async function getArchivedHabits() {
  return db.habits
    .filter(h => h.is_archived === true)
    .toArray()
}

// Permanently delete a habit and all its completions
export async function permanentlyDeleteHabit(id) {
  await db.completions
    .where('habit_id')
    .equals(id)
    .delete()
  await db.habits.delete(id)
}

// Restore an archived habit
export async function restoreHabit(id) {
  await db.habits.update(id, {
    is_archived: false,
    archived_at: null,
    updated_at: new Date().toISOString(),
  })
}

// Set a dependency — habitId depends on prerequisiteId
export async function setHabitDependency(habitId, prerequisiteId) {
  const now = new Date().toISOString()
  await db.habits.update(habitId, {
    depends_on: prerequisiteId,
    updated_at: now,
  })
}

// Remove a dependency from a habit
export async function removeHabitDependency(habitId) {
  const now = new Date().toISOString()
  await db.habits.update(habitId, {
    depends_on: null,
    updated_at: now,
  })
}

// Set grace days on a habit (0 = disabled, 1-3 = grace period)
export async function setGraceDays(habitId, graceDays) {
  const now = new Date().toISOString()
  await db.habits.update(habitId, {
    grace_days: graceDays,
    updated_at: now,
  })
}