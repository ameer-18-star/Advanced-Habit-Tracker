import { useState, useEffect } from 'react'
import {
  eachDayOfInterval,
  startOfYear,
  endOfYear,
  startOfMonth,
  endOfMonth,
  format,
  getDay,
  isToday,
  getDaysInMonth,
  parseISO,
} from 'date-fns'
import { getCompletionsInRange } from '../../db/completions.db'
import { getAllHabits, isHabitDueOnDate } from '../../db/habits.db'

// ── Color helpers ─────────────────────────────────────────
function getCellColor(rate, hasData) {
  if (!hasData) return { bg: '#0f172a', border: '#1e293b' }
  if (rate === 0)  return { bg: '#1e293b', border: '#334155' }
  if (rate < 25)   return { bg: '#14532d', border: '#166534' }
  if (rate < 50)   return { bg: '#166534', border: '#15803d' }
  if (rate < 75)   return { bg: '#15803d', border: '#16a34a' }
  if (rate < 100)  return { bg: '#16a34a', border: '#22c55e' }
  return           { bg: '#22c55e', border: '#4ade80' }
}

function getHabitCellColor(done, hasData, accentColor) {
  if (!hasData) return { bg: '#0f172a', border: '#1e293b' }
  if (!done)    return { bg: '#1e293b', border: '#334155' }
  return {
    bg:     accentColor || '#22c55e',
    border: accentColor || '#4ade80',
  }
}

const MONTH_LABELS = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
]
const DAY_LABELS = ['','Mon','','Wed','','Fri','']

// ── Day detail modal ──────────────────────────────────────
function DayDetailModal({ date, dayData, habits, onClose }) {
  if (!date) return null

  const d       = dayData[date]
  const dateObj = parseISO(date)

  const completedIds = new Set(
    (d?.completions || [])
      .filter(c => c.status === 'completed')
      .map(c => c.habit_id)
  )
  const skippedIds = new Set(
    (d?.completions || [])
      .filter(c => c.status === 'skipped')
      .map(c => c.habit_id)
  )

  const dueHabits = habits.filter(h =>
    isHabitDueOnDate(h, date)
  )

  return (
    <>
      <div
        className='fixed inset-0 bg-black/60 z-50'
        onClick={onClose}
      />
      <div className='fixed inset-0 z-50 flex items-center
        justify-center p-4 pointer-events-none'>
        <div
          className='bg-slate-900 border border-slate-700
            rounded-2xl shadow-2xl w-full max-w-sm
            pointer-events-auto'
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className='flex items-center justify-between
            p-5 border-b border-slate-800'>
            <div>
              <h3 className='font-bold text-white text-lg'>
                {format(dateObj, 'EEEE')}
              </h3>
              <p className='text-slate-400 text-sm'>
                {format(dateObj, 'MMMM d, yyyy')}
              </p>
            </div>
            <button
              onClick={onClose}
              className='text-slate-400 hover:text-white
                text-2xl leading-none transition-colors'
            >
              ✕
            </button>
          </div>

          <div className='p-5 space-y-3'>
            {dueHabits.length === 0 ? (
              <p className='text-slate-500 text-sm text-center py-4'>
                No habits were scheduled on this day
              </p>
            ) : (
              <>
                {/* Summary */}
                <div className='flex gap-3'>
                  <div className='flex-1 bg-green-900/20 border
                    border-green-800/30 rounded-xl p-3 text-center'>
                    <p className='text-xl font-black text-green-400'>
                      {completedIds.size}
                    </p>
                    <p className='text-xs text-slate-400'>Done</p>
                  </div>
                  <div className='flex-1 bg-slate-800 rounded-xl
                    p-3 text-center'>
                    <p className='text-xl font-black text-slate-300'>
                      {dueHabits.length}
                    </p>
                    <p className='text-xs text-slate-400'>Total</p>
                  </div>
                  <div className='flex-1 rounded-xl p-3 text-center'
                    style={{
                      backgroundColor: d?.rate === 100
                        ? '#166534'
                        : d?.rate >= 50
                          ? '#92400e'
                          : '#7f1d1d',
                    }}
                  >
                    <p className='text-xl font-black text-white'>
                      {d?.rate ?? 0}%
                    </p>
                    <p className='text-xs text-slate-200'>Rate</p>
                  </div>
                </div>

                {/* Habit list */}
                <div className='space-y-1.5 max-h-64
                  overflow-y-auto'>
                  {dueHabits.map(h => {
                    const done    = completedIds.has(h.id)
                    const skipped = skippedIds.has(h.id)
                    const comp    = (d?.completions || []).find(
                      c => c.habit_id === h.id
                    )
                    return (
                      <div key={h.id}
                        className='flex items-start gap-3 p-2.5
                          bg-slate-800 rounded-xl'>
                        <span className='text-xl'>{h.icon || '📌'}</span>
                        <div className='flex-1 min-w-0'>
                          <p className='text-sm text-white font-medium
                            truncate'>
                            {h.name}
                          </p>
                          {comp?.notes && (
                            <p className='text-xs text-slate-400
                              italic mt-0.5'>
                              "{comp.notes}"
                            </p>
                          )}
                        </div>
                        <span className={`text-xs font-bold px-2 py-1
                          rounded-full flex-shrink-0
                          ${done
                            ? 'bg-green-900/50 text-green-400'
                            : skipped
                              ? 'bg-amber-900/30 text-amber-400'
                              : 'bg-slate-700 text-slate-400'
                          }`}>
                          {done ? '✓' : skipped ? '⟳' : '✗'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

// ── Month grid view ───────────────────────────────────────
function MonthGrid({ year, month, dayData, selectedHabit, habits, onDayClick }) {
  const monthStart = startOfMonth(new Date(year, month, 1))
  const monthEnd   = endOfMonth(monthStart)
  const days       = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startDow   = getDay(monthStart) // 0=Sun

  const cells = [...Array(startDow).fill(null), ...days]

  return (
    <div>
      {/* Day headers */}
      <div className='grid grid-cols-7 gap-1 mb-1'>
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d}
            className='text-center text-xs text-slate-500
              font-medium py-1'>
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className='grid grid-cols-7 gap-1'>
        {cells.map((day, i) => {
          if (!day) return <div key={`pad-${i}`} />

          const dateStr = format(day, 'yyyy-MM-dd')
          const d       = dayData[dateStr]
          const today_  = isToday(day)
          const future  = day > new Date()

          let colors
          if (selectedHabit) {
            const done = d?.completions?.some(
              c => c.habit_id === selectedHabit.id &&
                   c.status === 'completed'
            )
            const hasData = !future && isHabitDueOnDate(
              selectedHabit, dateStr
            )
            colors = getHabitCellColor(
              done, hasData, selectedHabit.color
            )
          } else {
            colors = getCellColor(
              d?.rate ?? (future ? -1 : -1),
              d?.hasData ?? false
            )
          }

          return (
            <button
              key={dateStr}
              onClick={() => !future && onDayClick(dateStr)}
              disabled={future}
              className={`aspect-square rounded-lg flex items-center
                justify-center text-xs font-medium transition-all
                hover:scale-105 hover:z-10 relative
                ${future ? 'opacity-20 cursor-default' : 'cursor-pointer'}
                ${today_ ? 'ring-2 ring-indigo-500' : ''}
              `}
              style={{
                backgroundColor: colors.bg,
                border: `1px solid ${colors.border}`,
                color: d?.hasData ? '#e2e8f0' : '#475569',
              }}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────
export default function YearHeatmap() {
  const currentYear = new Date().getFullYear()
  const [year,          setYear]          = useState(currentYear)
  const [viewMode,      setViewMode]      = useState('year') // 'year' | 'month'
  const [activeMonth,   setActiveMonth]   = useState(new Date().getMonth())
  const [dayData,       setDayData]       = useState({})
  const [habits,        setHabits]        = useState([])
  const [selectedHabit, setSelectedHabit] = useState(null) // null = all habits
  const [loading,       setLoading]       = useState(true)
  const [tooltip,       setTooltip]       = useState(null)
  const [selectedDay,   setSelectedDay]   = useState(null)
  const [stats,         setStats]         = useState({
    totalDays: 0, perfectDays: 0, activeDays: 0, bestStreak: 0,
  })

  useEffect(() => {
    load()
  }, [year])

  async function load() {
    setLoading(true)
    try {
      const yearStart = startOfYear(new Date(year, 0, 1))
      const yearEnd   = endOfYear(new Date(year, 0, 1))
      const today     = new Date()
      const end       = yearEnd > today ? today : yearEnd

      const fromStr = format(yearStart, 'yyyy-MM-dd')
      const toStr   = format(end, 'yyyy-MM-dd')

      const [allHabits, completions] = await Promise.all([
        getAllHabits(),
        getCompletionsInRange(fromStr, toStr),
      ])

      setHabits(allHabits)

      const days = eachDayOfInterval({ start: yearStart, end })
      const data = {}
      let activeDays    = 0
      let perfectDays   = 0
      let bestStreak    = 0
      let currentStreak = 0

      for (const day of days) {
        const dateStr    = format(day, 'yyyy-MM-dd')
        const dueHabits  = allHabits.filter(h =>
          isHabitDueOnDate(h, dateStr)
        )
        const dayCompletions = completions.filter(
          c => c.scheduled_date === dateStr
        )
        const doneCount = dayCompletions.filter(
          c => c.status === 'completed'
        ).length

        const total = dueHabits.length
        const rate  = total > 0
          ? Math.round((doneCount / total) * 100)
          : -1

        data[dateStr] = {
          date:        dateStr,
          completed:   doneCount,
          total,
          rate,
          hasData:     total > 0,
          completions: dayCompletions, // store for day detail modal
        }

        if (total > 0) {
          activeDays++
          if (rate === 100) {
            perfectDays++
            currentStreak++
            if (currentStreak > bestStreak) bestStreak = currentStreak
          } else {
            currentStreak = 0
          }
        }
      }

      setDayData(data)
      setStats({ totalDays: days.length, activeDays, perfectDays, bestStreak })
    } catch (err) {
      console.error('Heatmap error:', err)
    } finally {
      setLoading(false)
    }
  }

  // Build year grid
  const yearStart  = startOfYear(new Date(year, 0, 1))
  const yearEnd    = endOfYear(new Date(year, 0, 1))
  const today      = new Date()
  const actualEnd  = yearEnd > today ? today : yearEnd
  const allDays    = loading ? [] : eachDayOfInterval({
    start: yearStart, end: actualEnd,
  })

  const startDow   = getDay(yearStart)
  const paddedDays = [...Array(startDow).fill(null), ...allDays]

  const weeks = []
  for (let i = 0; i < paddedDays.length; i += 7) {
    weeks.push(paddedDays.slice(i, i + 7))
  }

  const monthPositions = []
  let lastMonth = -1
  weeks.forEach((week, wi) => {
    const firstReal = week.find(d => d !== null)
    if (!firstReal) return
    const m = firstReal.getMonth()
    if (m !== lastMonth) {
      monthPositions.push({ month: m, weekIndex: wi })
      lastMonth = m
    }
  })

  return (
    <div className='space-y-5'>

      {/* Controls row */}
      <div className='flex items-center justify-between flex-wrap gap-3'>

        {/* Year navigator */}
        <div className='flex items-center gap-2'>
          <button
            onClick={() => setYear(y => y - 1)}
            className='p-2 bg-slate-800 hover:bg-slate-700
              text-slate-300 rounded-xl transition-colors'
          >
            ←
          </button>
          <span className='text-white font-bold text-lg min-w-[60px]
            text-center'>
            {year}
          </span>
          <button
            onClick={() => setYear(y => Math.min(currentYear, y + 1))}
            disabled={year >= currentYear}
            className='p-2 bg-slate-800 hover:bg-slate-700
              text-slate-300 rounded-xl transition-colors
              disabled:opacity-30'
          >
            →
          </button>
        </div>

        {/* View mode toggle */}
        <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
          {[
            { value: 'year',  label: '📆 Year'  },
            { value: 'month', label: '🗓️ Month' },
          ].map(v => (
            <button
              key={v.value}
              onClick={() => setViewMode(v.value)}
              className={`px-4 py-1.5 rounded-lg text-sm
                font-medium transition-colors
                ${viewMode === v.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Habit filter */}
      <div className='flex items-center gap-2 flex-wrap'>
        <button
          onClick={() => setSelectedHabit(null)}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium
            transition-colors border
            ${!selectedHabit
              ? 'bg-indigo-600 text-white border-transparent'
              : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
            }`}
        >
          All Habits
        </button>
        {habits.map(h => (
          <button
            key={h.id}
            onClick={() => setSelectedHabit(
              selectedHabit?.id === h.id ? null : h
            )}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium
              transition-colors border flex items-center gap-1.5
              ${selectedHabit?.id === h.id
                ? 'text-white border-transparent'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
            style={selectedHabit?.id === h.id
              ? { backgroundColor: h.color || '#6366f1' }
              : {}
            }
          >
            <span>{h.icon || '📌'}</span>
            <span className='max-w-[100px] truncate'>{h.name}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className='card'>
          <div className='flex items-center justify-center py-12'>
            <p className='text-slate-400 text-sm'>
              Building heatmap...
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Stats row */}
          <div className='grid grid-cols-4 gap-3'>
            {[
              { label: 'Active Days',  value: stats.activeDays,   icon: '📅' },
              { label: 'Perfect Days', value: stats.perfectDays,  icon: '🌟' },
              { label: 'Best Streak',  value: `${stats.bestStreak}d`, icon: '🔥' },
              {
                label: 'Completion',
                value: stats.activeDays > 0
                  ? `${Math.round((stats.perfectDays / stats.activeDays) * 100)}%`
                  : '0%',
                icon: '📊',
              },
            ].map(s => (
              <div key={s.label}
                className='bg-slate-800 rounded-xl p-3 text-center'>
                <div className='text-lg mb-1'>{s.icon}</div>
                <div className='text-lg font-bold text-white'>
                  {s.value}
                </div>
                <div className='text-xs text-slate-400 mt-0.5'>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* ── Year view ── */}
          {viewMode === 'year' && (
            <div className='card space-y-3'>
              {/* Legend */}
              <div className='flex items-center justify-between'>
                <p className='text-sm font-bold text-white'>
                  {selectedHabit
                    ? `${selectedHabit.icon} ${selectedHabit.name}`
                    : 'All Habits'
                  }
                </p>
                <div className='flex items-center gap-2 text-xs
                  text-slate-400'>
                  <span>Less</span>
                  {['#1e293b','#14532d','#166534','#15803d','#22c55e'].map(
                    (c, i) => (
                      <div key={i} className='w-3 h-3 rounded-sm'
                        style={{ backgroundColor: c }} />
                    )
                  )}
                  <span>More</span>
                </div>
              </div>

              <div className='overflow-x-auto pb-2'>
                <div style={{ minWidth: '660px' }}>
                  {/* Month labels */}
                  <div className='flex mb-1 ml-8'>
                    {weeks.map((_, wi) => {
                      const pos = monthPositions.find(
                        p => p.weekIndex === wi
                      )
                      return (
                        <div key={wi}
                          style={{ width: '14px', marginRight: '2px' }}
                          className='text-xs text-slate-500 flex-shrink-0'>
                          {pos ? MONTH_LABELS[pos.month] : ''}
                        </div>
                      )
                    })}
                  </div>

                  {/* Grid */}
                  <div className='flex gap-0.5'>
                    {/* Day labels */}
                    <div className='flex flex-col gap-0.5 mr-1
                      flex-shrink-0'>
                      {DAY_LABELS.map((label, i) => (
                        <div key={i}
                          className='text-xs text-slate-500 flex
                            items-center justify-end pr-1'
                          style={{ height: '14px' }}>
                          {label}
                        </div>
                      ))}
                    </div>

                    {/* Weeks */}
                    {weeks.map((week, wi) => (
                      <div key={wi}
                        className='flex flex-col gap-0.5 flex-shrink-0'>
                        {week.map((day, di) => {
                          if (!day) {
                            return (
                              <div key={di}
                                style={{ width: '14px', height: '14px' }} />
                            )
                          }
                          const dateStr = format(day, 'yyyy-MM-dd')
                          const d       = dayData[dateStr]
                          const future  = day > today
                          const todayRing = isToday(day)

                          let colors
                          if (selectedHabit) {
                            const done = d?.completions?.some(
                              c => c.habit_id === selectedHabit.id &&
                                   c.status === 'completed'
                            )
                            const hasData = !future &&
                              isHabitDueOnDate(selectedHabit, dateStr)
                            colors = getHabitCellColor(
                              done, hasData, selectedHabit.color
                            )
                          } else {
                            colors = getCellColor(
                              d?.rate ?? -1,
                              d?.hasData ?? false
                            )
                          }

                          return (
                            <div
                              key={di}
                              onClick={() =>
                                !future && setSelectedDay(dateStr)
                              }
                              onMouseEnter={e => {
                                setTooltip({
                                  date:      format(day, 'MMM d, yyyy'),
                                  completed: d?.completed ?? 0,
                                  total:     d?.total ?? 0,
                                  rate:      d?.rate ?? -1,
                                  hasData:   d?.hasData ?? false,
                                  x: e.clientX,
                                  y: e.clientY,
                                })
                              }}
                              onMouseLeave={() => setTooltip(null)}
                              className={`rounded-sm transition-transform
                                hover:scale-125 hover:z-10 relative
                                flex-shrink-0
                                ${future
                                  ? 'opacity-20'
                                  : 'cursor-pointer'
                                }`}
                              style={{
                                width: '14px',
                                height: '14px',
                                backgroundColor: colors.bg,
                                border: todayRing
                                  ? '2px solid #6366f1'
                                  : `1px solid ${colors.border}`,
                              }}
                            />
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Month view ── */}
          {viewMode === 'month' && (
            <div className='card space-y-4'>
              {/* Month navigator */}
              <div className='flex items-center justify-between'>
                <button
                  onClick={() => {
                    if (activeMonth === 0) {
                      setActiveMonth(11)
                      setYear(y => y - 1)
                    } else {
                      setActiveMonth(m => m - 1)
                    }
                  }}
                  className='p-2 bg-slate-800 hover:bg-slate-700
                    text-slate-300 rounded-xl transition-colors'
                >
                  ←
                </button>
                <p className='font-bold text-white'>
                  {MONTH_LABELS[activeMonth]} {year}
                </p>
                <button
                  onClick={() => {
                    const isCurrentMonth =
                      year === currentYear &&
                      activeMonth === new Date().getMonth()
                    if (isCurrentMonth) return
                    if (activeMonth === 11) {
                      setActiveMonth(0)
                      setYear(y => y + 1)
                    } else {
                      setActiveMonth(m => m + 1)
                    }
                  }}
                  disabled={
                    year === currentYear &&
                    activeMonth >= new Date().getMonth()
                  }
                  className='p-2 bg-slate-800 hover:bg-slate-700
                    text-slate-300 rounded-xl transition-colors
                    disabled:opacity-30'
                >
                  →
                </button>
              </div>

              <MonthGrid
                year={year}
                month={activeMonth}
                dayData={dayData}
                selectedHabit={selectedHabit}
                habits={habits}
                onDayClick={setSelectedDay}
              />

              {/* Month stats */}
              {(() => {
                const monthDays = Object.entries(dayData).filter(
                  ([date]) =>
                    date.startsWith(
                      `${year}-${String(activeMonth + 1).padStart(2, '0')}`
                    )
                )
                const withData  = monthDays.filter(([, d]) => d.hasData)
                const perfect   = withData.filter(([, d]) => d.rate === 100)
                const monthRate = withData.length > 0
                  ? Math.round(
                      perfect.length / withData.length * 100
                    )
                  : 0

                return (
                  <div className='grid grid-cols-3 gap-3 pt-2
                    border-t border-slate-800'>
                    <div className='text-center'>
                      <p className='text-lg font-bold text-white'>
                        {withData.length}
                      </p>
                      <p className='text-xs text-slate-400'>
                        Active days
                      </p>
                    </div>
                    <div className='text-center'>
                      <p className='text-lg font-bold text-green-400'>
                        {perfect.length}
                      </p>
                      <p className='text-xs text-slate-400'>
                        Perfect days
                      </p>
                    </div>
                    <div className='text-center'>
                      <p className='text-lg font-bold text-indigo-400'>
                        {monthRate}%
                      </p>
                      <p className='text-xs text-slate-400'>
                        Monthly rate
                      </p>
                    </div>
                  </div>
                )
              })()}
            </div>
          )}
        </>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          className='fixed z-50 bg-slate-800 border border-slate-600
            rounded-xl px-3 py-2 text-sm pointer-events-none shadow-2xl'
          style={{
            left: Math.min(tooltip.x + 12, window.innerWidth - 200),
            top:  tooltip.y - 60,
          }}
        >
          <p className='font-bold text-white'>{tooltip.date}</p>
          {!tooltip.hasData ? (
            <p className='text-slate-400 text-xs mt-0.5'>
              No habits scheduled
            </p>
          ) : (
            <>
              <p className='text-slate-300 text-xs mt-0.5'>
                {tooltip.completed} / {tooltip.total} completed
              </p>
              <p className='text-xs font-bold mt-0.5'
                style={{
                  color: tooltip.rate === 100 ? '#4ade80'
                    : tooltip.rate >= 50 ? '#fbbf24'
                    : '#f87171',
                }}>
                {tooltip.rate}% · click for details
              </p>
            </>
          )}
        </div>
      )}

      {/* Day detail modal */}
      {selectedDay && (
        <DayDetailModal
          date={selectedDay}
          dayData={dayData}
          habits={habits}
          onClose={() => setSelectedDay(null)}
        />
      )}
    </div>
  )
}