import { useState, useEffect, useRef } from 'react'
import DailyJournal from './DailyJournal'
import {
  eachDayOfInterval,
  startOfYear,
  endOfYear,
  startOfMonth,
  endOfMonth,
  format,
  isToday,
  isFuture,
  getDay,
  getWeek,
} from 'date-fns'
import { getAllHabits, isHabitDueOnDate } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { SECTION_COLORS, SECTION_LABELS } from '../../utils/constants'
import { getSectionColors } from '../../utils/getSectionColors'
import { useAppStore } from '../../store/index'
import RoutinesScreen from './RoutineRunner'
import HabitReviewMode from './HabitReviewMode'

const MONTH_NAMES = [
  'January','February','March','April',
  'May','June','July','August',
  'September','October','November','December',
]

const DAY_INITIALS = ['S','M','T','W','T','F','S']

// Color for a single day cell
const isLightMode = () =>
  document.documentElement.classList.contains('dark') === false

function getDayColor(rate, isFutureDay, hasData, isNoHabits) {
  const light = isLightMode()
  if (isFutureDay)  return light ? '#e2e8f0' : '#0f172a'
  if (isNoHabits)   return light ? '#e2e8f0' : '#0f172a'
  if (!hasData)     return light ? '#cbd5e1' : '#1a1a2e'
  if (rate === 0)   return '#fca5a5'
  if (rate < 33)    return light ? '#fca5a5' : '#991b1b'
  if (rate < 66)    return light ? '#fcd34d' : '#b45309'
  if (rate < 100)   return light ? '#86efac' : '#15803d'
  return '#16a34a'
}

function getDayBorder(rate, isFutureDay, hasData, isToday_) {
  const light = isLightMode()
  if (isToday_) return '#6366f1'
  if (isFutureDay || !hasData) return light ? '#cbd5e1' : '#1e293b'
  if (rate === 100) return '#22c55e'
  if (rate >= 66)   return '#16a34a'
  if (rate >= 33)   return '#d97706'
  return '#dc2626'
}

// Single day cell component
function DayCell({ day, data, onClick, size = 18 }) {
  if (!day) {
    return <div style={{ width: size, height: size }} />
  }

  const dateStr   = format(day, 'yyyy-MM-dd')
  const isFutureDay = isFuture(day) && !isToday(day)
  const isToday_  = isToday(day)
  const hasData   = data?.hasData ?? false
  const rate      = data?.rate ?? -1
  const isNoHabits = !hasData && !isFutureDay

  const bg     = getDayColor(rate, isFutureDay, hasData, isNoHabits)
  const border = getDayBorder(rate, isFutureDay, hasData, isToday_)

  return (
    <div
      onClick={() => !isFutureDay && onClick && onClick(day, data)}
      title={isFutureDay ? format(day, 'MMM d') : undefined}
      className={`rounded-sm flex-shrink-0 transition-transform
        ${!isFutureDay ? 'cursor-pointer hover:scale-125 hover:z-10' : ''}
        ${isToday_ ? 'ring-2 ring-indigo-500 ring-offset-1 ring-offset-slate-900' : ''}
        relative`}
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        border: `1px solid ${border}`,
      }}
    >
      {isToday_ && (
        <div className='absolute inset-0 flex items-center
          justify-center'>
          <div className='w-1 h-1 rounded-full bg-indigo-400' />
        </div>
      )}
    </div>
  )
}

// Single month block
function MonthBlock({
  month,
  year,
  dayData,
  onDayClick,
  selectedDate,
}) {
  const monthStart = startOfMonth(new Date(year, month, 1))
  const monthEnd   = endOfMonth(new Date(year, month, 1))
  const days       = eachDayOfInterval({
    start: monthStart,
    end: monthEnd,
  })

  // Pad start to Sunday
  const startDow = getDay(monthStart)
  const paddedDays = [
    ...Array(startDow).fill(null),
    ...days,
  ]

  // Split into weeks
  const weeks = []
  for (let i = 0; i < paddedDays.length; i += 7) {
    weeks.push(paddedDays.slice(i, i + 7))
  }

  // Month stats
  const monthDays = days.map(d => {
    const ds = format(d, 'yyyy-MM-dd')
    return dayData[ds]
  }).filter(Boolean)

  const activeDays   = monthDays.filter(d => d.hasData).length
  const perfectDays  = monthDays.filter(
    d => d.hasData && d.rate === 100
  ).length
  const monthRate    = activeDays > 0
    ? Math.round((perfectDays / activeDays) * 100)
    : 0

  const monthColor =
    monthRate >= 80 ? '#16a34a' :
    monthRate >= 50 ? '#d97706' :
    monthRate >= 20 ? '#dc2626' :
    '#475569'

  return (
    <div className='bg-slate-900 border border-slate-800
      rounded-xl p-4 space-y-3 hover:border-slate-700
      transition-colors'>

      {/* Month header */}
      <div className='flex items-center justify-between'>
        <h3 className='font-bold text-white text-sm'>
          {MONTH_NAMES[month]}
        </h3>
        {activeDays > 0 && (
          <span
            className='text-xs font-bold px-2 py-0.5 rounded-full'
            style={{
              backgroundColor: monthColor + '20',
              color: monthColor,
            }}
          >
            {monthRate}%
          </span>
        )}
      </div>

      {/* Day of week headers */}
      <div className='flex gap-0.5'>
        {DAY_INITIALS.map((d, i) => (
          <div
            key={i}
            className='text-center text-slate-600 flex-shrink-0'
            style={{
              width: 18,
              fontSize: 9,
              lineHeight: '18px',
            }}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className='space-y-0.5'>
        {weeks.map((week, wi) => (
          <div key={wi} className='flex gap-0.5'>
            {week.map((day, di) => {
              const dateStr = day
                ? format(day, 'yyyy-MM-dd')
                : null
              const isSelected = dateStr === selectedDate

              return (
                <div
                  key={di}
                  className={isSelected
                    ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900 rounded-sm'
                    : ''
                  }
                >
                  <DayCell
                    day={day}
                    data={dateStr ? dayData[dateStr] : null}
                    onClick={onDayClick}
                    size={18}
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Month footer stats */}
      <div className='flex items-center justify-between pt-2
        border-t border-slate-800 mt-1'>
        <span className='text-xs text-slate-500'>
          {perfectDays} perfect
        </span>
        <span className='text-xs text-slate-500'>
          {activeDays} active
        </span>
        <span className='text-xs text-slate-500'>
          {days.length} days
        </span>
      </div>
    </div>
  )
}

// Day detail panel — shown when a day is clicked
function DayDetailPanel({ day, data, habits, completions, onClose, sectionColors }) {
  if (!day || !data) return null

  const dateStr    = format(day, 'yyyy-MM-dd')
  const dayHabits  = habits.filter(h => isHabitDueOnDate(h, dateStr))
  const dayCompletions = completions.filter(
    c => c.scheduled_date === dateStr
  )

  const completedIds = new Set(
    dayCompletions
      .filter(c => c.status === 'completed')
      .map(c => c.habit_id)
  )

  return (
    <div className='card animate-fade-in-up sticky top-4'>
      <div className='flex items-center justify-between mb-4'>
        <div>
          <h3 className='font-bold text-white'>
            {format(day, 'EEEE')}
          </h3>
          <p className='text-slate-400 text-sm'>
            {format(day, 'MMMM d, yyyy')}
          </p>
        </div>
        <button
          onClick={onClose}
          className='text-slate-400 hover:text-white transition-colors'
        >
          ✕
        </button>
      </div>

      {/* Rate bar */}
      {data.hasData && (
        <div className='mb-4'>
          <div className='flex justify-between text-xs
            text-slate-400 mb-1'>
            <span>{data.completed}/{data.total} completed</span>
            <span
              className={
                data.rate === 100 ? 'text-green-400' :
                data.rate >= 50   ? 'text-amber-400' :
                'text-red-400'
              }
            >
              {data.rate}%
            </span>
          </div>
          <div className='h-2 bg-slate-800 rounded-full overflow-hidden'>
            <div
              className='h-2 rounded-full transition-all duration-500'
              style={{
                width: `${data.rate}%`,
                backgroundColor:
                  data.rate === 100 ? '#16a34a' :
                  data.rate >= 50   ? '#d97706' :
                  '#dc2626',
              }}
            />
          </div>
        </div>
      )}

      {/* Habit list */}
      {dayHabits.length === 0 ? (
        <p className='text-slate-500 text-sm text-center py-4'>
          No habits were scheduled this day
        </p>
      ) : (
        <div className='space-y-2'>
          {dayHabits.map(habit => {
            const done = completedIds.has(habit.id)
            const sColor = sectionColors?.[habit.section] || SECTION_COLORS[habit.section] // uses default, DayDetailPanel has no store access
            return (
              <div
                key={habit.id}
                className={`flex items-center gap-3 p-2.5
                  rounded-lg transition-colors
                  ${done
                    ? 'bg-green-900/20 border border-green-800/30'
                    : 'bg-slate-800 border border-slate-700'
                  }`}
              >
                <span className='text-lg flex-shrink-0'>
                  {habit.icon || '📌'}
                </span>
                <div className='flex-1 min-w-0'>
                  <p className={`text-sm font-medium truncate
                    ${done
                      ? 'line-through text-slate-400'
                      : 'text-white'
                    }`}>
                    {habit.name}
                  </p>
                  <div
                    className='text-xs mt-0.5'
                    style={{ color: sColor }}
                  >
                    {SECTION_LABELS[habit.section]}
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-full flex items-center
                    justify-center text-xs font-bold flex-shrink-0
                    ${done
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-700 text-slate-500'
                    }`}
                >
                  {done ? '✓' : '✗'}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function ProductivityScreen() {
  const [mainTab, setMainTab] = useState('calendar')
  const settings      = useAppStore(s => s.settings)
  const sectionColors = getSectionColors(settings)
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const [dayData, setDayData] = useState({})
  const [habits, setHabits] = useState([])
  const [allCompletions, setAllCompletions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState(null)
  const [selectedDayData, setSelectedDayData] = useState(null)
  const [sectionFilter, setSectionFilter] = useState('all')
  const [yearStats, setYearStats] = useState({
    activeDays: 0,
    perfectDays: 0,
    totalCompletions: 0,
    bestStreak: 0,
    avgRate: 0,
  })

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const yearStart = startOfYear(new Date(year, 0, 1))
        const yearEnd   = endOfYear(new Date(year, 0, 1))
        const today     = new Date()
        const end       = yearEnd > today ? today : yearEnd

        const fromStr = format(yearStart, 'yyyy-MM-dd')
        const toStr   = format(end, 'yyyy-MM-dd')

        const [habitList, completions] = await Promise.all([
          getAllHabits(),
          getCompletionsInRange(fromStr, toStr),
        ])

        setHabits(habitList)
        setAllCompletions(completions)

        const days = eachDayOfInterval({
          start: yearStart,
          end,
        })

        const data    = {}
        let activeDays      = 0
        let perfectDays     = 0
        let totalCompletions = 0
        let bestStreak      = 0
        let currentStreak   = 0
        let rateSum         = 0
        let rateCount       = 0

        for (const day of days) {
          const dateStr = format(day, 'yyyy-MM-dd')

          // Filter habits by section if needed
          const relevantHabits = habitList.filter(h => {
            if (sectionFilter !== 'all' && h.section !== sectionFilter) {
              return false
            }
            return isHabitDueOnDate(h, dateStr)
          })

          const doneCount = completions.filter(c =>
            c.scheduled_date === dateStr &&
            c.status === 'completed' &&
            (sectionFilter === 'all' ||
              relevantHabits.find(h => h.id === c.habit_id))
          ).length

          const total   = relevantHabits.length
          const rate    = total > 0
            ? Math.round((doneCount / total) * 100)
            : -1
          const hasData = total > 0

          data[dateStr] = {
            date: dateStr,
            completed: doneCount,
            total,
            rate,
            hasData,
          }

          if (hasData) {
            activeDays++
            totalCompletions += doneCount
            rateSum += rate
            rateCount++
            if (rate === 100) {
              perfectDays++
              currentStreak++
              if (currentStreak > bestStreak) {
                bestStreak = currentStreak
              }
            } else {
              currentStreak = 0
            }
          }
        }

        setDayData(data)
        setYearStats({
          activeDays,
          perfectDays,
          totalCompletions,
          bestStreak,
          avgRate: rateCount > 0
            ? Math.round(rateSum / rateCount)
            : 0,
        })
      } catch (err) {
        console.error('Productivity screen error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [year, sectionFilter])

  function handleDayClick(day, data) {
    const dateStr = format(day, 'yyyy-MM-dd')
    setSelectedDay(day)
    setSelectedDayData(data)
  }

  const months = Array.from({ length: 12 }, (_, i) => i)

  return (
    <div className='space-y-6 pb-10'>

      {/* Main tab switcher */}
      <div className='flex gap-1 bg-slate-900 rounded-xl p-1
        overflow-x-auto'>
        {[
          { value: 'calendar', label: '📅 Calendar'  },
          { value: 'journal',  label: '📔 Journal'   },
          { value: 'review',   label: '📋 Review'    },
          { value: 'routines', label: '🌅 Routines'  },
        ].map(tab => (
          <button
            key={tab.value}
            onClick={() => setMainTab(tab.value)}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors whitespace-nowrap
              px-3
              ${mainTab === tab.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Journal tab */}
      {mainTab === 'journal' && <DailyJournal />}

      {/* Review tab */}
      {mainTab === 'review' && <HabitReviewMode />}

      {/* Routines tab */}
      {mainTab === 'routines' && <RoutinesScreen />}

      {/* Calendar tab */}
      {mainTab === 'calendar' && (
      <div className='space-y-6 mt-2'>

      {/* Header */}
      <div className='flex items-center justify-between flex-wrap gap-4'>
        <div>
          <h1 className='text-2xl font-bold text-white'>
            Yearly Productivity
          </h1>
          <p className='text-slate-400 text-sm mt-1'>
            Every day of the year — click any day to see details
          </p>
        </div>

        {/* Year Selector */}
        <div className='flex items-center gap-2'>
          <button
            onClick={() => setYear(y => y - 1)}
            className='w-9 h-9 flex items-center justify-center
              bg-slate-800 hover:bg-slate-700 text-slate-300
              rounded-lg transition-colors'
          >
            ◀
          </button>
          <span className='text-white font-bold text-lg w-16
            text-center'>
            {year}
          </span>
          <button
            onClick={() => setYear(y => y + 1)}
            disabled={year >= currentYear}
            className='w-9 h-9 flex items-center justify-center
              bg-slate-800 hover:bg-slate-700 text-slate-300
              rounded-lg transition-colors
              disabled:opacity-30 disabled:cursor-not-allowed'
          >
            ▶
          </button>
        </div>
      </div>

      {/* Section Filter */}
      <div className='flex gap-2 flex-wrap pt-1'>
        <button
          onClick={() => setSectionFilter('all')}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium
            transition-colors
            ${sectionFilter === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
        >
          All Habits
        </button>
        {Object.entries(SECTION_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSectionFilter(key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium
              transition-colors`}
            style={
              sectionFilter === key
                ? {
                    backgroundColor: sectionColors[key],
                    color: '#ffffff',
                  }
                : {
                    backgroundColor: 'transparent',
                    color: '#94a3b8',
                  }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* Year KPI Cards */}
      <div className='grid grid-cols-2 md:grid-cols-5 gap-4'>
        {[
          {
            label: 'Active Days',
            value: yearStats.activeDays,
            icon: '📅',
          },
          {
            label: 'Perfect Days',
            value: yearStats.perfectDays,
            icon: '🌟',
          },
          {
            label: 'Best Streak',
            value: `${yearStats.bestStreak}d`,
            icon: '🔥',
          },
          {
            label: 'Total Done',
            value: yearStats.totalCompletions,
            icon: '✅',
          },
          {
            label: 'Avg Rate',
            value: `${yearStats.avgRate}%`,
            icon: '📊',
          },
        ].map(s => (
          <div key={s.label} className='card text-center py-3'>
            <div className='text-2xl mb-1'>{s.icon}</div>
            <div className='text-xl font-bold text-white'>
              {s.value}
            </div>
            <div className='text-xs text-slate-400 mt-0.5'>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Color Legend */}
      <div className='flex items-center gap-4 flex-wrap py-1
        border-t border-b border-slate-800/50'>
        <span className='text-xs text-slate-400'>Legend:</span>
        {[
          { color: '#0f172a', label: 'Future / No habits' },
          { color: '#7f1d1d', label: '1–32%' },
          { color: '#b45309', label: '33–65%' },
          { color: '#15803d', label: '66–99%' },
          { color: '#16a34a', label: '100% Perfect' },
        ].map(l => (
          <div key={l.label} className='flex items-center gap-1.5'>
            <div
              className='w-3.5 h-3.5 rounded-sm border border-slate-600'
              style={{ backgroundColor: l.color }}
            />
            <span className='text-xs text-slate-400'>{l.label}</span>
          </div>
        ))}
        <div className='flex items-center gap-1.5'>
          <div className='w-3.5 h-3.5 rounded-sm ring-2 ring-indigo-500' />
          <span className='text-xs text-slate-400'>Today</span>
        </div>
      </div>

      {loading ? (
        <div className='flex items-center justify-center py-24'>
          <div className='text-center'>
            <div className='text-4xl mb-3'>📅</div>
            <p className='text-slate-400'>
              Building your year...
            </p>
          </div>
        </div>
      ) : (
        <div className='flex gap-6'>

          {/* 12 Month Grid */}
          <div className='flex-1 grid grid-cols-2 md:grid-cols-3
            lg:grid-cols-4 gap-5'>
            {months.map(month => (
              <MonthBlock
                key={month}
                month={month}
                year={year}
                dayData={dayData}
                onDayClick={handleDayClick}
                selectedDate={selectedDay
                  ? format(selectedDay, 'yyyy-MM-dd')
                  : null
                }
              />
            ))}
          </div>

          {/* Day Detail Panel */}
          {selectedDay && (
            <div className='w-72 flex-shrink-0'>
              <DayDetailPanel
                day={selectedDay}
                data={selectedDayData}
                habits={habits}
                completions={allCompletions}
                sectionColors={sectionColors}
                onClose={() => {
                  setSelectedDay(null)
                  setSelectedDayData(null)
                }}
              />
            </div>
          )}
        </div>
      )}
      </div>
      )} {/* end calendar tab */}
    </div>
  )
}