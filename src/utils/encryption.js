// Uses browser's built-in Web Crypto API — no extra packages needed

const HASH_KEY = 'habit-tracker-lock-hash'

/**
 * Hash a password using SHA-256 via Web Crypto API
 * Returns a hex string
 */
export async function hashPassword(password) {
  const encoder = new TextEncoder()
  const data     = encoder.encode(password)
  const hashBuf  = await crypto.subtle.digest('SHA-256', data)
  const hashArr  = Array.from(new Uint8Array(hashBuf))
  return hashArr.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Save the hashed password to localStorage
 * (we never store the raw password)
 */
export async function setEncryptionPassword(password) {
  const hash = await hashPassword(password)
  localStorage.setItem(HASH_KEY, hash)
}

/**
 * Verify a password attempt against the stored hash
 */
export async function verifyPassword(attempt) {
  const stored = localStorage.getItem(HASH_KEY)
  if (!stored) return false
  const hash = await hashPassword(attempt)
  return hash === stored
}

/**
 * Remove the stored hash (when disabling encryption)
 */
export function clearEncryptionPassword() {
  localStorage.removeItem(HASH_KEY)
}

/**
 * Check if a password hash is stored
 */
export function hasEncryptionPassword() {
  return Boolean(localStorage.getItem(HASH_KEY))
}