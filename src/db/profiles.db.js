import { v4 as uuidv4 } from 'uuid'

const PROFILES_KEY  = 'habit-tracker-profiles'
const ACTIVE_KEY    = 'habit-tracker-active-profile'
const PIN_PREFIX    = 'habit-tracker-pin-'
const LOCK_PREFIX   = 'habit-tracker-lockout-'
const SQ_PREFIX     = 'habit-tracker-sq-'   // security questions

// ── All 10 available security questions ──────────────────
export const ALL_SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your primary school?",
  "What was the make of your first car?",
  "What is the name of your childhood best friend?",
  "What street did you grow up on?",
  "What was your childhood nickname?",
  "What is the name of the hospital where you were born?",
  "What was the first concert you ever attended?",
]

// Default profile
const DEFAULT_PROFILE = {
  id:         'default',
  name:       'Personal',
  icon:       '👤',
  color:      '#6366f1',
  avatar:     null,
  pinEnabled: false,
  createdAt:  new Date().toISOString(),
}

// ── Get all profiles ──────────────────────────────────────
export function getProfiles() {
  try {
    const raw = localStorage.getItem(PROFILES_KEY)
    if (!raw) return [DEFAULT_PROFILE]
    const profiles = JSON.parse(raw)
    if (!profiles.length) return [DEFAULT_PROFILE]
    return profiles.map(p => ({
      avatar:     null,
      pinEnabled: false,
      ...p,
    }))
  } catch {
    return [DEFAULT_PROFILE]
  }
}

// ── Save all profiles ─────────────────────────────────────
export function saveProfiles(profiles) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles))
}

// ── Get active profile id ─────────────────────────────────
export function getActiveProfileId() {
  return localStorage.getItem(ACTIVE_KEY) || 'default'
}

// ── Set active profile id ─────────────────────────────────
export function setActiveProfileId(id) {
  localStorage.setItem(ACTIVE_KEY, id)
}

// ── Create a new profile ──────────────────────────────────
export function createProfile(name, icon = '✨', color = '#6366f1', extra = {}) {
  const profiles   = getProfiles()
  const newProfile = {
    id:         uuidv4(),
    name:       name.trim(),
    icon,
    color,
    avatar:     extra.avatar     || null,
    pinEnabled: extra.pinEnabled || false,
    createdAt:  new Date().toISOString(),
  }
  profiles.push(newProfile)
  saveProfiles(profiles)
  return newProfile
}

// ── Update a profile ──────────────────────────────────────
export function updateProfile(id, updates) {
  const profiles = getProfiles()
  const idx      = profiles.findIndex(p => p.id === id)
  if (idx === -1) return
  profiles[idx]  = { ...profiles[idx], ...updates }
  saveProfiles(profiles)
  return profiles[idx]
}

// ── Delete a profile ──────────────────────────────────────
export function deleteProfile(id) {
  if (id === 'default') return
  const profiles = getProfiles().filter(p => p.id !== id)
  saveProfiles(profiles)
  localStorage.removeItem(`habit-tracker-db-${id}`)
  localStorage.removeItem(PIN_PREFIX   + id)
  localStorage.removeItem(LOCK_PREFIX  + id)
  localStorage.removeItem(SQ_PREFIX    + id)
  if (getActiveProfileId() === id) setActiveProfileId('default')
}

// ── Get profile db name ───────────────────────────────────
export function getProfileDbName(profileId) {
  if (!profileId || profileId === 'default') return 'HabitTrackerDB'
  return `HabitTrackerDB-${profileId}`
}

// ─────────────────────────────────────────────────────────
// PIN MANAGEMENT
// ─────────────────────────────────────────────────────────

export async function hashPIN(pin) {
  const encoder = new TextEncoder()
  const data    = encoder.encode(pin + 'habit-tracker-pin-salt')
  const hashBuf = await crypto.subtle.digest('SHA-256', data)
  const hashArr = Array.from(new Uint8Array(hashBuf))
  return hashArr.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function saveProfilePIN(profileId, pin) {
  const hash = await hashPIN(pin)
  localStorage.setItem(PIN_PREFIX + profileId, hash)
  updateProfile(profileId, { pinEnabled: true })
}

export function getProfilePINHash(profileId) {
  return localStorage.getItem(PIN_PREFIX + profileId) || null
}

export function profileHasPIN(profileId) {
  return !!localStorage.getItem(PIN_PREFIX + profileId)
}

export async function verifyProfilePIN(profileId, pin) {
  const stored = getProfilePINHash(profileId)
  if (!stored) return true
  const hash = await hashPIN(pin)
  return hash === stored
}

export function removeProfilePIN(profileId) {
  localStorage.removeItem(PIN_PREFIX   + profileId)
  localStorage.removeItem(SQ_PREFIX    + profileId)
  updateProfile(profileId, { pinEnabled: false })
}

export async function resetProfilePIN(profileId, newPin) {
  await saveProfilePIN(profileId, newPin)
  clearLockout(profileId)
}

// ─────────────────────────────────────────────────────────
// SECURITY QUESTIONS
// ─────────────────────────────────────────────────────────

// Hash an answer (lowercase trimmed) for secure storage
async function hashAnswer(answer) {
  const encoder = new TextEncoder()
  const data    = encoder.encode(
    answer.toLowerCase().trim() + 'habit-tracker-sq-salt'
  )
  const hashBuf = await crypto.subtle.digest('SHA-256', data)
  const hashArr = Array.from(new Uint8Array(hashBuf))
  return hashArr.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Save 4 security questions + hashed answers for a profile.
 * questions: [{ question: string, answer: string }, ...]  (length === 4)
 */
export async function saveSecurityQuestions(profileId, questions) {
  const hashed = await Promise.all(
    questions.map(async q => ({
      question: q.question,
      answerHash: await hashAnswer(q.answer),
    }))
  )
  localStorage.setItem(SQ_PREFIX + profileId, JSON.stringify(hashed))
}

/**
 * Get stored security questions (without answer hashes) for display.
 * Returns array of question strings, or [] if none set.
 */
export function getSecurityQuestions(profileId) {
  try {
    const raw = localStorage.getItem(SQ_PREFIX + profileId)
    if (!raw) return []
    const data = JSON.parse(raw)
    return data.map(q => q.question)
  } catch {
    return []
  }
}

/**
 * Check if a profile has security questions configured.
 */
export function profileHasSecurityQuestions(profileId) {
  return getSecurityQuestions(profileId).length === 4
}

/**
 * Verify 4 answers against stored hashes.
 * answers: string[]  (same order as questions)
 * Returns true only if ALL 4 match.
 */
export async function verifySecurityAnswers(profileId, answers) {
  try {
    const raw = localStorage.getItem(SQ_PREFIX + profileId)
    if (!raw) return false
    const stored = JSON.parse(raw)
    if (stored.length !== 4 || answers.length !== 4) return false

    const results = await Promise.all(
      stored.map(async (q, i) => {
        const hash = await hashAnswer(answers[i] || '')
        return hash === q.answerHash
      })
    )
    return results.every(Boolean)
  } catch {
    return false
  }
}

// ─────────────────────────────────────────────────────────
// LOCKOUT MANAGEMENT  (5 attempts → 5 min lockout)
// ─────────────────────────────────────────────────────────

function getLockoutKey(profileId) {
  return LOCK_PREFIX + profileId
}

export function getLockoutState(profileId) {
  try {
    const raw = localStorage.getItem(getLockoutKey(profileId))
    if (!raw) return { count: 0, lockedUntil: null }
    return JSON.parse(raw)
  } catch {
    return { count: 0, lockedUntil: null }
  }
}

export function recordFailedAttempt(profileId) {
  const state = getLockoutState(profileId)
  const count = (state.count || 0) + 1

  // 5 incorrect attempts → 5 minute lockout
  // After lockout expires and still failing:
  //   +3 more → another 5 min
  let lockedUntil = null
  if (count >= 5) {
    lockedUntil = Date.now() + 5 * 60 * 1000  // 5 minutes
  }

  const next = { count, lockedUntil }
  localStorage.setItem(getLockoutKey(profileId), JSON.stringify(next))
  return next
}

export function clearLockout(profileId) {
  localStorage.removeItem(getLockoutKey(profileId))
}

export function isLockedOut(profileId) {
  const state = getLockoutState(profileId)
  if (!state.lockedUntil) return false
  if (state.lockedUntil > Date.now()) return true
  clearLockout(profileId)
  return false
}

// ─────────────────────────────────────────────────────────
// SESSION MANAGEMENT (survives refresh, clears on tab close)
// ─────────────────────────────────────────────────────────

const SESSION_KEY = 'habit-tracker-session'

export function saveSession(profileId) {
  const session = {
    profileId,
    createdAt: Date.now(),
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}