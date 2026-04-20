import { useState, useEffect } from 'react'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import {
  getPomodorosForDate,
  getPomodorosInRange,
  getWeeklyPomodoros,
} from '../../db/pomodoro.db'
import { getAllHabits } from '../../db/habits.db'
import { useAppStore } from '../../store/index'

// A row of tomato icons filling up
function TomatoRow({ count, goal, size = 'md' }) {
  const total   = Math.max(goal, count)
  const display = Math.min(total, 20) // cap at 20 icons

  return (
    <div className='flex flex-wrap gap-1'>
      {Array.from({ length: display }).map((_, i) => (
        <span
          key={i}
          className={`transition-all
            ${size === 'sm' ? 'text-sm' : 'text-xl'}
            ${i < count
              ? 'opacity-100'
              : 'opacity-20 grayscale'
            }`}
        >
          🍅
        </span>
      ))}
      {count > 20 && (
        <span className='text-xs text-slate-400 self-center'>
          +{count - 20} more
        </span>
      )}
    </div>
  )
}

// Weekly bar chart using plain divs
function WeeklyChart({ data }) {
  const max = Math.max(...data.map(d => d.count), 1)

  return (
    <div className='flex items-end gap-2 h-20'>
      {data.map((day, i) => (
        <div
          key={i}
          className='flex-1 flex flex-col items-center gap-1'
        >
          <span className='text-xs text-slate-500'>
            {day.count > 0 ? day.count : ''}
          </span>
          <div
            className={`w-full rounded-t-lg transition-all
              duration-500
              ${day.isToday
                ? 'bg-indigo-500'
                : 'bg-slate-700'
              }`}
            style={{
              height: `${Math.max(
                (day.count / max) * 64, day.count > 0 ? 8 : 2
              )}px`,
            }}
          />
          <span className='text-xs text-slate-500'>
            {day.label}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function PomodoroTracker() {
  const { settings, updateSettings } = useAppStore()

  const [todayPomodoros, setTodayPomodoros] = useState([])
  const [habits,         setHabits]         = useState([])
  const [weeklyData,     setWeeklyData]     = useState([])
  const [loading,        setLoading]        = useState(true)

  const today       = format(new Date(), 'yyyy-MM-dd')
  const dailyGoal   = settings.dailyPomodoroGoal || 8
  const todayCount  = todayPomodoros.length

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    try {
      const [pomodoros, allHabits] = await Promise.all([
        getPomodorosForDate(today),
        getAllHabits(),
      ])

      setTodayPomodoros(pomodoros)
      setHabits(allHabits)

      // Build weekly chart data
      const days = eachDayOfInterval({
        start: subDays(new Date(), 6),
        end:   new Date(),
      })

      const weekMap = await getWeeklyPomodoros(
        format(subDays(new Date(), 6), 'yyyy-MM-dd'),
        today
      )

      setWeeklyData(
        days.map(d => ({
          label:   format(d, 'EEE'),
          date:    format(d, 'yyyy-MM-dd'),
          count:   weekMap[format(d, 'yyyy-MM-dd')] || 0,
          isToday: format(d, 'yyyy-MM-dd') === today,
        }))
      )
    } catch (err) {
      console.error('Pomodoro tracker load error:', err)
    } finally {
      setLoading(false)
    }
  }

  // Group today's pomodoros by habit
  const byHabit = {}
  todayPomodoros.forEach(p => {
    const key = p.habit_id || 'free'
    if (!byHabit[key]) {
      byHabit[key] = {
        habitId:   p.habit_id,
        habitName: p.habit_name,
        habitIcon: p.habit_icon,
        count:     0,
      }
    }
    byHabit[key].count++
  })

  const habitGroups = Object.values(byHabit).sort(
    (a, b) => b.count - a.count
  )

  // Progress percentage
  const progress = Math.min(
    Math.round((todayCount / dailyGoal) * 100), 100
  )

  if (loading) {
    return (
      <div className='flex items-center justify-center py-12'>
        <p className='text-slate-400 text-sm'>Loading...</p>
      </div>
    )
  }

  return (
    <div className='space-y-5'>

      {/* Today header */}
      <div className='card space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <h3 className='font-bold text-white'>
              Today's Pomodoros
            </h3>
            <p className='text-xs text-slate-400 mt-0.5'>
              {format(new Date(), 'EEEE, MMMM d')}
            </p>
          </div>

          {/* Daily goal setter */}
          <div className='flex items-center gap-2'>
            <span className='text-xs text-slate-400'>
              Goal:
            </span>
            <div className='flex items-center gap-1'>
              <button
                onClick={() => updateSettings({
                  dailyPomodoroGoal: Math.max(1, dailyGoal - 1)
                })}
                className='w-6 h-6 rounded-lg bg-slate-800
                  hover:bg-slate-700 text-white text-sm
                  flex items-center justify-center
                  transition-colors'
              >
                −
              </button>
              <span className='text-sm font-bold text-white
                w-6 text-center'>
                {dailyGoal}
              </span>
              <button
                onClick={() => updateSettings({
                  dailyPomodoroGoal: Math.min(20, dailyGoal + 1)
                })}
                className='w-6 h-6 rounded-lg bg-slate-800
                  hover:bg-slate-700 text-white text-sm
                  flex items-center justify-center
                  transition-colors'
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Count and progress */}
        <div className='flex items-center gap-4'>
          <div className='text-center'>
            <p className='text-5xl font-black text-white'>
              {todayCount}
            </p>
            <p className='text-xs text-slate-400 mt-1'>
              of {dailyGoal} goal
            </p>
          </div>

          <div className='flex-1 space-y-2'>
            {/* Progress bar */}
            <div className='h-3 bg-slate-800 rounded-full
              overflow-hidden'>
              <div
                className={`h-3 rounded-full transition-all
                  duration-700
                  ${progress >= 100
                    ? 'bg-green-500'
                    : 'bg-indigo-500'
                  }`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className='text-xs text-slate-400'>
              {progress >= 100
                ? '🎉 Daily goal reached!'
                : `${dailyGoal - todayCount} more to reach goal`
              }
            </p>
          </div>
        </div>

        {/* Tomato row */}
        <TomatoRow count={todayCount} goal={dailyGoal} />
      </div>

      {/* By habit breakdown */}
      {habitGroups.length > 0 && (
        <div className='card space-y-3'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide'>
            Today by Habit
          </p>
          <div className='space-y-3'>
            {habitGroups.map(group => {
              const habit       = habits.find(
                h => h.id === group.habitId
              )
              const habitGoal   = habit?.pomodoro_goal || 4

              return (
                <div key={group.habitId || 'free'}>
                  <div className='flex items-center
                    justify-between mb-1.5'>
                    <div className='flex items-center gap-2'>
                      <span className='text-base'>
                        {group.habitIcon}
                      </span>
                      <span className='text-sm font-medium
                        text-white truncate max-w-[150px]'>
                        {group.habitName}
                      </span>
                    </div>
                    <span className='text-sm font-bold
                      text-indigo-400'>
                      {group.count} 🍅
                    </span>
                  </div>
                  <TomatoRow
                    count={group.count}
                    goal={habitGoal}
                    size='sm'
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Weekly chart */}
      <div className='card space-y-4'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide'>
          This Week
        </p>
        <WeeklyChart data={weeklyData} />

        {/* Week total */}
        <div className='flex items-center justify-between
          pt-3 border-t border-slate-800'>
          <span className='text-xs text-slate-400'>
            Week total
          </span>
          <span className='text-sm font-bold text-white'>
            {weeklyData.reduce((s, d) => s + d.count, 0)} 🍅
          </span>
        </div>
      </div>

      {/* Empty state */}
      {todayCount === 0 && (
        <div className='card text-center py-8 space-y-2'>
          <div className='text-4xl'>🍅</div>
          <p className='text-white font-bold text-sm'>
            No pomodoros yet today
          </p>
          <p className='text-slate-400 text-xs'>
            Complete a Pomodoro session in the
            Intervals or Custom tab to track it here
          </p>
        </div>
      )}

    </div>
  )
}