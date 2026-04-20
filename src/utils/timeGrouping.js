import { TIME_GROUPS } from './constants'

/**
 * Determine which time group a habit belongs to
 * based on its scheduled_time or time_of_day field
 */
export function getTimeGroup(habit) {
  // Use explicit time_of_day if set
  if (habit.time_of_day && habit.time_of_day !== 'anytime') {
    return habit.time_of_day
  }

  // Try to derive from scheduled_time (HH:MM string)
  const time = habit.scheduled_time || habit.evaluation_config?.scheduled_time
  if (time) {
    const [hourStr] = time.split(':')
    const hour = parseInt(hourStr, 10)
    if (hour >= 5  && hour < 12) return TIME_GROUPS.MORNING
    if (hour >= 12 && hour < 17) return TIME_GROUPS.AFTERNOON
    if (hour >= 17 && hour < 22) return TIME_GROUPS.EVENING
  }

  return TIME_GROUPS.ANYTIME
}

/**
 * Group an array of habits by time group
 * Returns { morning: [], afternoon: [], evening: [], anytime: [] }
 */
export function groupHabitsByTime(habits) {
  const groups = {
    [TIME_GROUPS.MORNING]:   [],
    [TIME_GROUPS.AFTERNOON]: [],
    [TIME_GROUPS.EVENING]:   [],
    [TIME_GROUPS.ANYTIME]:   [],
  }

  habits.forEach(habit => {
    const group = getTimeGroup(habit)
    if (groups[group]) {
      groups[group].push(habit)
    } else {
      groups[TIME_GROUPS.ANYTIME].push(habit)
    }
  })

  return groups
}