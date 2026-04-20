import { useState, useEffect, useCallback } from 'react'
import { format, subDays } from 'date-fns'
import { getAllHabits } from '../../../db/habits.db'
import { getCompletionsInRange } from '../../../db/completions.db'
import WeekGrid from './WeekGrid'
import MonthCalendar from './MonthCalendar'
import StreakView from './StreakView'

const VIEWS = [
  { value: 'week',   label: '📅 Week'   },
  { value: 'month',  label: '📆 Month'  },
  { value: 'streak', label: '🔥 Streaks' },
]

export default function HistoryPanel() {
  const [view, setView]                   = useState('week')
  const [habits, setHabits]               = useState([])
  const [completionsByDate, setCompletionsByDate] = useState({})
  const [loading, setLoading]             = useState(true)
  const [selectedDay, setSelectedDay]     = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const today   = new Date()
      const fromStr = format(subDays(today, 365), 'yyyy-MM-dd')
      const toStr   = format(today, 'yyyy-MM-dd')

      const [habitList, completions] = await Promise.all([
        getAllHabits(),
        getCompletionsInRange(fromStr, toStr),
      ])

      // Build completionsByDate map:
      // { 'yyyy-MM-dd': { habitId: completionRecord } }
      const byDate = {}
      completions.forEach(c => {
        if (!byDate[c.scheduled_date]) {
          byDate[c.scheduled_date] = {}
        }
        byDate[c.scheduled_date][c.habit_id] = c
      })

      setHabits(habitList)
      setCompletionsByDate(byDate)
    } catch (err) {
      console.error('History load error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-16'>
        <div className='text-center'>
          <div className='text-4xl mb-3'>📅</div>
          <p className='text-slate-400'>Loading history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-4'>

      {/* View switcher */}
      <div className='flex gap-2 bg-slate-900 rounded-xl p-1'>
        {VIEWS.map(v => (
          <button
            key={v.value}
            onClick={() => {
              setView(v.value)
              setSelectedDay(null)
            }}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors
              ${view === v.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* View content */}
      {view === 'week' && (
        <WeekGrid
          habits={habits}
          completionsByDate={completionsByDate}
        />
      )}

      {view === 'month' && (
        <MonthCalendar
          habits={habits}
          completionsByDate={completionsByDate}
          selectedDay={selectedDay}
          onDayClick={(day) => setSelectedDay(
            selectedDay &&
            format(selectedDay, 'yyyy-MM-dd') ===
            format(day, 'yyyy-MM-dd')
              ? null
              : day
          )}
        />
      )}

      {view === 'streak' && (
        <StreakView
          habits={habits}
          completionsByDate={completionsByDate}
        />
      )}
    </div>
  )
}