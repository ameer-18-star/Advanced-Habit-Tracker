import { useState } from 'react'
import { format, parseISO, isToday, isYesterday } from 'date-fns'

/**
 * NotesTimeline
 * Shows all completions that have notes, grouped by month.
 * Drop this inside HabitDetailDrawer below the MiniCalendar.
 *
 * Props:
 *   completions — full array from getCompletionsForHabit()
 *   accentColor — habit accent hex string
 */
export default function NotesTimeline({ completions, accentColor }) {
  const [expanded, setExpanded] = useState(false)
  const [search,   setSearch]   = useState('')

  // Only completions that have a note
  const withNotes = completions
    .filter(c => c.notes && c.notes.trim().length > 0)
    .sort((a, b) =>
      new Date(b.scheduled_date) - new Date(a.scheduled_date)
    )

  if (withNotes.length === 0) {
    return (
      <div className='bg-slate-800/50 rounded-xl p-4 text-center'>
        <p className='text-2xl mb-1'>📝</p>
        <p className='text-sm text-slate-400'>
          No notes yet. Add a note when completing this habit
          to start your journal.
        </p>
      </div>
    )
  }

  // Filter by search
  const filtered = search.trim()
    ? withNotes.filter(c =>
        c.notes.toLowerCase().includes(search.toLowerCase())
      )
    : withNotes

  // How many to show (collapsed = 3, expanded = all)
  const visible = expanded ? filtered : filtered.slice(0, 3)

  // Group by month label
  function monthLabel(dateStr) {
    const d = parseISO(dateStr)
    if (isToday(d))     return 'Today'
    if (isYesterday(d)) return 'Yesterday'
    return format(d, 'MMMM yyyy')
  }

  function dayLabel(dateStr) {
    const d = parseISO(dateStr)
    if (isToday(d))     return 'Today'
    if (isYesterday(d)) return 'Yesterday'
    return format(d, 'EEE, MMM d yyyy')
  }

  const STATUS_STYLE = {
    completed: { bg: 'bg-green-900/40',  text: 'text-green-400',  label: '✓ Done'   },
    skipped:   { bg: 'bg-amber-900/30',  text: 'text-amber-400',  label: '⟳ Skip'   },
    missed:    { bg: 'bg-slate-700',     text: 'text-slate-400',  label: '✗ Missed' },
  }

  return (
    <div className='space-y-3'>

      {/* Header row */}
      <div className='flex items-center justify-between'>
        <p className='text-xs text-slate-400 font-bold uppercase
          tracking-wider'>
          📝 Notes Timeline
          <span className='ml-2 text-slate-600 font-normal normal-case'>
            ({withNotes.length} entr{withNotes.length === 1 ? 'y' : 'ies'})
          </span>
        </p>
      </div>

      {/* Search — only show if more than 5 entries */}
      {withNotes.length > 5 && (
        <div className='relative'>
          <input
            type='text'
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder='Search notes...'
            className='w-full bg-slate-800 border border-slate-700
              text-slate-200 text-sm rounded-xl px-4 py-2
              placeholder-slate-500 focus:outline-none
              focus:border-slate-500 transition-colors'
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className='absolute right-3 top-1/2 -translate-y-1/2
                text-slate-500 hover:text-slate-300 transition-colors'
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* Notes list */}
      {filtered.length === 0 ? (
        <p className='text-sm text-slate-500 text-center py-3'>
          No notes match "{search}"
        </p>
      ) : (
        <div className='space-y-2'>
          {visible.map(c => {
            const s = STATUS_STYLE[c.status] || STATUS_STYLE.missed
            return (
              <div
                key={c.id}
                className='bg-slate-800 rounded-xl p-3 space-y-2
                  border border-slate-700/50
                  hover:border-slate-600 transition-colors'
              >
                {/* Date + status row */}
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    {/* Accent dot */}
                    <div
                      className='w-2 h-2 rounded-full flex-shrink-0'
                      style={{ backgroundColor: accentColor }}
                    />
                    <span className='text-xs font-medium text-slate-300'>
                      {dayLabel(c.scheduled_date)}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-0.5
                      rounded-full ${s.bg} ${s.text}`}
                  >
                    {s.label}
                  </span>
                </div>

                {/* Note text */}
                <p className='text-sm text-slate-200 leading-relaxed
                  italic pl-4'>
                  "{c.notes}"
                </p>

                {/* Extra data row */}
                {(c.value_numeric != null || c.completed_at) && (
                  <div className='flex items-center gap-3 pl-4
                    text-xs text-slate-500'>
                    {c.value_numeric != null && (
                      <span>📊 {c.value_numeric}</span>
                    )}
                    {c.completed_at && (
                      <span>
                        🕐 {format(
                          new Date(c.completed_at),
                          'h:mm a'
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Show more / less */}
      {filtered.length > 3 && (
        <button
          onClick={() => setExpanded(e => !e)}
          className='w-full py-2 text-xs font-medium
            text-slate-400 hover:text-white
            bg-slate-800/50 hover:bg-slate-800
            rounded-xl transition-colors'
        >
          {expanded
            ? '▲ Show less'
            : `▼ Show ${filtered.length - 3} more note${
                filtered.length - 3 !== 1 ? 's' : ''
              }`
          }
        </button>
      )}
    </div>
  )
}