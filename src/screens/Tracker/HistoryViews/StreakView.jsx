import { format, subDays, eachDayOfInterval } from 'date-fns'

function StreakChain({ habit, completionsByDate, days }) {
  const streak  = habit.streak_current || 0
  const best    = habit.streak_best    || 0

  return (
    <div className='card space-y-3'>
      {/* Habit header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <span className='text-xl'>{habit.icon || '📌'}</span>
          <p className='font-medium text-white text-sm'>
            {habit.name}
          </p>
        </div>
        <div className='flex items-center gap-3'>
          <div className='text-center'>
            <p className='text-lg font-bold text-orange-400'>
              🔥 {streak}
            </p>
            <p className='text-xs text-slate-500'>Current</p>
          </div>
          <div className='text-center'>
            <p className='text-lg font-bold text-yellow-400'>
              ⭐ {best}
            </p>
            <p className='text-xs text-slate-500'>Best</p>
          </div>
        </div>
      </div>

      {/* Chain visualization — last 30 days */}
      <div className='flex flex-wrap gap-1'>
        {days.map(day => {
          const dateStr  = format(day, 'yyyy-MM-dd')
          const dayMap   = completionsByDate[dateStr] || {}
          const status   = dayMap[habit.id]?.status

          return (
            <div
              key={dateStr}
              title={`${format(day, 'MMM d')} — ${status || 'no data'}`}
              className={`w-6 h-6 rounded-md flex items-center
                justify-center text-xs transition-all
                hover:scale-110 cursor-default
                ${status === 'completed'
                  ? 'bg-orange-600 text-white'
                  : status === 'skipped'
                    ? 'bg-amber-800/50 text-amber-500'
                    : 'bg-slate-800 text-slate-600'
                }`}
            >
              {status === 'completed' ? '🔥' :
               status === 'skipped'   ? '⟳'  :
               '·'}
            </div>
          )
        })}
      </div>

      {/* Progress bar toward goal */}
      {best > 0 && (
        <div>
          <div className='flex justify-between text-xs
            text-slate-500 mb-1'>
            <span>Streak progress</span>
            <span>{streak}/{best} (best)</span>
          </div>
          <div className='h-1.5 bg-slate-800 rounded-full
            overflow-hidden'>
            <div
              className='h-1.5 bg-orange-500 rounded-full
                transition-all duration-500'
              style={{
                width: best > 0
                  ? `${Math.min((streak / best) * 100, 100)}%`
                  : '0%',
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function StreakView({ habits, completionsByDate }) {
  const today = new Date()
  const days  = eachDayOfInterval({
    start: subDays(today, 29),
    end: today,
  })

  // Sort habits by current streak descending
  const sorted = [...habits].sort(
    (a, b) => (b.streak_current || 0) - (a.streak_current || 0)
  )

  if (sorted.length === 0) {
    return (
      <div className='card text-center py-12'>
        <div className='text-4xl mb-3'>🔥</div>
        <p className='text-slate-400'>No habits to show streaks for</p>
      </div>
    )
  }

  return (
    <div className='space-y-4'>
      {/* Summary */}
      <div className='card'>
        <p className='text-sm font-bold text-white mb-3'>
          🔥 Streak Summary
        </p>
        <div className='grid grid-cols-3 gap-3'>
          <div className='text-center bg-slate-800 rounded-xl p-3'>
            <p className='text-2xl font-bold text-orange-400'>
              {Math.max(...habits.map(h => h.streak_current || 0))}
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Longest Active
            </p>
          </div>
          <div className='text-center bg-slate-800 rounded-xl p-3'>
            <p className='text-2xl font-bold text-yellow-400'>
              {Math.max(...habits.map(h => h.streak_best || 0))}
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              All Time Best
            </p>
          </div>
          <div className='text-center bg-slate-800 rounded-xl p-3'>
            <p className='text-2xl font-bold text-green-400'>
              {habits.filter(h => (h.streak_current || 0) > 0).length}
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Active Streaks
            </p>
          </div>
        </div>
      </div>

      {/* Individual habit chains */}
      {sorted.map(habit => (
        <StreakChain
          key={habit.id}
          habit={habit}
          completionsByDate={completionsByDate}
          days={days}
        />
      ))}
    </div>
  )
}