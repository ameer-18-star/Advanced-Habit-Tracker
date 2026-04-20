// Task Types
export const TASK_TYPES = {
  DAILY_HABIT: 'daily_habit',
  PERIODIC_TASK: 'periodic_task',
  ONE_TIME_TASK: 'one_time_task',
}

// Sections
export const SECTIONS = {
  HAVE_TO_DO: 'have_to_do',
  NEED_TO_DO: 'need_to_do',
  WOULD_DO: 'would_do',
}

export const SECTION_LABELS = {
  have_to_do: 'I Have To Do',
  need_to_do: 'I Need To Do',
  would_do: 'I Would Do',
}

export const SECTION_COLORS = {
  have_to_do: '#DC2626',
  need_to_do: '#D97706',
  would_do: '#16A34A',
}

export const SECTION_BG = {
  have_to_do: 'bg-red-900/20 border-red-800',
  need_to_do: 'bg-amber-900/20 border-amber-800',
  would_do: 'bg-green-900/20 border-green-800',
}

export const SECTION_BADGE = {
  have_to_do: 'bg-red-600 text-white',
  need_to_do: 'bg-amber-600 text-white',
  would_do: 'bg-green-600 text-white',
}

// Frequency Types
export const FREQUENCY_TYPES = {
  HOURLY: 'hourly',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  EVERY_N_DAYS: 'every_n_days',
  SOME_DAYS_PER_PERIOD: 'some_days_per_period',
  SPECIFIC_DAYS: 'specific_days',
}

// Evaluation Types
export const EVAL_TYPES = {
  YES_NO: 'yes_no',
  NUMERIC: 'numeric',
  CHECKLIST: 'checklist',
  TIMER: 'timer',
  STOPWATCH: 'stopwatch',
}

// Priority
export const PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
}

export const PRIORITY_COLORS = {
  low: 'text-slate-400',
  medium: 'text-blue-400',
  high: 'text-orange-400',
  critical: 'text-red-400',
}

// Days of week
export const DAYS_OF_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export const DAY_LABELS = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
}

// Duration quick pick presets in minutes
export const DURATION_PRESETS = [
  { label: '5m',   value: 5   },
  { label: '10m',  value: 10  },
  { label: '15m',  value: 15  },
  { label: '30m',  value: 30  },
  { label: '45m',  value: 45  },
  { label: '1h',   value: 60  },
  { label: '1.5h', value: 90  },
  { label: '2h',   value: 120 },
]

// Default system categories seeded on first launch
export const DEFAULT_CATEGORIES = [
  { id: 'cat-health',   name: 'Health & Fitness', icon: '💪', color: '#EF4444', is_system: true },
  { id: 'cat-mind',     name: 'Mindfulness',      icon: '🧘', color: '#8B5CF6', is_system: true },
  { id: 'cat-learn',    name: 'Learning',          icon: '📚', color: '#3B82F6', is_system: true },
  { id: 'cat-work',     name: 'Work',              icon: '💼', color: '#F59E0B', is_system: true },
  { id: 'cat-social',   name: 'Social',            icon: '👥', color: '#10B981', is_system: true },
  { id: 'cat-finance',  name: 'Finance',           icon: '💰', color: '#6366F1', is_system: true },
  { id: 'cat-home',     name: 'Home',              icon: '🏠', color: '#F97316', is_system: true },
  { id: 'cat-creative', name: 'Creative',          icon: '🎨', color: '#EC4899', is_system: true },
]

// App routes
export const ROUTES = {
  TRACKER:    '/',
  ADD_HABIT:  '/add-habit',
  EDIT_HABIT: '/edit-habit/:id',
  STATISTICS: '/statistics',
  TAGS:       '/tags',
  TIMER:      '/timer',
  SETTINGS:   '/settings',
}

export const TIME_GROUPS = {
  MORNING:   'morning',
  AFTERNOON: 'afternoon',
  EVENING:   'evening',
  ANYTIME:   'anytime',
}

export const TIME_GROUP_LABELS = {
  morning:   '🌅 Morning',
  afternoon: '☀️ Afternoon',
  evening:   '🌙 Evening',
  anytime:   '⏰ Anytime',
}

export const TIME_GROUP_COLORS = {
  morning:   '#f59e0b',
  afternoon: '#3b82f6',
  evening:   '#8b5cf6',
  anytime:   '#6b7280',
}

export const TIME_GROUP_HOURS = {
  morning:   { start: 5,  end: 12 },
  afternoon: { start: 12, end: 17 },
  evening:   { start: 17, end: 22 },
  anytime:   { start: 0,  end: 24 },
}