import Dexie from 'dexie'
import { DEFAULT_CATEGORIES } from '../utils/constants'

import { getActiveProfileId, getProfileDbName } from './profiles.db'

const activeProfileId = getActiveProfileId()
const dbName          = getProfileDbName(activeProfileId)
export const db       = new Dexie(dbName)

db.version(1).stores({
  habits:
    'id, type, section, category_id, is_archived, is_paused, start_date, end_date, display_order',
  completions:
    'id, habit_id, scheduled_date, status, created_at',
  categories:
    'id, is_system',
  timer_sessions:
    'id, session_type, habit_id, started_at',
  templates:
    'id, category_id, is_system',
  settings:
    'id',
})

db.version(2).stores({
  habits:
    'id, type, section, category_id, is_archived, is_paused, start_date, end_date, display_order',
  completions:
    'id, habit_id, scheduled_date, status, created_at',
  categories:
    'id, is_system',
  timer_sessions:
    'id, session_type, habit_id, started_at',
  timerSessions:
    'id, habit_id, date, session_type',
  templates:
    'id, category_id, is_system',
  settings:
    'id',
})

db.version(3).stores({
  habits:
    'id, type, section, category_id, is_archived, is_paused, start_date, end_date, display_order',
  completions:
    'id, habit_id, scheduled_date, status, created_at',
  categories:
    'id, is_system',
  timer_sessions:
    'id, session_type, habit_id, started_at',
  timerSessions:
    'id, habit_id, date, session_type',
  pomodoros:
    'id, habit_id, date',
  templates:
    'id, category_id, is_system',
  settings:
    'id',
})

// Runs once on first launch to seed default data
export async function initDB() {
  try {
    // Add default categories if none exist
    const catCount = await db.categories.count()
    if (catCount === 0) {
      await db.categories.bulkAdd(DEFAULT_CATEGORIES)
      console.log('Default categories seeded')
    }

    // Add default settings if none exist
    const settings = await db.settings.get('1')
    if (!settings) {
      await db.settings.put({
        id: '1',
        displayName: 'My Habit Tracker',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        dayStartTime: '06:00',
        dayEndTime: '23:00',
        theme: 'dark',
        notificationsEnabled: true,
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
        autoBackupEnabled: false,
        timelineShowLabels: true,
        weekStartsOn: 'monday',
        updated_at: new Date().toISOString(),
      })
      console.log('Default settings seeded')
    }
  } catch (err) {
    console.error('DB init error:', err)
  }
}