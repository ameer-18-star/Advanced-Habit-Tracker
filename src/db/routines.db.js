import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Routines stored in settings table
// id: 'routines:morning' and 'routines:evening'

const ROUTINE_KEYS = {
  morning: 'routines:morning',
  evening: 'routines:evening',
}

export async function getRoutine(type) {
  try {
    const record = await db.settings.get(ROUTINE_KEYS[type])
    return record || { id: ROUTINE_KEYS[type], type, habitIds: [] }
  } catch {
    return { id: ROUTINE_KEYS[type], type, habitIds: [] }
  }
}

export async function saveRoutine(type, habitIds) {
  const routine = {
    id:        ROUTINE_KEYS[type],
    type,
    habitIds,
    updatedAt: new Date().toISOString(),
  }
  await db.settings.put(routine)
  return routine
}