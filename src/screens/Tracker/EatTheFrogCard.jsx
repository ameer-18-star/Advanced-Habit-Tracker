import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getEatTheFrog,
  setEatTheFrog,
  clearEatTheFrog,
} from '../../db/eatTheFrog.db'
import { format } from 'date-fns'

export default function EatTheFrogCard({
  habits,
  completions,
  onUpdate,
}) {
  const { settings, selectedDate, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [frog,       setFrog]       = useState(null)
  const [picking,    setPicking]    = useState(false)
  const [loading,    setLoading]    = useState(true)

  const today   = format(new Date(), 'yyyy-MM-dd')
  const isToday = selectedDate === today

  useEffect(() => {
    async function load() {
      const record = await getEatTheFrog(selectedDate)
      setFrog(record)
      setLoading(false)
    }
    load()
  }, [selectedDate])

  async function handlePick(habit) {
    const record = await setEatTheFrog(selectedDate, habit.id)
    setFrog(record)
    setPicking(false)
    addToast({
      type:    'success',
      message: `🐸 ${habit.name} is your #1 priority!`,
      icon:    '🐸',
    })
    onUpdate()
  }

  async function handleClear() {
    await clearEatTheFrog(selectedDate)
    setFrog(null)
    onUpdate()
  }

  if (loading) return null

  const activeHabits = habits.filter(
    h => !h.is_archived && !h.is_paused
  )

  const frogHabit = frog
    ? habits.find(h => h.id === frog.habitId)
    : null

  const frogCompletion = frogHabit
    ? completions[frogHabit.id]
    : null

  const isFrogDone =
    frogCompletion?.status === 'completed'

  // Picker mode
  if (picking) {
    return (
      <div className='card space-y-3 border-amber-800/30'
        style={{
          backgroundColor: '#451a0308',
          borderColor:     '#92400e40',
        }}
      >
        <div className='flex items-center justify-between'>
          <p className='text-sm font-bold text-amber-400'>
            🐸 Pick your #1 priority
          </p>
          <button
            onClick={() => setPicking(false)}
            className='text-slate-500 hover:text-slate-300
              text-sm transition-colors'
          >
            ✕
          </button>
        </div>
        <p className='text-xs text-slate-500'>
          Tackle the hardest, most important habit first.
        </p>
        <div className='space-y-2 max-h-48 overflow-y-auto pr-1'>
          {activeHabits.map(h => (
            <button
              key={h.id}
              onClick={() => handlePick(h)}
              className='w-full flex items-center gap-3
                bg-slate-800 hover:bg-slate-700 rounded-xl
                px-3 py-2.5 text-left transition-colors'
            >
              <span className='text-xl flex-shrink-0'>
                {h.icon || '📌'}
              </span>
              <span className='text-sm text-white truncate
                flex-1'>
                {h.name}
              </span>
              <span className='text-amber-400 text-lg
                flex-shrink-0'>
                🐸
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // No frog set yet
  if (!frogHabit) {
    return (
      <div
        className='flex items-center gap-3 px-4 py-3
          rounded-xl border cursor-pointer
          transition-all hover:border-amber-700/50
          group'
        style={{
          backgroundColor: '#451a0308',
          borderColor:     '#92400e30',
        }}
        onClick={() => isToday && setPicking(true)}
      >
        <span className='text-2xl'>🐸</span>
        <div className='flex-1'>
          <p className='text-sm font-bold text-amber-400'>
            Eat the Frog
          </p>
          <p className='text-xs text-slate-500'>
            {isToday
              ? 'Tap to pick your #1 priority habit'
              : 'No priority set for this day'
            }
          </p>
        </div>
        {isToday && (
          <span className='text-slate-600
            group-hover:text-amber-400 transition-colors
            text-sm'>
            ＋
          </span>
        )}
      </div>
    )
  }

  // Frog is set — show it
  return (
    <div
      className='flex items-center gap-3 px-4 py-3
        rounded-xl border transition-all'
      style={{
        backgroundColor: isFrogDone
          ? '#16a34a10'
          : '#451a0312',
        borderColor: isFrogDone
          ? '#16a34a40'
          : '#92400e40',
      }}
    >
      {/* Frog emoji */}
      <span className={`text-2xl transition-all
        ${isFrogDone ? 'grayscale opacity-50' : ''}`}>
        🐸
      </span>

      {/* Habit info */}
      <div className='flex-1 min-w-0'>
        <p className='text-xs font-bold uppercase
          tracking-wide mb-0.5'
          style={{ color: isFrogDone ? '#16a34a' : '#f59e0b' }}
        >
          {isFrogDone ? '✓ Priority Complete!' : '#1 Priority'}
        </p>
        <div className='flex items-center gap-2'>
          <span className='text-base flex-shrink-0'>
            {frogHabit.icon || '📌'}
          </span>
          <p className={`text-sm font-bold truncate
            ${isFrogDone
              ? 'line-through text-slate-500'
              : 'text-white'
            }`}>
            {frogHabit.name}
          </p>
        </div>
      </div>

      {/* Change / clear buttons */}
      {isToday && (
        <div className='flex gap-1 flex-shrink-0'>
          <button
            onClick={() => setPicking(true)}
            className='text-xs text-slate-500
              hover:text-amber-400 transition-colors
              px-2 py-1 rounded-lg'
            title='Change priority'
          >
            ✏️
          </button>
          <button
            onClick={handleClear}
            className='text-xs text-slate-500
              hover:text-red-400 transition-colors
              px-2 py-1 rounded-lg'
            title='Clear priority'
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}