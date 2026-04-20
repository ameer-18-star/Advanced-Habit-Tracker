import {
  fireNotification,
  isReminderTime,
  getTodayStr,
} from './notifications'
import { getHabitsForDate } from '../db/habits.db'
import { getCompletionsForDate } from '../db/completions.db'
import { getCompletionsForHabit } from '../db/completions.db'
import { useAppStore } from '../store/index'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import { logNotification } from './notificationHistory'

// Track which notifications have already fired today
const firedToday = new Set()

// ── Helper: calculate streak for a habit ─────────────────
async function calcStreak(habitId) {
  try {
    const from = format(subDays(new Date(), 60), 'yyyy-MM-dd')
    const to   = getTodayStr()
    const completions = await getCompletionsForHabit(
      habitId, from, to
    )
    const doneSet = new Set(
      completions
        .filter(c => c.status === 'completed')
        .map(c => c.scheduled_date)
    )

    let streak  = 0
    let current = subDays(new Date(), 1)

    while (true) {
      const dateStr = format(current, 'yyyy-MM-dd')
      if (doneSet.has(dateStr)) {
        streak++
        current = subDays(current, 1)
      } else {
        break
      }
    }
    return streak
  } catch {
    return 0
  }
}

// ── Helper: get day name from date ────────────────────────
function getTodayDayName() {
  return format(new Date(), 'EEEE').toLowerCase()
}

// ── Smart Reminders ───────────────────────────────────────
async function checkSmartReminders(habits, completionMap) {
  const today = getTodayStr()

  habits.forEach(habit => {
    if (!habit.reminder_time)             return
    if (habit.is_paused)                  return
    if (completionMap[habit.id]?.status === 'completed') return
    if (!isReminderTime(habit.reminder_time)) return

    const key = `reminder-${habit.id}-${today}`
    if (firedToday.has(key)) return

    firedToday.add(key)
    logNotification({ title: `⏰ Reminder: ${habit.name}`, body: habit.notes || 'Time to complete your habit!', tag: key, habitId: habit.id, type: 'reminder' })
    fireNotification({
      title: `⏰ Reminder: ${habit.name}`,
      body:  habit.notes || 'Time to complete your habit!',
      tag:   key,
      data:  { habitId: habit.id, route: '/' },
      onClick: () => window.focus(),
    })
  })
}

// ── Missed Habit Alerts ───────────────────────────────────
async function checkMissedHabits(habits, completionMap) {
  const { settings } = useAppStore.getState()
  if (!settings.missedHabitsEnabled) return

  const alertTime = settings.missedHabitsTime || '21:00'
  if (!isReminderTime(alertTime)) return

  const today = getTodayStr()
  const key   = `missed-${today}`
  if (firedToday.has(key)) return

  const missed = habits.filter(h => {
    if (h.is_paused) return false
    const status = completionMap[h.id]?.status
    return status !== 'completed' && status !== 'skipped'
  })

  if (missed.length === 0) return

  firedToday.add(key)
  logNotification({ title: `⚠️ ${missed.length} habit${missed.length > 1 ? 's' : ''} not completed today`, body: `${names}${extra}`, tag: key, type: 'missed' })

  const names = missed
    .slice(0, 3)
    .map(h => `${h.icon || '📌'} ${h.name}`)
    .join(', ')

  const extra = missed.length > 3
    ? ` and ${missed.length - 3} more`
    : ''

  fireNotification({
    title: `⚠️ ${missed.length} habit${
      missed.length > 1 ? 's' : ''
    } not completed today`,
    body:  `${names}${extra}`,
    tag:   key,
    data:  { route: '/' },
    onClick: () => window.focus(),
  })
}

// ── Daily Summary ─────────────────────────────────────────
async function checkDailySummary(habits, completionMap) {
  const { settings } = useAppStore.getState()
  if (!settings.dailySummaryEnabled) return

  const summaryTime = settings.dailySummaryTime || '08:00'
  if (!isReminderTime(summaryTime)) return

  const today = getTodayStr()
  const key   = `daily-summary-${today}`
  if (firedToday.has(key)) return

  firedToday.add(key)

  const activeHabits = habits.filter(h => !h.is_paused)
  const total        = activeHabits.length
  if (total === 0) return

  const streakResults = await Promise.all(
    activeHabits.map(async h => ({
      name:   h.name,
      icon:   h.icon || '📌',
      streak: await calcStreak(h.id),
    }))
  )

  const topStreaks = streakResults
    .filter(h => h.streak >= 1)
    .sort((a, b) => b.streak - a.streak)
    .slice(0, 2)

  let body = `You have ${total} habit${
    total > 1 ? 's' : ''
  } scheduled today.`

  if (topStreaks.length > 0) {
    const streakText = topStreaks
      .map(h => `${h.icon} ${h.name} (${h.streak}🔥)`)
      .join(', ')
    body += ` Top streaks: ${streakText}`
  }

  logNotification({ title: `🌅 Good morning! Time to build your habits`, body, tag: key, type: 'summary' })
  fireNotification({
    title: `🌅 Good morning! Time to build your habits`,
    body,
    tag:   key,
    data:  { route: '/' },
    onClick: () => window.focus(),
  })
}

// ── Streak Protection ─────────────────────────────────────
async function checkStreakProtection(habits, completionMap) {
  const { settings } = useAppStore.getState()
  if (!settings.streakProtectionEnabled) return

  const alertTime = settings.streakProtectionTime || '20:00'
  if (!isReminderTime(alertTime)) return

  const today = getTodayStr()

  const atRisk = []

  await Promise.all(
    habits.map(async habit => {
      if (habit.is_paused) return

      const status = completionMap[habit.id]?.status
      if (status === 'completed' || status === 'skipped') return

      const streak = await calcStreak(habit.id)
      if (streak < 3) return

      const key = `streak-protect-${habit.id}-${today}`
      if (firedToday.has(key)) return

      atRisk.push({ habit, streak, key })
    })
  )

  if (atRisk.length === 0) return

  const combinedKey = `streak-protect-combined-${today}`
  if (firedToday.has(combinedKey)) return
  firedToday.add(combinedKey)

  atRisk.forEach(({ key }) => firedToday.add(key))

  if (atRisk.length === 1) {
    const { habit, streak } = atRisk[0]
    fireNotification({
      title: `🔥 Streak at risk! ${habit.icon || '📌'} ${habit.name}`,
      body:  `You have a ${streak}-day streak that will break tonight if not completed. Don't lose it!`,
      tag:   combinedKey,
      data:  { route: '/' },
      onClick: () => window.focus(),
    })
  } else {
    const names = atRisk
      .slice(0, 3)
      .map(({ habit, streak }) =>
        `${habit.icon || '📌'} ${habit.name} (${streak}🔥)`
      )
      .join(', ')

    const extra = atRisk.length > 3
      ? ` and ${atRisk.length - 3} more`
      : ''

    fireNotification({
      title: `🔥 ${atRisk.length} streaks at risk today!`,
      body:  `Complete these before midnight: ${names}${extra}`,
      tag:   combinedKey,
      data:  { route: '/' },
      onClick: () => window.focus(),
    })
  }
}

// ── Weekly Review ─────────────────────────────────────────
async function checkWeeklyReview() {
  const { settings } = useAppStore.getState()
  if (!settings.weeklyReviewEnabled) return

  // Check if today is the configured review day
  const reviewDay  = settings.weeklyReviewDay  || 'sunday'
  const reviewTime = settings.weeklyReviewTime || '19:00'
  const todayName  = getTodayDayName()

  if (todayName !== reviewDay) return
  if (!isReminderTime(reviewTime)) return

  const today = getTodayStr()
  const key   = `weekly-review-${today}`
  if (firedToday.has(key)) return

  firedToday.add(key)

  // Get all 7 days of the week
  const days = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end:   new Date(),
  })

  // Count total completions across all habits this week
  let totalCompletions  = 0
  let totalPossible     = 0
  const habitCountMap   = {}

  await Promise.all(
    days.map(async day => {
      const dateStr    = format(day, 'yyyy-MM-dd')
      const habits     = await getHabitsForDate(dateStr)
      const completions = await getCompletionsForDate(dateStr)

      const completedIds = new Set(
        completions
          .filter(c => c.status === 'completed')
          .map(c => c.habit_id)
      )

      totalPossible += habits.filter(h => !h.is_paused).length

      habits.forEach(h => {
        if (!h.is_paused && completedIds.has(h.id)) {
          totalCompletions++
          habitCountMap[h.id] = {
            name:  h.name,
            icon:  h.icon || '📌',
            count: (habitCountMap[h.id]?.count || 0) + 1,
          }
        }
      })
    })
  )

  // Calculate completion rate
  const rate = totalPossible > 0
    ? Math.round((totalCompletions / totalPossible) * 100)
    : 0

  // Find best performing habit
  const bestHabit = Object.values(habitCountMap)
    .sort((a, b) => b.count - a.count)[0]

  // Build notification body
  let body = `${totalCompletions} completions this week — ${rate}% completion rate.`

  if (bestHabit) {
    body += ` Best habit: ${bestHabit.icon} ${bestHabit.name} (${bestHabit.count}/7 days).`
  }

  if (rate >= 80) {
    body += ' Amazing week! 🎉'
  } else if (rate >= 50) {
    body += ' Good progress, keep it up!'
  } else {
    body += ' Every habit counts — try again next week!'
  }

  fireNotification({
    title: `📊 Weekly Review — ${format(new Date(), 'MMM d')}`,
    body,
    tag:   key,
    data:  { route: '/statistics' },
    onClick: () => {
      window.focus()
    },
  })
}

// ── Main checker ──────────────────────────────────────────
export async function checkReminders() {
  try {
    const { settings } = useAppStore.getState()
    if (!settings.notificationsEnabled) return

    const today       = getTodayStr()
    const habits      = await getHabitsForDate(today)
    const completions = await getCompletionsForDate(today)

    const completionMap = {}
    completions.forEach(c => {
      completionMap[c.habit_id] = c
    })

    await checkSmartReminders(habits, completionMap)
    await checkMissedHabits(habits, completionMap)
    await checkDailySummary(habits, completionMap)
    await checkStreakProtection(habits, completionMap)
    await checkWeeklyReview()

    // Clean up old keys
    firedToday.forEach(key => {
      if (!key.includes(today)) firedToday.delete(key)
    })
  } catch (err) {
    console.error('Reminder check error:', err)
  }
}

// ── Background checker ────────────────────────────────────
let checkerInterval = null

export function startReminderChecker() {
  if (checkerInterval) return
  checkReminders()
  checkerInterval = setInterval(checkReminders, 60 * 1000)
  console.log('Reminder checker started')
}

export function stopReminderChecker() {
  if (checkerInterval) {
    clearInterval(checkerInterval)
    checkerInterval = null
    console.log('Reminder checker stopped')
  }
}