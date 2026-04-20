import { format } from 'date-fns'
import { SECTION_LABELS } from './constants'

/**
 * Convert an array of objects to a CSV string
 */
function toCSV(rows, columns) {
  const header = columns.map(c => `"${c.label}"`).join(',')
  const lines  = rows.map(row =>
    columns.map(c => {
      const val = row[c.key] ?? ''
      // Escape double quotes and wrap in quotes
      return `"${String(val).replace(/"/g, '""')}"`
    }).join(',')
  )
  return [header, ...lines].join('\n')
}

/**
 * Trigger a browser download of a text file
 */
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Export all completions as CSV
 * Each row = one completion record
 */
export function exportCompletionsCSV(completions, habits) {
  // Build habit lookup map
  const habitMap = {}
  habits.forEach(h => { habitMap[h.id] = h })

  const rows = completions
    .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
    .map(c => {
      const habit = habitMap[c.habit_id] || {}
      return {
        date:         c.scheduled_date,
        day:          c.scheduled_date
          ? format(
              new Date(c.scheduled_date + 'T00:00:00'),
              'EEEE'
            )
          : '',
        habit_name:   habit.name   || 'Unknown',
        habit_icon:   habit.icon   || '',
        section:      SECTION_LABELS[habit.section] || habit.section || '',
        priority:     habit.priority || '',
        status:       c.status || '',
        value_numeric: c.value_numeric ?? '',
        notes:        c.notes || '',
        completed_at: c.completed_at
          ? format(new Date(c.completed_at), 'yyyy-MM-dd HH:mm')
          : '',
        streak_at_time: habit.streak_current || 0,
      }
    })

  const columns = [
    { key: 'date',          label: 'Date'           },
    { key: 'day',           label: 'Day of Week'    },
    { key: 'habit_name',    label: 'Habit'          },
    { key: 'habit_icon',    label: 'Icon'           },
    { key: 'section',       label: 'Section'        },
    { key: 'priority',      label: 'Priority'       },
    { key: 'status',        label: 'Status'         },
    { key: 'value_numeric', label: 'Numeric Value'  },
    { key: 'notes',         label: 'Notes'          },
    { key: 'completed_at',  label: 'Completed At'   },
    { key: 'streak_at_time',label: 'Current Streak' },
  ]

  const csv      = toCSV(rows, columns)
  const filename = `habit-tracker-export-${format(
    new Date(), 'yyyy-MM-dd'
  )}.csv`

  downloadFile(csv, filename, 'text/csv;charset=utf-8;')
  return rows.length
}

/**
 * Export habits list as CSV
 * Each row = one habit
 */
export function exportHabitsCSV(habits) {
  const rows = habits.map(h => ({
    name:           h.name         || '',
    icon:           h.icon         || '',
    section:        SECTION_LABELS[h.section] || h.section || '',
    priority:       h.priority     || '',
    frequency_type: h.frequency_type || '',
    evaluation_type: h.evaluation_type || '',
    duration_mins:  h.duration_minutes || '',
    streak_current: h.streak_current   || 0,
    streak_best:    h.streak_best      || 0,
    is_paused:      h.is_paused ? 'Yes' : 'No',
    created_at:     h.created_at
      ? format(new Date(h.created_at), 'yyyy-MM-dd')
      : '',
  }))

  const columns = [
    { key: 'name',            label: 'Habit Name'      },
    { key: 'icon',            label: 'Icon'            },
    { key: 'section',         label: 'Section'         },
    { key: 'priority',        label: 'Priority'        },
    { key: 'frequency_type',  label: 'Frequency'       },
    { key: 'evaluation_type', label: 'Evaluation Type' },
    { key: 'duration_mins',   label: 'Duration (mins)' },
    { key: 'streak_current',  label: 'Current Streak'  },
    { key: 'streak_best',     label: 'Best Streak'     },
    { key: 'is_paused',       label: 'Paused'          },
    { key: 'created_at',      label: 'Created On'      },
  ]

  const csv      = toCSV(rows, columns)
  const filename = `habit-tracker-habits-${format(
    new Date(), 'yyyy-MM-dd'
  )}.csv`

  downloadFile(csv, filename, 'text/csv;charset=utf-8;')
  return rows.length
}