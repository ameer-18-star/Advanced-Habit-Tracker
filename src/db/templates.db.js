import { db } from './database'
import { v4 as uuidv4 } from 'uuid'

// Built-in system templates seeded on first launch
const SYSTEM_TEMPLATES = [
  {
    id: 'tmpl-morning-run',
    name: 'Morning Run',
    description: 'Start your day with a run',
    category_id: 'cat-health',
    section: 'need_to_do',
    duration_minutes: 30,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'yes_no',
      icon: '🏃',
      color: '#EF4444',
      priority: 'medium',
    },
  },
  {
    id: 'tmpl-drink-water',
    name: 'Drink 8 Glasses of Water',
    description: 'Stay hydrated throughout the day',
    category_id: 'cat-health',
    section: 'have_to_do',
    duration_minutes: 5,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'numeric',
      evaluation_config: { target: 8, unit: 'glasses' },
      icon: '💧',
      color: '#3B82F6',
      priority: 'high',
    },
  },
  {
    id: 'tmpl-meditation',
    name: 'Daily Meditation',
    description: '10 minutes of mindfulness',
    category_id: 'cat-mind',
    section: 'need_to_do',
    duration_minutes: 10,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'timer',
      evaluation_config: { goal_minutes: 10 },
      icon: '🧘',
      color: '#8B5CF6',
      priority: 'medium',
    },
  },
  {
    id: 'tmpl-reading',
    name: 'Read 30 Pages',
    description: 'Read every day to learn and grow',
    category_id: 'cat-learn',
    section: 'need_to_do',
    duration_minutes: 30,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'numeric',
      evaluation_config: { target: 30, unit: 'pages' },
      icon: '📚',
      color: '#3B82F6',
      priority: 'medium',
    },
  },
  {
    id: 'tmpl-journaling',
    name: 'Daily Journaling',
    description: 'Write your thoughts every day',
    category_id: 'cat-mind',
    section: 'would_do',
    duration_minutes: 15,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'stopwatch',
      icon: '✍️',
      color: '#F59E0B',
      priority: 'low',
    },
  },
  {
    id: 'tmpl-workout',
    name: 'Workout 3x Per Week',
    description: 'Strength training or cardio',
    category_id: 'cat-health',
    section: 'need_to_do',
    duration_minutes: 60,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'some_days_per_period',
      frequency_config: { count: 3, period: 'week' },
      evaluation_type: 'yes_no',
      icon: '💪',
      color: '#EF4444',
      priority: 'high',
    },
  },
  {
    id: 'tmpl-planning',
    name: 'Daily Planning',
    description: 'Plan your day every morning',
    category_id: 'cat-work',
    section: 'have_to_do',
    duration_minutes: 15,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'checklist',
      evaluation_config: {
        items: [
          { label: 'Review yesterday', done: false },
          { label: 'Set top 3 priorities', done: false },
          { label: 'Check calendar', done: false },
        ],
      },
      icon: '🎯',
      color: '#F59E0B',
      priority: 'high',
    },
  },
  {
    id: 'tmpl-sleep',
    name: 'Sleep by 10pm',
    description: 'Get consistent quality sleep',
    category_id: 'cat-health',
    section: 'have_to_do',
    duration_minutes: 480,
    is_system: true,
    usage_count: 0,
    default_config: {
      type: 'daily_habit',
      frequency_type: 'daily',
      evaluation_type: 'yes_no',
      icon: '😴',
      color: '#6366F1',
      priority: 'high',
    },
  },
]

// Seed system templates on first launch
export async function seedTemplates() {
  const count = await db.templates.count()
  if (count === 0) {
    await db.templates.bulkAdd(SYSTEM_TEMPLATES)
    console.log('System templates seeded')
  }
}

// Get all templates
export async function getAllTemplates() {
  return db.templates.toArray()
}

// Get templates by category
export async function getTemplatesByCategory(categoryId) {
  return db.templates
    .filter(t => t.category_id === categoryId)
    .toArray()
}

// Create a user template from a habit config
export async function createTemplate(data) {
  const id = uuidv4()
  await db.templates.add({
    id,
    ...data,
    is_system: false,
    usage_count: 0,
    created_at: new Date().toISOString(),
  })
  return id
}

// Delete a user-created template
export async function deleteTemplate(id) {
  const tmpl = await db.templates.get(id)
  if (tmpl?.is_system) {
    throw new Error('Cannot delete a system template')
  }
  await db.templates.delete(id)
}

// Increment usage count when template is used
export async function incrementTemplateUsage(id) {
  const tmpl = await db.templates.get(id)
  if (tmpl) {
    await db.templates.update(id, {
      usage_count: (tmpl.usage_count || 0) + 1,
    })
  }
}

// Alias for saving a habit as a custom template
export async function saveTemplate(habitData) {
  return createTemplate({
    ...habitData,
    is_custom: true,
  })
}