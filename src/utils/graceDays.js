import { subDays, format } from 'date-fns'

/**
 * Check if a habit is currently in its grace window.
 * Returns an object:
 * {
 *   inGrace:      boolean — true if streak is at risk but not broken
 *   daysLeft:     number  — how many grace days remain
 *   missedDays:   number  — consecutive days missed
 * }
 */
export function checkGraceStatus(habit, completions, today) {
  const graceDays = habit.grace_days || 0
  if (graceDays === 0) return { inGrace: false, daysLeft: 0, missedDays: 0 }

  const todayStr = today || format(new Date(), 'yyyy-MM-dd')

  // Build a set of completed dates
  const completedDates = new Set(
    completions
      .filter(c => c.status === 'completed')
      .map(c => c.scheduled_date)
  )

  // Count consecutive missed days going back from yesterday
  let missedDays = 0
  for (let i = 1; i <= graceDays + 1; i++) {
    const dateStr = format(subDays(new Date(todayStr), i), 'yyyy-MM-dd')
    if (!completedDates.has(dateStr)) {
      missedDays++
    } else {
      break
    }
  }

  // In grace if missed days is within grace window but > 0
  const inGrace   = missedDays > 0 && missedDays <= graceDays
  const daysLeft  = inGrace ? graceDays - missedDays + 1 : 0

  return { inGrace, daysLeft, missedDays }
}

/**
 * Calculate streak respecting grace days.
 * If the last completion was within grace days ago
 * the streak is preserved.
 */
export function calcStreakWithGrace(completions, graceDays = 0) {
  const sorted = completions
    .filter(c => c.status === 'completed')
    .map(c => c.scheduled_date)
    .sort()
    .reverse()

  if (sorted.length === 0) return 0

  const today    = format(new Date(), 'yyyy-MM-dd')
  let streak     = 0
  let checkDate  = today

  for (let i = 0; i < sorted.length; i++) {
    const completionDate = sorted[i]
    const check          = new Date(checkDate + 'T00:00:00')
    const comp           = new Date(completionDate + 'T00:00:00')
    const diffDays       = Math.round(
      (check - comp) / (1000 * 60 * 60 * 24)
    )

    if (diffDays === 0) {
      // Completed on checkDate
      streak++
      checkDate = format(subDays(check, 1), 'yyyy-MM-dd')
    } else if (diffDays <= graceDays + 1) {
      // Within grace window — count as streak day
      streak++
      checkDate = format(subDays(comp, 1), 'yyyy-MM-dd')
    } else {
      // Gap too large — streak broken
      break
    }
  }

  return streak
}