import { useState, useEffect } from 'react'
import {
  format,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
  getDay,
  isFuture,
  isToday,
  differenceInDays,
} from 'date-fns'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsForHabit } from '../../db/completions.db'
import { SECTION_COLORS, SECTION_LABELS } from '../../utils/constants'
import { getSectionColor } from '../../utils/getSectionColors'
import { useAppStore } from '../../store/index'

const MONTH_NAMES = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
]

function buildStreakMap(completions) {
  // Returns a map of dateStr -> { status, streakLength }
  const completedDates = new Set(
    completions
      .filter(c => c.status === 'completed')
      .map(c => c.scheduled_date)
  )
  const skippedDates = new Set(
    completions
      .filter(c => c.status === 'skipped')
      .map(c => c.scheduled_date)
  )

  // Sort completed dates
  const sorted = [...completedDates].sort()

  // Build streak chains
  const streakMap = {}

  let streakStart = null
  let streakLen   = 0

  for (let i = 0; i < sorted.length; i++) {
    const date = sorted[i]
    const prev = sorted[i - 1]

    if (
      prev &&
      differenceInDays(
        new Date(date + 'T00:00:00'),
        new Date(prev + 'T00:00:00')
      ) === 1
    ) {
      // Continuing streak
      streakLen++
    } else {
      // New streak
      streakLen   = 1
      streakStart = date
    }

    streakMap[date] = {
      status:      'completed',
      streakLength: streakLen,
      isStreakEnd:  i === sorted.length - 1 ||
        differenceInDays(
          new Date(sorted[i + 1] + 'T00:00:00'),
          new Date(date         + 'T00:00:00')
        ) !== 1,
    }
  }

  // Add skipped dates
  skippedDates.forEach(d => {
    if (!streakMap[d]) {
      streakMap[d] = { status: 'skipped', streakLength: 0 }
    }
  })

  return streakMap
}

function getCellColor(dayInfo, streakLength) {
  if (!dayInfo) return '#0f172a'
  if (dayInfo.status === 'skipped') return '#78350f'
  if (dayInfo.status === 'completed') {
    if (streakLength >= 30) return '#15803d'
    if (streakLength >= 14) return '#16a34a'
    if (streakLength >= 7)  return '#22c55e'
    if (streakLength >= 3)  return '#4ade80'
    return '#86efac'
  }
  return '#1e293b'
}

function YearGrid({ habit, year, streakMap, completionDates }) {
  const settings  = useAppStore(s => s.settings)
  const yearStart = startOfYear(new Date(year, 0, 1))
  const yearEnd   = endOfYear(new Date(year, 0, 1))
  const allDays   = eachDayOfInterval({ start: yearStart, end: yearEnd })

  // Group by month
  const months = MONTH_NAMES.map((name, mi) => {
    const monthDays = allDays.filter(
      d => d.getMonth() === mi
    )
    return { name, days: monthDays }
  })

  const totalDays      = completionDates.size
  const currentStreak  = habit.streak_current || 0
  const bestStreak     = habit.streak_best    || 0

  return (
    <div className='card space-y-4'>

      {/* Habit header */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>
        <div className='flex items-center gap-3'>
          <span className='text-2xl'>{habit.icon || '📌'}</span>
          <div>
            <p className='font-bold text-white'>{habit.name}</p>
            <div className='flex items-center gap-2 mt-0.5'>
              <div
                className='w-2 h-2 rounded-full'
                style={{
                  backgroundColor: getSectionColor(settings, habit.section)
                }}
              />
              <span className='text-xs text-slate-400'>
                {SECTION_LABELS[habit.section]}
              </span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className='flex items-center gap-4'>
          <div className='text-center'>
            <p className='text-xl font-black text-orange-400'>
              🔥 {currentStreak}
            </p>
            <p className='text-xs text-slate-500'>Current</p>
          </div>
          <div className='text-center'>
            <p className='text-xl font-black text-yellow-400'>
              ⭐ {bestStreak}
            </p>
            <p className='text-xs text-slate-500'>Best</p>
          </div>
          <div className='text-center'>
            <p className='text-xl font-black text-green-400'>
              {totalDays}
            </p>
            <p className='text-xs text-slate-500'>Total Days</p>
          </div>
        </div>
      </div>

      {/* Month grids */}
      <div className='grid grid-cols-3 md:grid-cols-4 gap-4'>
        {months.map(({ name, days }) => {
          // Pad to start on correct weekday
          const firstDow  = getDay(days[0])
          const padded    = [
            ...Array(firstDow).fill(null),
            ...days,
          ]

          return (
            <div key={name}>
              <p className='text-xs text-slate-400 font-bold mb-2'>
                {name}
              </p>
              <div className='grid grid-cols-7 gap-0.5'>
                {padded.map((day, di) => {
                  if (!day) {
                    return (
                      <div key={`pad-${di}`} className='w-3 h-3' />
                    )
                  }

                  const dateStr  = format(day, 'yyyy-MM-dd')
                  const isFuture_ = isFuture(day) && !isToday(day)
                  const dayInfo  = streakMap[dateStr]
                  const streak   = dayInfo?.streakLength || 0
                  const bgColor  = isFuture_
                    ? '#0f172a'
                    : getCellColor(dayInfo, streak)

                  return (
                    <div
                      key={dateStr}
                      title={`${format(day, 'MMM d')}${
                        dayInfo?.status === 'completed'
                          ? ` — ✓ Day ${streak} of streak`
                          : dayInfo?.status === 'skipped'
                            ? ' — Skipped'
                            : ''
                      }`}
                      className={`w-3 h-3 rounded-sm
                        transition-all hover:scale-150
                        hover:z-10 relative cursor-default
                        ${isToday(day)
                          ? 'ring-1 ring-white'
                          : ''
                        }
                        ${isFuture_ ? 'opacity-20' : ''}
                      `}
                      style={{ backgroundColor: bgColor }}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Color legend */}
      <div className='flex items-center gap-3 flex-wrap
        pt-3 border-t border-slate-800'>
        <span className='text-xs text-slate-500'>Less</span>
        {[
          { color: '#1e293b', label: 'None'    },
          { color: '#86efac', label: '1–2d'    },
          { color: '#4ade80', label: '3–6d'    },
          { color: '#22c55e', label: '7–13d'   },
          { color: '#16a34a', label: '14–29d'  },
          { color: '#15803d', label: '30d+'    },
          { color: '#78350f', label: 'Skipped' },
        ].map(l => (
          <div key={l.label} className='flex items-center gap-1'>
            <div
              className='w-3 h-3 rounded-sm'
              style={{ backgroundColor: l.color }}
            />
            <span className='text-xs text-slate-500'>
              {l.label}
            </span>
          </div>
        ))}
        <span className='text-xs text-slate-500'>More</span>
      </div>
    </div>
  )
}

export default function StreakCalendar() {
  const [habits, setHabits]           = useState([])
  const [streakMaps, setStreakMaps]   = useState({})
  const [completionSets, setCompletionSets] = useState({})
  const [loading, setLoading]         = useState(true)
  const [year, setYear]               = useState(
    new Date().getFullYear()
  )
  const [selectedHabit, setSelectedHabit] = useState(null)
  const [filter, setFilter]           = useState('all')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const habitList = await getAllHabits()

        const maps    = {}
        const cSets   = {}

        await Promise.all(
          habitList.map(async habit => {
            const completions = await getCompletionsForHabit(
              habit.id
            )
            maps[habit.id]  = buildStreakMap(completions)
            cSets[habit.id] = new Set(
              completions
                .filter(c => c.status === 'completed')
                .map(c => c.scheduled_date)
            )
          })
        )

        setHabits(habitList)
        setStreakMaps(maps)
        setCompletionSets(cSets)
        if (habitList.length > 0) {
          setSelectedHabit(habitList[0].id)
        }
      } catch (err) {
        console.error('StreakCalendar error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-16'>
        <div className='text-center'>
          <div className='text-4xl mb-3'>🔥</div>
          <p className='text-slate-400'>Building streak calendars...</p>
        </div>
      </div>
    )
  }

  if (habits.length === 0) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>🔥</div>
        <p className='text-white font-bold mb-2'>No habits yet</p>
        <p className='text-slate-400 text-sm'>
          Add some habits to see your streak calendars
        </p>
      </div>
    )
  }

  const currentYear = new Date().getFullYear()

  // Filter habits
  const filtered = habits.filter(h => {
    if (filter === 'active')  return (h.streak_current || 0) > 0
    if (filter === 'best')    return (h.streak_best    || 0) >= 7
    return true
  })

  const displayHabit = habits.find(h => h.id === selectedHabit)

  return (
    <div className='space-y-5'>

      {/* Header */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>
        <h2 className='font-bold text-white'>
          Streak Calendar
        </h2>

        {/* Year selector */}
        <div className='flex items-center gap-2'>
          <button
            onClick={() => setYear(y => y - 1)}
            className='w-8 h-8 flex items-center justify-center
              bg-slate-800 hover:bg-slate-700 text-slate-300
              rounded-lg transition-colors'
          >
            ◀
          </button>
          <span className='text-white font-bold w-12
            text-center'>
            {year}
          </span>
          <button
            onClick={() => setYear(y => y + 1)}
            disabled={year >= currentYear}
            className='w-8 h-8 flex items-center justify-center
              bg-slate-800 hover:bg-slate-700 text-slate-300
              rounded-lg transition-colors
              disabled:opacity-30 disabled:cursor-not-allowed'
          >
            ▶
          </button>
        </div>
      </div>

      {/* Habit selector + filter */}
      <div className='flex items-start justify-between
        flex-wrap gap-3'>

        {/* Filter */}
        <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
          {[
            { value: 'all',    label: 'All Habits'     },
            { value: 'active', label: '🔥 Active Streak' },
            { value: 'best',   label: '⭐ 7+ Best'     },
          ].map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${filter === f.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Habit pill selector */}
      <div className='flex flex-wrap gap-2'>
        {filtered.map(h => (
          <button
            key={h.id}
            onClick={() => setSelectedHabit(h.id)}
            className={`flex items-center gap-2 px-3 py-2
              rounded-xl text-sm transition-all border
              ${selectedHabit === h.id
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
              }`}
          >
            <span>{h.icon || '📌'}</span>
            <span className='truncate max-w-[120px]'>
              {h.name}
            </span>
            {(h.streak_current || 0) > 0 && (
              <span className='text-xs text-orange-400 font-bold'>
                🔥{h.streak_current}
              </span>
            )}
          </button>
        ))}

        {filtered.length === 0 && (
          <p className='text-slate-500 text-sm py-2'>
            No habits match this filter
          </p>
        )}
      </div>

      {/* Year calendar for selected habit */}
      {displayHabit && streakMaps[displayHabit.id] && (
        <YearGrid
          habit={displayHabit}
          year={year}
          streakMap={streakMaps[displayHabit.id]}
          completionDates={
            completionSets[displayHabit.id] || new Set()
          }
        />
      )}

    </div>
  )
}