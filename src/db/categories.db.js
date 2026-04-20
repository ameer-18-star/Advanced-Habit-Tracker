import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Get all categories
export async function getAllCategories() {
  return db.categories.toArray()
}

// Create a new category
export async function createCategory(data) {
  const id = uuidv4()
  await db.categories.add({
    id,
    ...data,
    is_system: false,
    created_at: new Date().toISOString(),
  })
  return id
}

// Update a category
export async function updateCategory(id, data) {
  await db.categories.update(id, data)
}

// Delete a category
// reassignTo = category id to move habits to (optional)
export async function deleteCategory(id, reassignTo = null) {
  // Check if system category
  const cat = await db.categories.get(id)
  if (cat?.is_system) {
    throw new Error('Cannot delete a system category')
  }

  // Reassign or unassign habits
  const habits = await db.habits
    .filter(h => h.category_id === id)
    .toArray()

  for (const habit of habits) {
    await db.habits.update(habit.id, {
      category_id: reassignTo || null,
      updated_at: new Date().toISOString(),
    })
  }

  await db.categories.delete(id)
}

// Merge source category into target category
export async function mergeCategories(sourceId, targetId) {
  const source = await db.categories.get(sourceId)
  if (source?.is_system) {
    throw new Error('Cannot merge a system category')
  }

  // Move all habits from source to target
  const habits = await db.habits
    .filter(h => h.category_id === sourceId)
    .toArray()

  for (const habit of habits) {
    await db.habits.update(habit.id, {
      category_id: targetId,
      updated_at: new Date().toISOString(),
    })
  }

  await db.categories.delete(sourceId)
}

// Get habit count per category
export async function getCategoryHabitCounts() {
  const habits = await db.habits
    .filter(h => !h.is_archived && !h.deleted_at)
    .toArray()

  const counts = {}
  for (const habit of habits) {
    const cid = habit.category_id || 'uncategorized'
    counts[cid] = (counts[cid] || 0) + 1
  }
  return counts
}