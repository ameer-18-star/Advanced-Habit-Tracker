export const HABIT_COLORS = [
  { id: 'indigo',  hex: '#6366f1', label: 'Indigo'  },
  { id: 'violet',  hex: '#8b5cf6', label: 'Violet'  },
  { id: 'pink',    hex: '#ec4899', label: 'Pink'     },
  { id: 'rose',    hex: '#f43f5e', label: 'Rose'     },
  { id: 'red',     hex: '#ef4444', label: 'Red'      },
  { id: 'orange',  hex: '#f97316', label: 'Orange'   },
  { id: 'amber',   hex: '#f59e0b', label: 'Amber'    },
  { id: 'yellow',  hex: '#eab308', label: 'Yellow'   },
  { id: 'lime',    hex: '#84cc16', label: 'Lime'     },
  { id: 'green',   hex: '#22c55e', label: 'Green'    },
  { id: 'teal',    hex: '#14b8a6', label: 'Teal'     },
  { id: 'cyan',    hex: '#06b6d4', label: 'Cyan'     },
]

// Get hex color for a habit — falls back to section color
export function getHabitColor(habit, sectionColor) {
  if (!habit.accent_color) return sectionColor
  const found = HABIT_COLORS.find(c => c.id === habit.accent_color)
  return found ? found.hex : sectionColor
}

// Global accent color map keyed by color id
export const ACCENT_COLOR_MAP = {
  indigo: '#6366f1',
  violet: '#8b5cf6',
  pink:   '#ec4899',
  rose:   '#f43f5e',
  red:    '#ef4444',
  orange: '#f97316',
  amber:  '#f59e0b',
  yellow: '#eab308',
  lime:   '#84cc16',
  green:  '#22c55e',
  teal:   '#14b8a6',
  cyan:   '#06b6d4',
}

// Get the global accent color hex from settings
export function getGlobalAccentColor(settings) {
  const id = settings?.globalAccentColor || 'indigo'
  return ACCENT_COLOR_MAP[id] || ACCENT_COLOR_MAP.indigo
}