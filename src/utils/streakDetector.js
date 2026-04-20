import { db } from '../db/database'
import { getAllHabits, isHabitDueOnDate } from '../db/habits.db'
import { format, subDays } from 'date-fns'

export async function getBrokenStreaksToday() {
  const today     = format(new Date(), 'yyyy-MM-dd')
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')

  const habits      = await getAllHabits()
  const activeHabits = habits.filter(h => !h.is_archived && !h.is_paused)

  // Get completions for today and yesterday
  const [todayComps, yesterdayComps] = await Promise.all([
    db.completions
      .where('scheduled_date').equals(today).toArray(),
    db.completions
      .where('scheduled_date').equals(yesterday).toArray(),
  ])

  const todayDone     = new Set(
    todayComps
      .filter(c => c.status === 'completed')
      .map(c => c.habit_id)
  )
  const yesterdayDone = new Set(
    yesterdayComps
      .filter(c => c.status === 'completed')
      .map(c => c.habit_id)
  )

  // A broken streak = was due AND done yesterday, due today but NOT done today
  const broken = activeHabits.filter(h => {
    const dueYesterday = isHabitDueOnDate(h, yesterday)
    const dueToday     = isHabitDueOnDate(h, today)
    const doneYesterday = yesterdayDone.has(h.id)
    const doneToday     = todayDone.has(h.id)
    return dueYesterday && dueToday && doneYesterday && !doneToday
  })

  return broken
}

export async function getHabitCurrentStreak(habitId) {
  try {
    // Get last 365 completions for this habit
    const completions = await db.completions
      .where('habit_id').equals(habitId)
      .toArray()

    const doneDates = new Set(
      completions
        .filter(c => c.status === 'completed')
        .map(c => c.scheduled_date)
    )

    let streak = 0
    let checkDate = subDays(new Date(), 1) // start from yesterday

    for (let i = 0; i < 365; i++) {
      const dateStr = format(checkDate, 'yyyy-MM-dd')
      if (doneDates.has(dateStr)) {
        streak++
        checkDate = subDays(checkDate, 1)
      } else {
        break
      }
    }

    return streak
  } catch {
    return 0
  }
}