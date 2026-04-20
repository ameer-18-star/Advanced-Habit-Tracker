import { SECTION_LABELS } from './constants'

// Valid values for validation
const VALID_SECTIONS = [
  'have_to_do',
  'need_to_do',
  'would_do',
]

const VALID_PRIORITIES = ['high', 'medium', 'low']

const VALID_FREQ_TYPES = [
  'daily',
  'weekly',
  'some_days_per_period',
]

const VALID_EVAL_TYPES = [
  'yes_no',
  'numeric',
  'checklist',
  'timer',
  'stopwatch',
]

/**
 * Parse a CSV string into an array of objects
 */
export function parseCSV(text) {
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return { rows: [], error: 'CSV file is empty or has no data rows' }
  }

  // Parse header
  const headers = parseCSVLine(lines[0]).map(h =>
    h.trim().toLowerCase().replace(/\s+/g, '_')
  )

  const rows = []
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i])
    const row    = {}
    headers.forEach((h, j) => {
      row[h] = values[j]?.trim() || ''
    })
    rows.push({ ...row, _line: i + 1 })
  }

  return { rows, error: null }
}

/**
 * Parse a single CSV line respecting quoted fields
 */
function parseCSVLine(line) {
  const result = []
  let current  = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current)
  return result
}

/**
 * Validate a parsed row and return errors array
 */
export function validateRow(row) {
  const errors = []

  if (!row.name || row.name.length < 1) {
    errors.push('Name is required')
  }
  if (row.name && row.name.length > 100) {
    errors.push('Name must be under 100 characters')
  }
  if (row.section && !VALID_SECTIONS.includes(row.section)) {
    errors.push(
      `Section must be one of: ${VALID_SECTIONS.join(', ')}`
    )
  }
  if (row.priority && !VALID_PRIORITIES.includes(row.priority)) {
    errors.push(
      `Priority must be one of: ${VALID_PRIORITIES.join(', ')}`
    )
  }
  if (
    row.frequency_type &&
    !VALID_FREQ_TYPES.includes(row.frequency_type)
  ) {
    errors.push(
      `Frequency must be one of: ${VALID_FREQ_TYPES.join(', ')}`
    )
  }
  if (
    row.evaluation_type &&
    !VALID_EVAL_TYPES.includes(row.evaluation_type)
  ) {
    errors.push(
      `Evaluation must be one of: ${VALID_EVAL_TYPES.join(', ')}`
    )
  }
  if (
    row.duration_minutes &&
    isNaN(Number(row.duration_minutes))
  ) {
    errors.push('Duration must be a number')
  }

  return errors
}

/**
 * Convert a validated row to a habit object ready for DB insert
 */
export function rowToHabit(row) {
  return {
    name:             row.name || 'Unnamed Habit',
    icon:             row.icon || '📌',
    section:          VALID_SECTIONS.includes(row.section)
      ? row.section
      : 'would_do',
    priority:         VALID_PRIORITIES.includes(row.priority)
      ? row.priority
      : 'medium',
    frequency_type:   VALID_FREQ_TYPES.includes(row.frequency_type)
      ? row.frequency_type
      : 'daily',
    frequency_config: {},
    evaluation_type:  VALID_EVAL_TYPES.includes(row.evaluation_type)
      ? row.evaluation_type
      : 'yes_no',
    evaluation_config: {},
    duration_minutes: Number(row.duration_minutes) || 0,
    notes:            row.notes || '',
    is_active:        true,
    is_archived:      false,
    is_paused:        false,
    paused_until:     null,
    streak_current:   0,
    streak_best:      0,
    display_order:    999,
  }
}

/**
 * Generate and download a template CSV
 */
export function downloadTemplateCSV() {
  const headers = [
    'name',
    'icon',
    'section',
    'priority',
    'frequency_type',
    'evaluation_type',
    'duration_minutes',
    'notes',
  ]

  const examples = [
    [
      'Drink Water',
      '💧',
      'have_to_do',
      'high',
      'daily',
      'numeric',
      '0',
      'Drink 8 glasses per day',
    ],
    [
      'Morning Run',
      '🏃',
      'need_to_do',
      'medium',
      'daily',
      'yes_no',
      '30',
      'Run before breakfast',
    ],
    [
      'Read',
      '📚',
      'would_do',
      'low',
      'daily',
      'yes_no',
      '20',
      'Read before bed',
    ],
  ]

  const lines = [
    headers.join(','),
    ...examples.map(row =>
      row.map(v => `"${v}"`).join(',')
    ),
  ]

  const blob = new Blob(
    [lines.join('\n')],
    { type: 'text/csv;charset=utf-8;' }
  )
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = 'habit-import-template.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}