/**
 * Calculate a grade and score for a habit based on:
 * - Completion rate (50% weight)
 * - Current streak (25% weight)
 * - Consistency — no long gaps (25% weight)
 */

export function calcHabitGrade(habit, completions) {
  if (!completions || completions.length === 0) {
    return { grade: 'N/A', score: 0, color: 'text-slate-500', bg: 'bg-slate-800', details: {} }
  }

  // --- Completion Rate ---
  const total     = completions.length
  const completed = completions.filter(c => c.status === 'completed').length
  const skipped   = completions.filter(c => c.status === 'skipped').length
  const active    = total - skipped
  const rate      = active > 0 ? completed / active : 0

  // --- Streak Score ---
  // Normalize streak against a target of 30 days
  const streakScore = Math.min((habit.streak_current || 0) / 30, 1)

  // --- Consistency Score ---
  // Penalize large gaps between completions
  const sortedDates = completions
    .filter(c => c.status === 'completed')
    .map(c => new Date(c.scheduled_date + 'T00:00:00'))
    .sort((a, b) => a - b)

  let consistencyScore = 1
  if (sortedDates.length >= 2) {
    const gaps = []
    for (let i = 1; i < sortedDates.length; i++) {
      const diffDays =
        (sortedDates[i] - sortedDates[i - 1]) / (1000 * 60 * 60 * 24)
      gaps.push(diffDays)
    }
    const avgGap    = gaps.reduce((a, b) => a + b, 0) / gaps.length
    const maxGap    = Math.max(...gaps)
    // Penalize: avg gap > 3 days or max gap > 7 days
    consistencyScore = Math.max(
      0,
      1 - (avgGap / 14) - (maxGap > 7 ? 0.2 : 0)
    )
  } else if (sortedDates.length === 0) {
    consistencyScore = 0
  }

  // --- Trend ---
  // Compare last 7 days vs previous 7 days
  const now         = new Date()
  const last7Start  = new Date(now)
  last7Start.setDate(last7Start.getDate() - 7)
  const prev7Start  = new Date(now)
  prev7Start.setDate(prev7Start.getDate() - 14)

  const last7 = completions.filter(c => {
    const d = new Date(c.scheduled_date + 'T00:00:00')
    return d >= last7Start && c.status === 'completed'
  }).length

  const prev7 = completions.filter(c => {
    const d = new Date(c.scheduled_date + 'T00:00:00')
    return d >= prev7Start && d < last7Start && c.status === 'completed'
  }).length

  let trend = 'stable'
  if (last7 > prev7 + 1)      trend = 'up'
  else if (last7 < prev7 - 1) trend = 'down'

  // --- Final Score ---
  const score = Math.round(
    (rate * 0.50 + streakScore * 0.25 + consistencyScore * 0.25) * 100
  )

  // --- Grade ---
  let grade, color, bg
  if (score >= 90)      { grade = 'A+'; color = 'text-green-400';  bg = 'bg-green-900/30'  }
  else if (score >= 80) { grade = 'A';  color = 'text-green-400';  bg = 'bg-green-900/30'  }
  else if (score >= 70) { grade = 'B+'; color = 'text-indigo-400'; bg = 'bg-indigo-900/30' }
  else if (score >= 60) { grade = 'B';  color = 'text-indigo-400'; bg = 'bg-indigo-900/30' }
  else if (score >= 50) { grade = 'C+'; color = 'text-yellow-400'; bg = 'bg-yellow-900/30' }
  else if (score >= 40) { grade = 'C';  color = 'text-yellow-400'; bg = 'bg-yellow-900/30' }
  else if (score >= 30) { grade = 'D';  color = 'text-orange-400'; bg = 'bg-orange-900/30' }
  else                  { grade = 'F';  color = 'text-red-400';    bg = 'bg-red-900/30'    }

  return {
    grade,
    score,
    color,
    bg,
    trend,
    details: {
      rate:        Math.round(rate * 100),
      streak:      habit.streak_current || 0,
      consistency: Math.round(consistencyScore * 100),
      total,
      completed,
      skipped,
    },
  }
}