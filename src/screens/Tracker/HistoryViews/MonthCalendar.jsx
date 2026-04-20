import { useState } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isToday,
  addMonths,
  subMonths,
  isFuture,
} from 'date-fns'

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function MonthCalendar({
  habits,
  completionsByDate,
  onDayClick,
  selectedDay,
}) {
  const [viewMonth, setViewMonth] = useState(new Date())

  const monthStart = startOfMonth(viewMonth)
  const monthEnd   = endOfMonth(viewMonth)
  const days       = eachDayOfInterval({
    start: monthStart,
    end: monthEnd,
  })

  // Pad start to Sunday
  const startDow   = getDay(monthStart)
  const paddedDays = [
    ...Array(startDow).fill(null),
    ...days,
  ]

  // Split into weeks
  const weeks = []
  for (let i = 0; i < paddedDays.length; i += 7) {
    weeks.push(paddedDays.slice(i, i + 7))
  }

  function getDayStats(day) {
    if (!day) return null
    const dateStr    = format(day, 'yyyy-MM-dd')
    const dayMap     = completionsByDate[dateStr] || {}
    const statuses   = Object.values(dayMap).map(c => c.status)
    const total      = statuses.length
    const completed  = statuses.filter(s => s === 'completed').length
    const skipped    = statuses.filter(s => s === 'skipped').length
    const rate       = total > 0
      ? Math.round((completed / (total - skipped || 1)) * 100)
      : -1

    return { dateStr, total, completed, skipped, rate }
  }

  function getDayBg(stats, isToday_, isFuture_) {
    if (isFuture_ || !stats || stats.total === 0) return ''
    if (stats.rate === 100) return 'bg-green-700'
    if (stats.rate >= 66)   return 'bg-green-900'
    if (stats.rate >= 33)   return 'bg-amber-900/60'
    if (stats.rate > 0)     return 'bg-red-900/60'
    return 'bg-slate-800'
  }

  const selectedStr = selectedDay
    ? format(selectedDay, 'yyyy-MM-dd')
    : null

  return (
    <div className='card space-y-4'>

      {/* Month navigation */}
      <div className='flex items-center justify-between'>
        <button
          onClick={() => setViewMonth(m => subMonths(m, 1))}
          className='w-8 h-8 flex items-center justify-center
            bg-slate-800 hover:bg-slate-700 text-slate-300
            rounded-lg transition-colors'
        >
          ◀
        </button>
        <h3 className='font-bold text-white'>
          {format(viewMonth, 'MMMM yyyy')}
        </h3>
        <button
          onClick={() => setViewMonth(m => addMonths(m, 1))}
          disabled={
            format(addMonths(viewMonth, 1), 'yyyy-MM') >
            format(new Date(), 'yyyy-MM')
          }
          className='w-8 h-8 flex items-center justify-center
            bg-slate-800 hover:bg-slate-700 text-slate-300
            rounded-lg transition-colors
            disabled:opacity-30 disabled:cursor-not-allowed'
        >
          ▶
        </button>
      </div>

      {/* Day headers */}
      <div className='grid grid-cols-7 gap-1'>
        {DAY_HEADERS.map(d => (
          <div
            key={d}
            className='text-center text-xs text-slate-500
              font-medium py-1'
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className='space-y-1'>
        {weeks.map((week, wi) => (
          <div key={wi} className='grid grid-cols-7 gap-1'>
            {week.map((day, di) => {
              if (!day) {
                return <div key={di} className='aspect-square' />
              }

              const isToday_   = isToday(day)
              const isFuture_  = isFuture(day) && !isToday_
              const stats      = getDayStats(day)
              const bgClass    = getDayBg(stats, isToday_, isFuture_)
              const dateStr    = format(day, 'yyyy-MM-dd')
              const isSelected = dateStr === selectedStr

              return (
                <div
                  key={di}
                  onClick={() => !isFuture_ && onDayClick(day, stats)}
                  className={`aspect-square rounded-xl flex flex-col
                    items-center justify-center cursor-pointer
                    transition-all relative
                    ${bgClass}
                    ${isToday_
                      ? 'ring-2 ring-indigo-500'
                      : ''
                    }
                    ${isSelected
                      ? 'ring-2 ring-white scale-110 z-10'
                      : ''
                    }
                    ${isFuture_
                      ? 'opacity-20 cursor-default'
                      : 'hover:brightness-125'
                    }`}
                >
                  <span className={`text-xs font-bold
                    ${isToday_ ? 'text-indigo-300' :
                      bgClass   ? 'text-white'      :
                      'text-slate-400'
                    }`}>
                    {format(day, 'd')}
                  </span>

                  {/* Completion dots */}
                  {stats && stats.total > 0 && !isFuture_ && (
                    <div className='flex gap-0.5 mt-0.5'>
                      {stats.completed > 0 && (
                        <div className='w-1 h-1 rounded-full
                          bg-green-400' />
                      )}
                      {stats.skipped > 0 && (
                        <div className='w-1 h-1 rounded-full
                          bg-amber-400' />
                      )}
                      {(stats.total - stats.completed - stats.skipped) > 0 && (
                        <div className='w-1 h-1 rounded-full
                          bg-red-400' />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Selected day detail */}
      {selectedDay && (
        <div className='border-t border-slate-800 pt-4
          animate-fade-in-up'>
          <p className='text-sm font-bold text-white mb-3'>
            {format(selectedDay, 'EEEE, MMMM d')}
          </p>

          {(() => {
            const dateStr = format(selectedDay, 'yyyy-MM-dd')
            const dayMap  = completionsByDate[dateStr] || {}
            const entries = Object.entries(dayMap)

            if (entries.length === 0) {
              return (
                <p className='text-xs text-slate-500'>
                  No habits were tracked this day
                </p>
              )
            }

            return (
              <div className='space-y-1.5'>
                {habits
                  .filter(h => dayMap[h.id])
                  .map(habit => {
                    const c = dayMap[habit.id]
                    return (
                      <div
                        key={habit.id}
                        className='flex items-center justify-between
                          py-1.5 px-3 bg-slate-800 rounded-lg'
                      >
                        <span className='text-xs text-slate-300'>
                          {habit.icon} {habit.name}
                        </span>
                        <span className={`text-xs font-bold
                          px-2 py-0.5 rounded-full
                          ${c.status === 'completed'
                            ? 'bg-green-900 text-green-400'
                            : c.status === 'skipped'
                              ? 'bg-amber-900/50 text-amber-400'
                              : 'bg-slate-700 text-slate-400'
                          }`}>
                          {c.status === 'completed' ? '✓ Done' :
                           c.status === 'skipped'   ? '⟳ Skip' :
                           '✗ Missed'}
                        </span>
                      </div>
                    )
                  })}
              </div>
            )
          })()}
        </div>
      )}

      {/* Legend */}
      <div className='flex items-center gap-3 flex-wrap
        pt-2 border-t border-slate-800'>
        {[
          { color: 'bg-green-700',    label: '100%'    },
          { color: 'bg-green-900',    label: '66–99%'  },
          { color: 'bg-amber-900/60', label: '33–65%'  },
          { color: 'bg-red-900/60',   label: '1–32%'   },
          { color: 'bg-slate-800',    label: 'No data' },
        ].map(l => (
          <div key={l.label} className='flex items-center gap-1.5'>
            <div className={`w-3 h-3 rounded ${l.color}`} />
            <span className='text-xs text-slate-400'>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}