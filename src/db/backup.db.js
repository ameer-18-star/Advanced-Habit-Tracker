import { db } from './database'

// Export everything to a JSON string
export async function exportBackup() {
  const [
    habits,
    completions,
    categories,
    timer_sessions,
    templates,
    settingsArr,
  ] = await Promise.all([
    db.habits.toArray(),
    db.completions.toArray(),
    db.categories.toArray(),
    db.timer_sessions.toArray(),
    db.templates.toArray(),
    db.settings.toArray(),
  ])

  const backup = {
    version: '2.0',
    exportedAt: new Date().toISOString(),
    appName: 'habit-tracker',
    data: {
      habits,
      completions,
      categories,
      timer_sessions,
      templates,
      settings: settingsArr[0] || {},
    },
  }

  return JSON.stringify(backup, null, 2)
}

// Import and restore from a JSON string
export async function importBackup(jsonString) {
  const backup = JSON.parse(jsonString)

  if (backup.appName !== 'habit-tracker') {
    throw new Error('Invalid backup file — wrong app')
  }

  const {
    habits,
    completions,
    categories,
    timer_sessions,
    templates,
    settings,
  } = backup.data

  await db.transaction(
    'rw',
    [
      db.habits,
      db.completions,
      db.categories,
      db.timer_sessions,
      db.templates,
      db.settings,
    ],
    async () => {
      // Clear all existing data
      await db.habits.clear()
      await db.completions.clear()
      await db.categories.clear()
      await db.timer_sessions.clear()
      await db.templates.clear()
      await db.settings.clear()

      // Restore from backup
      if (habits?.length)         await db.habits.bulkAdd(habits)
      if (completions?.length)    await db.completions.bulkAdd(completions)
      if (categories?.length)     await db.categories.bulkAdd(categories)
      if (timer_sessions?.length) await db.timer_sessions.bulkAdd(timer_sessions)
      if (templates?.length)      await db.templates.bulkAdd(templates)
      if (settings)               await db.settings.put(settings)
    }
  )

  return true
}

// Get a summary of what is in the database
export async function getDBSummary() {
  const [habits, completions, categories, timer_sessions] =
    await Promise.all([
      db.habits.count(),
      db.completions.count(),
      db.categories.count(),
      db.timer_sessions.count(),
    ])

  return { habits, completions, categories, timer_sessions }
}

// Get current DB snapshot as a plain object (for conflict analysis)
export async function getCurrentData() {
  const [
    habits,
    completions,
    categories,
    timer_sessions,
    templates,
    settingsArr,
  ] = await Promise.all([
    db.habits.toArray(),
    db.completions.toArray(),
    db.categories.toArray(),
    db.timer_sessions.toArray(),
    db.templates.toArray(),
    db.settings.toArray(),
  ])

  return {
    habits,
    completions,
    categories,
    timer_sessions,
    templates,
    settings: settingsArr[0] || {},
  }
}

// Apply a fully resolved merged dataset to the DB
export async function applyMergedBackup(mergedData) {
  const {
    habits,
    completions,
    categories,
    timer_sessions,
    templates,
    settings,
  } = mergedData

  await db.transaction(
    'rw',
    [
      db.habits,
      db.completions,
      db.categories,
      db.timer_sessions,
      db.templates,
      db.settings,
    ],
    async () => {
      await db.habits.clear()
      await db.completions.clear()
      await db.categories.clear()
      await db.timer_sessions.clear()
      await db.templates.clear()
      await db.settings.clear()

      if (habits?.length)         await db.habits.bulkAdd(habits)
      if (completions?.length)    await db.completions.bulkAdd(completions)
      if (categories?.length)     await db.categories.bulkAdd(categories)
      if (timer_sessions?.length) await db.timer_sessions.bulkAdd(timer_sessions)
      if (templates?.length)      await db.templates.bulkAdd(templates)
      if (settings)               await db.settings.put(settings)
    }
  )

  return true
}