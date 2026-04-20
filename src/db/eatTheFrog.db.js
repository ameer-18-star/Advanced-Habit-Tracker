import { db } from './database'

// Stored in settings table
// Key: 'eat-the-frog:YYYY-MM-DD'

export async function getEatTheFrog(date) {
  try {
    const record = await db.settings.get(`eat-the-frog:${date}`)
    return record || null
  } catch {
    return null
  }
}

export async function setEatTheFrog(date, habitId) {
  const record = {
    id:      `eat-the-frog:${date}`,
    date,
    habitId,
    setAt:   new Date().toISOString(),
  }
  await db.settings.put(record)
  return record
}

export async function clearEatTheFrog(date) {
  await db.settings.delete(`eat-the-frog:${date}`)
}