// ── Streak Freeze Token System ────────────────────────────
// Tokens are stored in localStorage.
// Earn: awarded via XP milestones and weekly completions.
// Spend: protect a streak that would otherwise break.

const FREEZE_KEY = 'habit-tracker-streak-freezes'

// ── Get current token count ───────────────────────────────
export function getFreezeTokens() {
  try {
    const raw = localStorage.getItem(FREEZE_KEY)
    if (!raw) return { count: 0, history: [] }
    return JSON.parse(raw)
  } catch {
    return { count: 0, history: [] }
  }
}

// ── Save state ────────────────────────────────────────────
function saveFreezeState(state) {
  localStorage.setItem(FREEZE_KEY, JSON.stringify(state))
}

// ── Award tokens ──────────────────────────────────────────
export function awardFreezeToken(reason = 'earned') {
  const state = getFreezeTokens()
  const next  = {
    count:   state.count + 1,
    history: [
      {
        type:   'earned',
        reason,
        date:   new Date().toISOString(),
        amount: 1,
      },
      ...(state.history || []).slice(0, 49), // keep last 50
    ],
  }
  saveFreezeState(next)
  return next.count
}

// ── Use a token to protect a habit streak ─────────────────
export function useFreezeToken(habitId, habitName) {
  const state = getFreezeTokens()
  if (state.count <= 0) return false

  const next = {
    count:   state.count - 1,
    history: [
      {
        type:      'spent',
        reason:    `Protected streak for: ${habitName}`,
        habitId,
        date:      new Date().toISOString(),
        amount:    -1,
      },
      ...(state.history || []).slice(0, 49),
    ],
  }
  saveFreezeState(next)
  return true
}

// ── Check if a habit was frozen today ────────────────────
const FROZEN_TODAY_KEY = 'habit-tracker-frozen-today'

export function markHabitFrozenToday(habitId, date) {
  try {
    const raw  = localStorage.getItem(FROZEN_TODAY_KEY)
    const data = raw ? JSON.parse(raw) : {}
    if (!data[date]) data[date] = []
    if (!data[date].includes(habitId)) data[date].push(habitId)
    localStorage.setItem(FROZEN_TODAY_KEY, JSON.stringify(data))
  } catch {}
}

export function isHabitFrozenToday(habitId, date) {
  try {
    const raw  = localStorage.getItem(FROZEN_TODAY_KEY)
    if (!raw) return false
    const data = JSON.parse(raw)
    return (data[date] || []).includes(habitId)
  } catch {
    return false
  }
}

// ── Token earning rules ───────────────────────────────────
// Call from wherever XP is awarded / streaks are updated:
//   - Every 7-day streak milestone → +1 token
//   - Every 100 XP earned          → +1 token  (check externally)

export function checkAndAwardStreakToken(streakLength) {
  // Award a token at every multiple of 7
  if (streakLength > 0 && streakLength % 7 === 0) {
    return awardFreezeToken(`${streakLength}-day streak milestone`)
  }
  return null
}