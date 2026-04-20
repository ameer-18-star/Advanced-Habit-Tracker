import { format, subDays, eachDayOfInterval, isToday } from 'date-fns'
import { SECTION_COLORS, SECTION_LABELS } from '../../../utils/constants'

function CompletionDot({ status }) {
  if (status === 'completed') return (
    <div className='w-2 h-2 rounded-full bg-green-500 flex-shrink-0' />
  )
  if (status === 'skipped') return (
    <div className='w-2 h-2 rounded-full bg-amber-500 flex-shrink-0' />
  )
  return (
    <div className='w-2 h-2 rounded-full bg-slate-700 flex-shrink-0' />
  )
}

export default function WeekGrid({ habits, completionsByDate, sectionColors: customColors }) {
  const colors = customColors || SECTION_COLORS
  const today = new Date()
  const days  = eachDayOfInterval({
    start: subDays(today, 6),
    end: today,
  })

  if (habits.length === 0) {
    return (
      <div className='card text-center py-12'>
        <p className='text-slate-400'>No habits to show</p>
      </div>
    )
  }

  return (
    <div className='card overflow-x-auto'>
      <table className='w-full min-w-[500px]'>
        <thead>
          <tr>
            {/* Habit name column */}
            <th className='text-left text-xs text-slate-400
              font-medium pb-3 pr-4 w-40'>
              Habit
            </th>

            {/* Day columns */}
            {days.map(day => (
              <th
                key={format(day, 'yyyy-MM-dd')}
                className='text-center pb-3 px-1'
              >
                <div className={`text-xs font-bold
                  ${isToday(day)
                    ? 'text-indigo-400'
                    : 'text-slate-400'
                  }`}>
                  {format(day, 'EEE')}
                </div>
                <div className={`text-xs mt-0.5
                  ${isToday(day)
                    ? 'text-indigo-300'
                    : 'text-slate-500'
                  }`}>
                  {format(day, 'd')}
                </div>
              </th>
            ))}

            {/* Rate column */}
            <th className='text-right text-xs text-slate-400
              font-medium pb-3 pl-4'>
              Rate
            </th>
          </tr>
        </thead>

        <tbody className='divide-y divide-slate-800'>
          {habits.map(habit => {
            const sColor = colors[habit.section]

            // Calculate week rate
            let weekDone  = 0
            let weekTotal = 0

            const cells = days.map(day => {
              const dateStr     = format(day, 'yyyy-MM-dd')
              const dayCompletions = completionsByDate[dateStr] || {}
              const status      = dayCompletions[habit.id]?.status
              if (status) {
                weekTotal++
                if (status === 'completed') weekDone++
              }
              return { dateStr, status, isToday_: isToday(day) }
            })

            const weekRate = weekTotal > 0
              ? Math.round((weekDone / weekTotal) * 100)
              : null

            return (
              <tr key={habit.id} className='group'>
                {/* Habit name */}
                <td className='py-2.5 pr-4'>
                  <div className='flex items-center gap-2'>
                    <div
                      className='w-1.5 h-1.5 rounded-full flex-shrink-0'
                      style={{ backgroundColor: sColor }}
                    />
                    <span className='text-xs text-slate-300 truncate
                      max-w-[120px]'>
                      {habit.icon} {habit.name}
                    </span>
                  </div>
                </td>

                {/* Day cells */}
                {cells.map(({ dateStr, status, isToday_ }) => (
                  <td
                    key={dateStr}
                    className='text-center px-1 py-2.5'
                  >
                    <div className='flex justify-center'>
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center
                          justify-center text-xs font-bold transition-all
                          ${isToday_
                            ? 'ring-1 ring-indigo-500'
                            : ''
                          }
                          ${status === 'completed'
                            ? 'bg-green-700 text-white'
                            : status === 'skipped'
                              ? 'bg-amber-800/50 text-amber-400'
                              : 'bg-slate-800 text-slate-600'
                          }`}
                      >
                        {status === 'completed' ? '✓' :
                         status === 'skipped'   ? '⟳' :
                         '·'}
                      </div>
                    </div>
                  </td>
                ))}

                {/* Rate */}
                <td className='text-right pl-4 py-2.5'>
                  {weekRate !== null ? (
                    <span
                      className={`text-xs font-bold
                        ${weekRate === 100 ? 'text-green-400' :
                          weekRate >= 60   ? 'text-indigo-400' :
                          weekRate >= 30   ? 'text-amber-400' :
                          'text-red-400'
                        }`}
                    >
                      {weekRate}%
                    </span>
                  ) : (
                    <span className='text-xs text-slate-600'>—</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Legend */}
      <div className='flex items-center gap-4 mt-4 pt-3
        border-t border-slate-800'>
        {[
          { color: 'bg-green-700',      label: 'Completed' },
          { color: 'bg-amber-800/50',   label: 'Skipped'   },
          { color: 'bg-slate-800',      label: 'Missed'    },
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