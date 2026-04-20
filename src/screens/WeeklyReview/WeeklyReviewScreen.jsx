import { useState, useEffect } from 'react'
import { format, subDays, eachDayOfInterval, startOfWeek, endOfWeek } from 'date-fns'
import { getHabitsForDate, getAllHabits } from '../../db/habits.db'
import { getCompletionsForDate } from '../../db/completions.db'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'

function getRating(rate) {
  if (rate >= 90) return { label: 'Perfect Week! 🏆', color: '#22c55e' }
  if (rate >= 75) return { label: 'Great Week! 🎉',   color: '#10b981' }
  if (rate >= 50) return { label: 'Good Progress 👍', color: '#f59e0b' }
  if (rate >= 25) return { label: 'Keep Going 💪',    color: '#f97316' }
  return           { label: 'Room to Grow 🌱',        color: '#ef4444' }
}

export default function WeeklyReviewScreen() {
  const { settings } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  // Which week are we viewing (0 = this week, -1 = last week, etc.)
  const [weekOffset, setWeekOffset] = useState(0)
  const [loading,    setLoading]    = useState(true)
  const [data,       setData]       = useState(null)

  useEffect(() => {
    loadWeekData(weekOffset)
  }, [weekOffset])

  async function loadWeekData(offset) {
    setLoading(true)
    try {
      const today     = new Date()
      const weekStart = startOfWeek(
        subDays(today, -offset * 7),
        { weekStartsOn: settings.weekStartsOn === 'sunday' ? 0 : 1 }
      )
      const weekEnd = endOfWeek(
        subDays(today, -offset * 7),
        { weekStartsOn: settings.weekStartsOn === 'sunday' ? 0 : 1 }
      )

      const days = eachDayOfInterval({
        start: weekStart,
        end:   weekEnd > today ? today : weekEnd,
      })

      // Per-day stats
      const dayStats = []
      const habitMap = {}  // habitId → { name, icon, color, days: Set }

      for (const day of days) {
        const dateStr    = format(day, 'yyyy-MM-dd')
        const habits     = await getHabitsForDate(dateStr)
        const completions = await getCompletionsForDate(dateStr)

        const completedSet = new Set(
          completions
            .filter(c => c.status === 'completed')
            .map(c => c.habit_id)
        )
        const skippedSet = new Set(
          completions
            .filter(c => c.status === 'skipped')
            .map(c => c.habit_id)
        )

        const activeHabits = habits.filter(h => !h.is_paused)
        const completed    = activeHabits.filter(h =>
          completedSet.has(h.id)
        ).length
        const skipped = activeHabits.filter(h =>
          skippedSet.has(h.id)
        ).length

        dayStats.push({
          date:      dateStr,
          label:     format(day, 'EEE'),
          dayNum:    format(day, 'd'),
          total:     activeHabits.length,
          completed,
          skipped,
          rate:      activeHabits.length > 0
            ? Math.round((completed / activeHabits.length) * 100)
            : 0,
        })

        // Per-habit tracking
        activeHabits.forEach(h => {
          if (!habitMap[h.id]) {
            habitMap[h.id] = {
              id:        h.id,
              name:      h.name,
              icon:      h.icon || '📌',
              color:     h.color || '#6366f1',
              section:   h.section,
              streak:    h.streak_current || 0,
              completed: 0,
              skipped:   0,
              days:      [],
            }
          }
          habitMap[h.id].days.push(dateStr)
          if (completedSet.has(h.id)) habitMap[h.id].completed++
          if (skippedSet.has(h.id))   habitMap[h.id].skipped++
        })
      }

      // Sort habits by completion rate desc
      const habits = Object.values(habitMap)
        .map(h => ({
          ...h,
          rate: h.days.length > 0
            ? Math.round((h.completed / h.days.length) * 100)
            : 0,
        }))
        .sort((a, b) => b.rate - a.rate)

      const totalCompleted = dayStats.reduce(
        (s, d) => s + d.completed, 0
      )
      const totalPossible = dayStats.reduce(
        (s, d) => s + d.total, 0
      )
      const overallRate = totalPossible > 0
        ? Math.round((totalCompleted / totalPossible) * 100)
        : 0

      const bestDay   = [...dayStats].sort((a, b) => b.rate - a.rate)[0]
      const worstDay  = [...dayStats]
        .filter(d => d.total > 0)
        .sort((a, b) => a.rate - b.rate)[0]
      const bestHabit = habits[0]
      const worstHabit = habits[habits.length - 1]

      setData({
        weekStart,
        weekEnd,
        days,
        dayStats,
        habits,
        totalCompleted,
        totalPossible,
        overallRate,
        bestDay,
        worstDay,
        bestHabit,
        worstHabit,
      })
    } catch (err) {
      console.error('Weekly review load error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <div className='text-center'>
          <div className='text-4xl mb-3'>📊</div>
          <p className='text-slate-400'>Loading weekly review...</p>
        </div>
      </div>
    )
  }

  if (!data) return null

  const rating = getRating(data.overallRate)

  return (
    <div className='w-full space-y-6 pb-10'>

      {/* Header */}
      <div className='flex items-center justify-between flex-wrap gap-3'>
        <div>
          <h1 className='text-2xl font-bold text-white'>
            Weekly Review
          </h1>
          <p className='text-slate-400 text-sm mt-1'>
            {format(data.weekStart, 'MMM d')} –{' '}
            {format(data.weekEnd, 'MMM d, yyyy')}
          </p>
        </div>

        {/* Week navigator */}
        <div className='flex items-center gap-2'>
          <button
            onClick={() => setWeekOffset(o => o - 1)}
            className='p-2 bg-slate-800 hover:bg-slate-700
              text-slate-300 rounded-xl transition-colors'
          >
            ←
          </button>
          <span className='text-sm text-slate-400 min-w-[80px]
            text-center'>
            {weekOffset === 0
              ? 'This week'
              : weekOffset === -1
                ? 'Last week'
                : `${Math.abs(weekOffset)} weeks ago`
            }
          </span>
          <button
            onClick={() => setWeekOffset(o => Math.min(0, o + 1))}
            disabled={weekOffset === 0}
            className='p-2 bg-slate-800 hover:bg-slate-700
              text-slate-300 rounded-xl transition-colors
              disabled:opacity-30'
          >
            →
          </button>
        </div>
      </div>

      {/* ── Overall score ── */}
      <div
        className='rounded-2xl p-6 border flex items-center
          gap-6'
        style={{
          backgroundColor: rating.color + '10',
          borderColor:     rating.color + '30',
        }}
      >
        {/* Big ring */}
        <div className='relative flex-shrink-0'>
          <svg width={100} height={100} className='-rotate-90'>
            <circle cx={50} cy={50} r={40} fill='none'
              stroke='#1e293b' strokeWidth={8} />
            <circle cx={50} cy={50} r={40} fill='none'
              stroke={rating.color}
              strokeWidth={8}
              strokeDasharray={2 * Math.PI * 40}
              strokeDashoffset={
                2 * Math.PI * 40 * (1 - data.overallRate / 100)
              }
              strokeLinecap='round'
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>
          <div className='absolute inset-0 flex flex-col
            items-center justify-center'>
            <span className='text-2xl font-black text-white'>
              {data.overallRate}%
            </span>
          </div>
        </div>

        <div>
          <p
            className='text-xl font-black'
            style={{ color: rating.color }}
          >
            {rating.label}
          </p>
          <p className='text-slate-300 text-sm mt-1'>
            {data.totalCompleted} of {data.totalPossible} habits
            completed this week
          </p>
          <div className='flex gap-4 mt-3'>
            <div>
              <p className='text-xs text-slate-500'>Best day</p>
              <p className='text-sm font-bold text-white'>
                {data.bestDay?.label} ({data.bestDay?.rate}%)
              </p>
            </div>
            {data.worstDay && data.worstDay.id !== data.bestDay?.id && (
              <div>
                <p className='text-xs text-slate-500'>Needs work</p>
                <p className='text-sm font-bold text-white'>
                  {data.worstDay?.label} ({data.worstDay?.rate}%)
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Day-by-day bar chart ── */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white'>Daily Breakdown</h2>
        <div className='flex items-end gap-2 h-32'>
          {data.dayStats.map(day => (
            <div key={day.date}
              className='flex-1 flex flex-col items-center gap-1'>
              {/* Bar */}
              <div className='w-full flex flex-col justify-end
                relative h-24 bg-slate-800/50 rounded-lg
                overflow-hidden'>
                <div
                  className='w-full rounded-b-lg transition-all
                    duration-700'
                  style={{
                    height:          `${day.rate}%`,
                    backgroundColor: day.rate >= 80
                      ? '#22c55e'
                      : day.rate >= 50
                        ? '#f59e0b'
                        : day.rate > 0
                          ? '#ef4444'
                          : '#1e293b',
                    minHeight:       day.rate > 0 ? 4 : 0,
                  }}
                />
                {day.rate > 0 && (
                  <span
                    className='absolute top-1 left-0 right-0
                      text-center text-xs font-bold'
                    style={{
                      color: day.rate >= 80 ? '#bbf7d0'
                        : day.rate >= 50 ? '#fde68a'
                        : '#fecaca',
                    }}
                  >
                    {day.rate}%
                  </span>
                )}
              </div>
              <span className='text-xs text-slate-500 font-medium'>
                {day.label}
              </span>
              <span className='text-xs text-slate-600'>
                {day.dayNum}
              </span>
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className='flex gap-4 text-xs text-slate-500'>
          <span className='flex items-center gap-1'>
            <span className='w-3 h-3 rounded bg-green-500
              inline-block' />
            ≥80%
          </span>
          <span className='flex items-center gap-1'>
            <span className='w-3 h-3 rounded bg-amber-500
              inline-block' />
            50–79%
          </span>
          <span className='flex items-center gap-1'>
            <span className='w-3 h-3 rounded bg-red-500
              inline-block' />
            &lt;50%
          </span>
        </div>
      </div>

      {/* ── Per-habit performance ── */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white'>Habit Performance</h2>
        <div className='space-y-3'>
          {data.habits.map(habit => (
            <div key={habit.id} className='space-y-1'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <span className='text-lg'>{habit.icon}</span>
                  <span className='text-sm text-white font-medium
                    truncate max-w-[180px]'>
                    {habit.name}
                  </span>
                  {habit.streak > 0 && (
                    <span className='text-xs text-orange-400'>
                      🔥{habit.streak}
                    </span>
                  )}
                </div>
                <div className='flex items-center gap-3'>
                  <span className='text-xs text-slate-400'>
                    {habit.completed}/{habit.days.length} days
                  </span>
                  <span
                    className='text-sm font-bold min-w-[40px]
                      text-right'
                    style={{
                      color: habit.rate >= 80 ? '#22c55e'
                        : habit.rate >= 50 ? '#f59e0b'
                        : '#ef4444',
                    }}
                  >
                    {habit.rate}%
                  </span>
                </div>
              </div>
              {/* Progress bar */}
              <div className='h-1.5 bg-slate-800 rounded-full
                overflow-hidden'>
                <div
                  className='h-full rounded-full transition-all
                    duration-700'
                  style={{
                    width:           `${habit.rate}%`,
                    backgroundColor: habit.rate >= 80 ? '#22c55e'
                      : habit.rate >= 50 ? '#f59e0b'
                      : '#ef4444',
                  }}
                />
              </div>
            </div>
          ))}

          {data.habits.length === 0 && (
            <p className='text-slate-500 text-sm text-center py-4'>
              No habits tracked this week
            </p>
          )}
        </div>
      </div>

      {/* ── Wins & Improvements ── */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        {/* Wins */}
        <div className='card space-y-3'>
          <h3 className='font-bold text-green-400'>
            🏆 This Week's Wins
          </h3>
          {data.habits.filter(h => h.rate === 100).length > 0 ? (
            <div className='space-y-2'>
              {data.habits
                .filter(h => h.rate === 100)
                .map(h => (
                  <div key={h.id}
                    className='flex items-center gap-2 text-sm'>
                    <span>{h.icon}</span>
                    <span className='text-white'>{h.name}</span>
                    <span className='text-green-400 ml-auto
                      font-bold text-xs'>
                      100%
                    </span>
                  </div>
                ))}
            </div>
          ) : data.habits.filter(h => h.rate >= 70).length > 0 ? (
            <div className='space-y-2'>
              {data.habits
                .filter(h => h.rate >= 70)
                .slice(0, 3)
                .map(h => (
                  <div key={h.id}
                    className='flex items-center gap-2 text-sm'>
                    <span>{h.icon}</span>
                    <span className='text-white'>{h.name}</span>
                    <span className='text-green-400 ml-auto
                      font-bold text-xs'>
                      {h.rate}%
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <p className='text-slate-500 text-sm'>
              Complete habits consistently to see wins here!
            </p>
          )}
        </div>

        {/* Needs improvement */}
        <div className='card space-y-3'>
          <h3 className='font-bold text-amber-400'>
            💡 Focus On Next Week
          </h3>
          {data.habits.filter(h => h.rate < 50 && h.days.length > 0)
            .length > 0 ? (
            <div className='space-y-2'>
              {data.habits
                .filter(h => h.rate < 50 && h.days.length > 0)
                .slice(0, 3)
                .map(h => (
                  <div key={h.id}
                    className='flex items-center gap-2 text-sm'>
                    <span>{h.icon}</span>
                    <span className='text-white'>{h.name}</span>
                    <span className='text-amber-400 ml-auto
                      font-bold text-xs'>
                      {h.rate}%
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <p className='text-slate-500 text-sm'>
              Great — all habits above 50% this week!
            </p>
          )}
        </div>
      </div>

      {/* ── Motivational quote ── */}
      <div
        className='rounded-2xl p-5 text-center'
        style={{
          backgroundColor: '#1e1b4b30',
          border:          '1px solid #6366f130',
        }}
      >
        <p className='text-slate-300 text-sm italic'>
          {data.overallRate >= 80
            ? '"Excellence is not a destination but a continuous journey." Keep it up!'
            : data.overallRate >= 50
              ? '"Progress, not perfection. Every completed habit is a win."'
              : '"Small steps every day lead to big changes. Start again tomorrow."'
          }
        </p>
      </div>
    </div>
  )
}