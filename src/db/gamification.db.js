import { db } from './database'

const XP_REWARDS = {
  have_to_do: 30,
  need_to_do: 20,
  would_do:   10,
  challenge:  50,
}

const LEVELS = [
  { level: 1,  min: 0,    title: 'Beginner'     },
  { level: 2,  min: 100,  title: 'Apprentice'   },
  { level: 3,  min: 300,  title: 'Consistent'   },
  { level: 4,  min: 600,  title: 'Dedicated'    },
  { level: 5,  min: 1000, title: 'Focused'      },
  { level: 6,  min: 1500, title: 'Disciplined'  },
  { level: 7,  min: 2200, title: 'Motivated'    },
  { level: 8,  min: 3000, title: 'Advanced'     },
  { level: 9,  min: 4000, title: 'Expert'       },
  { level: 10, min: 5500, title: 'Master'       },
]

const BADGES = [
  {
    id:          'first_habit',
    name:        'First Step',
    description: 'Complete your first habit',
    icon:        '🌱',
    condition:   (stats) => stats.totalCompletions >= 1,
  },
  {
    id:          'streak_7',
    name:        'Week Warrior',
    description: '7-day streak on any habit',
    icon:        '🔥',
    condition:   (stats) => stats.bestStreak >= 7,
  },
  {
    id:          'streak_30',
    name:        'Monthly Master',
    description: '30-day streak on any habit',
    icon:        '💎',
    condition:   (stats) => stats.bestStreak >= 30,
  },
  {
    id:          'completions_100',
    name:        'Centurion',
    description: '100 total completions',
    icon:        '💯',
    condition:   (stats) => stats.totalCompletions >= 100,
  },
  {
    id:          'completions_500',
    name:        'Elite',
    description: '500 total completions',
    icon:        '⭐',
    condition:   (stats) => stats.totalCompletions >= 500,
  },
  {
    id:          'xp_1000',
    name:        'XP Hunter',
    description: 'Earn 1000 XP total',
    icon:        '🎯',
    condition:   (stats) => stats.totalXP >= 1000,
  },
  {
    id:          'perfect_week',
    name:        'Perfect Week',
    description: '100% completion rate for 7 days',
    icon:        '🏆',
    condition:   (stats) => stats.hadPerfectWeek,
  },
  {
    id:          'challenge_10',
    name:        'Challenger',
    description: 'Complete 10 daily challenges',
    icon:        '⚡',
    condition:   (stats) => stats.challengesCompleted >= 10,
  },
]

// ── XP helpers ────────────────────────────────────────────

export function getLevelInfo(totalXP) {
  let current = LEVELS[0]
  let next    = LEVELS[1]

  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].min) {
      current = LEVELS[i]
      next    = LEVELS[i + 1] || null
      break
    }
  }

  const xpIntoLevel = totalXP - current.min
  const xpNeeded    = next ? next.min - current.min : 0
  const progress    = next
    ? Math.min(100, Math.round((xpIntoLevel / xpNeeded) * 100))
    : 100

  return { current, next, xpIntoLevel, xpNeeded, progress, totalXP }
}

export function getXPForCompletion(section, isChallenge = false) {
  if (isChallenge) return XP_REWARDS.challenge
  return XP_REWARDS[section] || XP_REWARDS.would_do
}

// ── Gamification state in settings ───────────────────────
// We store XP + challenge state in db.settings under id='gamification'

export async function getGamificationState() {
  try {
    const record = await db.settings.get('gamification')
    if (record) return record
    const defaults = {
      id:                  'gamification',
      totalXP:             0,
      challengeDate:       null,
      challengeHabitId:    null,
      challengeCompleted:  false,
      challengesCompleted: 0,
      unlockedBadges:      [],
      weeklyScores:        [],
    }
    await db.settings.put(defaults)
    return defaults
  } catch {
    return {
      id:                  'gamification',
      totalXP:             0,
      challengeDate:       null,
      challengeHabitId:    null,
      challengeCompleted:  false,
      challengesCompleted: 0,
      unlockedBadges:      [],
      weeklyScores:        [],
    }
  }
}

export async function updateGamificationState(updates) {
  const current = await getGamificationState()
  const updated = { ...current, ...updates }
  await db.settings.put(updated)
  return updated
}

// ── Award XP ─────────────────────────────────────────────

export async function awardXP(section, isChallenge = false) {
  const xp      = getXPForCompletion(section, isChallenge)
  const state   = await getGamificationState()
  const newTotal = state.totalXP + xp
  await updateGamificationState({ totalXP: newTotal })
  return { xp, totalXP: newTotal }
}

export async function revokeXP(section) {
  const xp    = getXPForCompletion(section)
  const state = await getGamificationState()
  const newTotal = Math.max(0, state.totalXP - xp)
  await updateGamificationState({ totalXP: newTotal })
  return { totalXP: newTotal }
}

// ── Daily Challenge ───────────────────────────────────────

export async function getDailyChallenge(habits, today) {
  const state = await getGamificationState()

  // Same day — return existing challenge
  if (state.challengeDate === today && state.challengeHabitId) {
    const habit = habits.find(h => h.id === state.challengeHabitId)
    if (habit) {
      return {
        habit,
        completed: state.challengeCompleted,
        xp:        XP_REWARDS.challenge,
      }
    }
  }

  // New day — pick a random active habit as challenge
  const eligible = habits.filter(h => !h.is_archived && !h.is_paused)
  if (eligible.length === 0) return null

  const idx     = Math.floor(
    (new Date(today).getTime() / 86400000) % eligible.length
  )
  const chosen  = eligible[idx]

  await updateGamificationState({
    challengeDate:      today,
    challengeHabitId:   chosen.id,
    challengeCompleted: false,
  })

  return {
    habit:     chosen,
    completed: false,
    xp:        XP_REWARDS.challenge,
  }
}

export async function completeChallenge() {
  const state = await getGamificationState()
  if (state.challengeCompleted) return
  await updateGamificationState({
    challengeCompleted:  true,
    challengesCompleted: (state.challengesCompleted || 0) + 1,
  })
}

// ── Badges ────────────────────────────────────────────────

export async function checkAndUnlockBadges(stats) {
  const state       = await getGamificationState()
  const unlocked    = new Set(state.unlockedBadges || [])
  const newlyEarned = []

  for (const badge of BADGES) {
    if (!unlocked.has(badge.id) && badge.condition(stats)) {
      unlocked.add(badge.id)
      newlyEarned.push(badge)
    }
  }

  if (newlyEarned.length > 0) {
    await updateGamificationState({
      unlockedBadges: Array.from(unlocked),
    })
  }

  return newlyEarned
}

export async function getAllBadges() {
  const state    = await getGamificationState()
  const unlocked = new Set(state.unlockedBadges || [])
  return BADGES.map(b => ({
    ...b,
    earned: unlocked.has(b.id),
  }))
}

export { BADGES, LEVELS }

// ── Weekly scores ─────────────────────────────────────────

export async function saveWeeklyScore(score, weekLabel) {
  const state  = await getGamificationState()
  const scores = state.weeklyScores || []

  // Don't duplicate same week
  const exists = scores.find(s => s.week === weekLabel)
  if (exists) {
    exists.score = Math.max(exists.score, score)
    await updateGamificationState({ weeklyScores: scores })
    return scores
  }

  const updated = [
    ...scores,
    { week: weekLabel, score, date: new Date().toISOString() },
  ]
  .sort((a, b) => b.score - a.score)
  .slice(0, 20) // keep top 20

  await updateGamificationState({ weeklyScores: updated })
  return updated
}

export async function getWeeklyScores() {
  const state = await getGamificationState()
  return state.weeklyScores || []
}