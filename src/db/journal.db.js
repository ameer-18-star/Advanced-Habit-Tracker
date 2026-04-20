import { db } from './database'

// Journal entries stored in settings table with prefix 'journal:'
// Key format: 'journal:YYYY-MM-DD'

export async function getJournalEntry(date) {
  try {
    const record = await db.settings.get(`journal:${date}`)
    return record || null
  } catch {
    return null
  }
}

export async function saveJournalEntry(date, content, mood = null) {
  const entry = {
    id:         `journal:${date}`,
    date,
    content,
    mood,
    updatedAt:  new Date().toISOString(),
  }
  await db.settings.put(entry)
  return entry
}

export async function deleteJournalEntry(date) {
  await db.settings.delete(`journal:${date}`)
}

export async function getAllJournalEntries() {
  try {
    const all = await db.settings.toArray()
    return all
      .filter(r => r.id?.startsWith('journal:'))
      .sort((a, b) => b.date.localeCompare(a.date))
  } catch {
    return []
  }
}

export async function searchJournalEntries(query) {
  const all = await getAllJournalEntries()
  if (!query.trim()) return all
  const q = query.toLowerCase()
  return all.filter(e =>
    e.content?.toLowerCase().includes(q) ||
    e.date?.includes(q)
  )
}