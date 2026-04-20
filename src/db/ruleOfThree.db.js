import { db } from './database'

// Key: 'rule-of-3:YYYY-MM-DD'

export async function getRuleOfThree(date) {
  try {
    const record = await db.settings.get(`rule-of-3:${date}`)
    return record || null
  } catch {
    return null
  }
}

export async function saveRuleOfThree(date, intentions) {
  const record = {
    id:         `rule-of-3:${date}`,
    date,
    intentions, // array of 3 strings
    savedAt:    new Date().toISOString(),
  }
  await db.settings.put(record)
  return record
}