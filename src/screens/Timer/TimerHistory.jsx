import { useState, useEffect } from 'react'
import { format, subDays, startOfWeek, startOfMonth } from 'date-fns'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'
import {
  getAllTimerSessions,
  deleteTimerSession,
} from '../../db/timerHistory.db'
import { getAllHabits } from '../../db/habits.db'
import { useAppStore } from '../../store/index'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

// Format seconds to human readable
function formatDuration(seconds) {
  if (!seconds) return '0m'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s > 0 ? s + 's' : ''}`
  return `${s}s`
}

// Format seconds to hours with 1 decimal
function toHours(seconds) {
  return (seconds / 3600).toFixed(1)
}

function SessionCard({ session, onDelete }) {
  const isBreak    = session.session_type === 'break'
  const isComplete = session.completed

  return (
    <div className={`flex items-center gap-3 p-3
      rounded-xl border transition-all
      ${isComplete
        ? 'bg-slate-800 border-slate-700'
        : 'bg-slate-900 border-slate-800 opacity-60'
      }`}>

      {/* Session type indicator */}
      <div className={`w-9 h-9 rounded-xl flex items-center
        justify-center flex-shrink-0 text-lg
        ${isBreak
          ? 'bg-green-900/30'
          : 'bg-indigo-900/30'
        }`}>
        {isBreak ? '☕' : session.habit_icon || '⏱️'}
      </div>

      {/* Info */}
      <div className='flex-1 min-w-0'>
        <p className='text-sm font-medium text-white truncate'>
          {isBreak ? 'Break' : session.habit_name}
        </p>
        <div className='flex items-center gap-2 mt-0.5'>
          <span className={`text-xs font-bold px-1.5 py-0.5
            rounded-full
            ${isBreak
              ? 'bg-green-900/30 text-green-400'
              : 'bg-indigo-900/30 text-indigo-400'
            }`}>
            {isBreak ? 'Break' : 'Focus'}
          </span>
          <span className='text-xs text-slate-400'>
            {format(
              new Date(session.started_at),
              'h:mm a'
            )}
          </span>
          {!isComplete && (
            <span className='text-xs text-amber-400'>
              Incomplete
            </span>
          )}
        </div>
      </div>

      {/* Duration */}
      <div className='text-right flex-shrink-0'>
        <p className={`text-sm font-bold
          ${isBreak ? 'text-green-400' : 'text-indigo-400'}`}>
          {formatDuration(session.duration_seconds)}
        </p>
      </div>

      {/* Delete */}
      <button
        onClick={() => onDelete(session)}
        className='text-slate-600 hover:text-red-400
          transition-colors text-sm flex-shrink-0 p-1'
        title='Delete session'
      >
        🗑️
      </button>
    </div>
  )
}

const PERIOD_OPTIONS = [
  { value: 'today',  label: 'Today'       },
  { value: 'week',   label: 'This Week'   },
  { value: 'month',  label: 'This Month'  },
  { value: 'all',    label: 'All Time'    },
]

export default function TimerHistory() {
  const { addToast } = useAppStore()

  const [sessions,     setSessions]     = useState([])
  const [habits,       setHabits]       = useState([])
  const [loading,      setLoading]      = useState(true)
  const [period,       setPeriod]       = useState('week')
  const [habitFilter,  setHabitFilter]  = useState('all')
  const [typeFilter,   setTypeFilter]   = useState('all')
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    try {
      const [allSessions, allHabits] = await Promise.all([
        getAllTimerSessions(),
        getAllHabits(),
      ])
      setSessions(allSessions)
      setHabits(allHabits)
    } catch (err) {
      console.error('Timer history load error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      await deleteTimerSession(deleteTarget.id)
      addToast({
        type:    'success',
        message: 'Session deleted',
        icon:    '🗑️',
      })
      setDeleteTarget(null)
      load()
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  // Date range based on period
  const today    = format(new Date(), 'yyyy-MM-dd')
  const fromDate =
    period === 'today' ? today :
    period === 'week'  ? format(
      startOfWeek(new Date(), { weekStartsOn: 1 }),
      'yyyy-MM-dd'
    ) :
    period === 'month' ? format(
      startOfMonth(new Date()),
      'yyyy-MM-dd'
    ) :
    '2000-01-01'

  // Filter sessions
  const filtered = sessions.filter(s => {
    const inRange = s.date >= fromDate && s.date <= today
    const matchHabit = habitFilter === 'all' ||
      s.habit_id === habitFilter ||
      (!s.habit_id && habitFilter === 'free')
    const matchType = typeFilter === 'all' ||
      s.session_type === typeFilter
    return inRange && matchHabit && matchType
  })

  // Stats
  const focusSessions  = filtered.filter(
    s => s.session_type === 'focus' && s.completed
  )
  const totalFocusSecs = focusSessions.reduce(
    (sum, s) => sum + (s.duration_seconds || 0), 0
  )
  const breakSessions  = filtered.filter(
    s => s.session_type === 'break'
  )
  const totalBreakSecs = breakSessions.reduce(
    (sum, s) => sum + (s.duration_seconds || 0), 0
  )
  const longestSession = focusSessions.reduce(
    (max, s) => s.duration_seconds > (max?.duration_seconds || 0)
      ? s : max,
    null
  )

  // Group sessions by date for bar chart
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i)
    const dateStr = format(d, 'yyyy-MM-dd')
    const daySessions = sessions.filter(
      s => s.date === dateStr &&
           s.session_type === 'focus' &&
           s.completed
    )
    const secs = daySessions.reduce(
      (sum, s) => sum + (s.duration_seconds || 0), 0
    )
    return {
      day:     format(d, 'EEE'),
      date:    dateStr,
      minutes: Math.round(secs / 60),
      isToday: dateStr === today,
    }
  })

  // Group filtered sessions by date
  const groupedByDate = {}
  filtered.forEach(s => {
    if (!groupedByDate[s.date]) groupedByDate[s.date] = []
    groupedByDate[s.date].push(s)
  })
  const sortedDates = Object.keys(groupedByDate).sort().reverse()

  // Habits that have sessions (for filter dropdown)
  const habitsWithSessions = habits.filter(h =>
    sessions.some(s => s.habit_id === h.id)
  )

  if (loading) {
    return (
      <div className='flex items-center justify-center py-16'>
        <p className='text-slate-400'>Loading history...</p>
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className='card text-center py-16 space-y-3'>
        <div className='text-5xl'>⏱️</div>
        <p className='text-white font-bold'>
          No timer sessions yet
        </p>
        <p className='text-slate-400 text-sm'>
          Complete a focus session to see your history here
        </p>
      </div>
    )
  }

  return (
    <div className='space-y-5'>

      {/* Period filter */}
      <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
        {PERIOD_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => setPeriod(opt.value)}
            className={`flex-1 py-2 rounded-lg text-xs
              font-medium transition-colors
              ${period === opt.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
        <div className='card text-center'>
          <p className='text-2xl font-black text-indigo-400'>
            {focusSessions.length}
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Focus Sessions
          </p>
        </div>
        <div className='card text-center'>
          <p className='text-2xl font-black text-white'>
            {toHours(totalFocusSecs)}h
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Total Focus
          </p>
        </div>
        <div className='card text-center'>
          <p className='text-2xl font-black text-green-400'>
            {breakSessions.length}
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Breaks Taken
          </p>
        </div>
        <div className='card text-center'>
          <p className='text-2xl font-black text-amber-400'>
            {longestSession
              ? formatDuration(longestSession.duration_seconds)
              : '—'
            }
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Longest Session
          </p>
        </div>
      </div>

      {/* 7-day bar chart */}
      <div className='card'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide mb-4'>
          Focus Minutes — Last 7 Days
        </p>
        <ResponsiveContainer width='100%' height={120}>
          <BarChart
            data={last7Days}
            margin={{ top: 0, right: 0, bottom: 0, left: -20 }}
          >
            <XAxis
              dataKey='day'
              tick={{ fill: '#64748b', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f1f5f9',
              }}
              formatter={v => [`${v} min`, 'Focus']}
              cursor={{ fill: 'rgba(99,102,241,0.1)' }}
            />
            <Bar dataKey='minutes' radius={[4, 4, 0, 0]}>
              {last7Days.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.isToday ? '#6366f1' : '#334155'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Filters */}
      <div className='flex items-center gap-3 flex-wrap'>
        {/* Type filter */}
        <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
          {[
            { value: 'all',   label: 'All'   },
            { value: 'focus', label: '🎯 Focus' },
            { value: 'break', label: '☕ Break' },
          ].map(f => (
            <button
              key={f.value}
              onClick={() => setTypeFilter(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${typeFilter === f.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Habit filter */}
        {habitsWithSessions.length > 0 && (
          <select
            value={habitFilter}
            onChange={e => setHabitFilter(e.target.value)}
            className='input-field text-sm py-1.5'
          >
            <option value='all'>All Habits</option>
            <option value='free'>Free Sessions</option>
            {habitsWithSessions.map(h => (
              <option key={h.id} value={h.id}>
                {h.icon} {h.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Sessions list grouped by date */}
      {filtered.length === 0 ? (
        <div className='card text-center py-8'>
          <p className='text-slate-400 text-sm'>
            No sessions match your filters
          </p>
        </div>
      ) : (
        <div className='space-y-4'>
          {sortedDates.map(date => (
            <div key={date}>
              {/* Date header */}
              <div className='flex items-center gap-3 mb-2'>
                <p className='text-xs font-bold text-slate-400
                  uppercase tracking-wide'>
                  {date === today
                    ? 'Today'
                    : date === format(
                        subDays(new Date(), 1), 'yyyy-MM-dd'
                      )
                      ? 'Yesterday'
                      : format(
                          new Date(date + 'T00:00:00'),
                          'EEEE, MMM d'
                        )
                  }
                </p>
                <div className='flex-1 h-px bg-slate-800' />
                <p className='text-xs text-indigo-400 font-medium'>
                  {formatDuration(
                    groupedByDate[date]
                      .filter(s =>
                        s.session_type === 'focus' &&
                        s.completed
                      )
                      .reduce(
                        (sum, s) =>
                          sum + (s.duration_seconds || 0),
                        0
                      )
                  )} focus
                </p>
              </div>

              {/* Session cards */}
              <div className='space-y-2'>
                {groupedByDate[date].map(session => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title='Delete Session'
        message='Remove this timer session from your history?'
        confirmLabel='Delete'
        danger={true}
      />

    </div>
  )
}