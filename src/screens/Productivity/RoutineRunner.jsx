import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsForDate, logCompletion } from '../../db/completions.db'
import { getRoutine, saveRoutine } from '../../db/routines.db'
import { format } from 'date-fns'

const ROUTINE_TYPES = [
  {
    id:    'morning',
    icon:  '🌅',
    label: 'Morning Routine',
    color: '#f59e0b',
  },
  {
    id:    'evening',
    icon:  '🌙',
    label: 'Evening Routine',
    color: '#6366f1',
  },
]

function RoutineSetup({ type, allHabits, routine, onSave, onCancel }) {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)
  const [selected, setSelected] = useState(routine.habitIds || [])

  function toggle(id) {
    setSelected(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    )
  }

  function moveUp(index) {
    if (index === 0) return
    const next = [...selected]
    ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
    setSelected(next)
  }

  function moveDown(index) {
    if (index === selected.length - 1) return
    const next = [...selected]
    ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
    setSelected(next)
  }

  const cfg    = ROUTINE_TYPES.find(t => t.id === type)
  const active = allHabits.filter(h => !h.is_archived && !h.is_paused)

  return (
    <div className='space-y-4'>
      <div className='flex items-center gap-3'>
        <span className='text-2xl'>{cfg.icon}</span>
        <div>
          <p className='font-bold text-white'>{cfg.label}</p>
          <p className='text-xs text-slate-400'>
            Select habits and set their order
          </p>
        </div>
      </div>

      {/* Selected order */}
      {selected.length > 0 && (
        <div className='space-y-2'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide'>
            Routine order
          </p>
          {selected.map((id, i) => {
            const h = allHabits.find(h => h.id === id)
            if (!h) return null
            return (
              <div key={id}
                className='flex items-center gap-3
                  bg-slate-800 rounded-xl px-3 py-2.5'>
                <span className='text-xs text-slate-500
                  w-4 text-center font-bold'>
                  {i + 1}
                </span>
                <span className='text-lg'>{h.icon || '📌'}</span>
                <span className='text-sm text-white flex-1
                  truncate'>
                  {h.name}
                </span>
                <div className='flex gap-1'>
                  <button
                    onClick={() => moveUp(i)}
                    disabled={i === 0}
                    className='text-slate-500 hover:text-white
                      disabled:opacity-20 text-sm px-1'
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => moveDown(i)}
                    disabled={i === selected.length - 1}
                    className='text-slate-500 hover:text-white
                      disabled:opacity-20 text-sm px-1'
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => toggle(id)}
                    className='text-red-500 hover:text-red-400
                      text-sm px-1'
                  >
                    ✕
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Habit picker */}
      <div className='space-y-2'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide'>
          Add habits
        </p>
        <div className='max-h-48 overflow-y-auto space-y-1.5
          pr-1'>
          {active
            .filter(h => !selected.includes(h.id))
            .map(h => (
              <button
                key={h.id}
                onClick={() => toggle(h.id)}
                className='w-full flex items-center gap-3
                  bg-slate-800 hover:bg-slate-700
                  rounded-xl px-3 py-2.5 text-left
                  transition-colors'
              >
                <span className='text-lg'>{h.icon || '📌'}</span>
                <span className='text-sm text-white truncate'>
                  {h.name}
                </span>
                <span className='ml-auto text-slate-500 text-lg'>
                  +
                </span>
              </button>
            ))
          }
        </div>
      </div>

      <div className='flex gap-3 pt-2'>
        <button
          onClick={() => onSave(selected)}
          className='flex-1 py-3 rounded-xl font-bold text-white
            text-sm transition-colors'
          style={{ backgroundColor: accent }}
        >
          💾 Save Routine
        </button>
        <button
          onClick={onCancel}
          className='px-4 py-3 bg-slate-800 hover:bg-slate-700
            text-slate-300 font-bold rounded-xl text-sm
            transition-colors'
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

function RoutineRunner({ type, allHabits, routine, completions,
  onComplete, onEdit }) {

  const { settings, selectedDate, addToast } = useAppStore()
  const accent   = getGlobalAccentColor(settings)
  const cfg      = ROUTINE_TYPES.find(t => t.id === type)
  const habits   = routine.habitIds
    .map(id => allHabits.find(h => h.id === id))
    .filter(Boolean)

  const [currentIdx, setCurrentIdx] = useState(0)
  const current   = habits[currentIdx]
  const isDone    = currentIdx >= habits.length

  async function handleComplete() {
    if (!current) return
    await logCompletion(current.id, selectedDate, {
      status:        'completed',
      completed_at:  new Date().toISOString(),
      value_boolean: true,
    })
    addToast({
      type:    'success',
      message: `✅ ${current.name}`,
      icon:    '✅',
    })
    if (currentIdx < habits.length - 1) {
      setCurrentIdx(i => i + 1)
    } else {
      setCurrentIdx(habits.length)
      onComplete?.()
    }
  }

  async function handleSkip() {
    if (currentIdx < habits.length - 1) {
      setCurrentIdx(i => i + 1)
    } else {
      setCurrentIdx(habits.length)
      onComplete?.()
    }
  }

  if (habits.length === 0) {
    return (
      <div className='card text-center py-10 space-y-3'>
        <span className='text-4xl'>{cfg.icon}</span>
        <p className='text-white font-bold'>{cfg.label}</p>
        <p className='text-slate-400 text-sm'>
          No habits added yet
        </p>
        <button
          onClick={onEdit}
          className='text-sm px-4 py-2 rounded-xl font-bold
            text-white transition-colors'
          style={{ backgroundColor: accent }}
        >
          ➕ Set Up Routine
        </button>
      </div>
    )
  }

  if (isDone) {
    return (
      <div className='card text-center py-10 space-y-4'>
        <div className='text-5xl'>🎉</div>
        <p className='text-xl font-black text-white'>
          {cfg.label} Complete!
        </p>
        <p className='text-slate-400 text-sm'>
          All {habits.length} habits done
        </p>
        <button
          onClick={() => setCurrentIdx(0)}
          className='text-sm px-4 py-2 rounded-xl font-bold
            text-white transition-colors'
          style={{ backgroundColor: accent }}
        >
          🔄 Run Again
        </button>
      </div>
    )
  }

  const pct = Math.round((currentIdx / habits.length) * 100)

  return (
    <div className='card space-y-5'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <span className='text-xl'>{cfg.icon}</span>
          <p className='font-bold text-white text-sm'>
            {cfg.label}
          </p>
        </div>
        <button
          onClick={onEdit}
          className='text-xs text-slate-500
            hover:text-slate-300 transition-colors'
        >
          ✏️ Edit
        </button>
      </div>

      {/* Progress */}
      <div className='space-y-1'>
        <div className='flex justify-between text-xs
          text-slate-400'>
          <span>Step {currentIdx + 1} of {habits.length}</span>
          <span>{pct}%</span>
        </div>
        <div className='h-1.5 bg-slate-800 rounded-full
          overflow-hidden'>
          <div
            className='h-full rounded-full transition-all
              duration-500'
            style={{
              width:           `${pct}%`,
              backgroundColor: cfg.color,
            }}
          />
        </div>
      </div>

      {/* Steps list */}
      <div className='space-y-2'>
        {habits.map((h, i) => {
          const comp = completions[h.id]
          const done = comp?.status === 'completed'
          const isCurrent = i === currentIdx
          return (
            <div
              key={h.id}
              className={`flex items-center gap-3 p-3
                rounded-xl transition-all
                ${isCurrent
                  ? 'ring-1'
                  : done
                    ? 'opacity-50'
                    : 'opacity-40'
                }`}
              style={isCurrent ? {
                backgroundColor: cfg.color + '10',
                borderColor:     cfg.color + '40',
                border:          `1px solid ${cfg.color}40`,
              } : { backgroundColor: '#1e293b' }}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center
                  justify-center text-sm font-black flex-shrink-0
                  ${done
                    ? 'bg-green-600 text-white'
                    : isCurrent
                      ? 'text-white'
                      : 'bg-slate-700 text-slate-500'
                  }`}
                style={isCurrent && !done
                  ? { backgroundColor: cfg.color }
                  : {}
                }
              >
                {done ? '✓' : i + 1}
              </div>
              <span className='text-lg flex-shrink-0'>
                {h.icon || '📌'}
              </span>
              <span className={`text-sm flex-1 truncate
                ${done
                  ? 'line-through text-slate-500'
                  : isCurrent
                    ? 'font-bold text-white'
                    : 'text-slate-400'
                }`}>
                {h.name}
              </span>
            </div>
          )
        })}
      </div>

      {/* Action buttons */}
      <div className='flex gap-3'>
        <button
          onClick={handleSkip}
          className='px-4 py-3 bg-slate-800 hover:bg-slate-700
            text-slate-300 font-bold rounded-xl text-sm
            transition-colors'
        >
          Skip ⟳
        </button>
        <button
          onClick={handleComplete}
          className='flex-1 py-3 rounded-xl font-bold text-white
            text-sm transition-colors shadow-lg'
          style={{ backgroundColor: cfg.color }}
        >
          ✓ Done — Next
        </button>
      </div>
    </div>
  )
}

export default function RoutinesScreen() {
  const { settings, selectedDate } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [allHabits,   setAllHabits]   = useState([])
  const [completions, setCompletions] = useState({})
  const [routines,    setRoutines]    = useState({
    morning: { habitIds: [] },
    evening: { habitIds: [] },
  })
  const [editing,  setEditing]  = useState(null) // 'morning' | 'evening' | null
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    async function load() {
      const [habits, morningR, eveningR, comps] = await Promise.all([
        getAllHabits(),
        getRoutine('morning'),
        getRoutine('evening'),
        getCompletionsForDate(selectedDate),
      ])
      const cMap = {}
      comps.forEach(c => { cMap[c.habit_id] = c })
      setAllHabits(habits)
      setRoutines({ morning: morningR, evening: eveningR })
      setCompletions(cMap)
      setLoading(false)
    }
    load()
  }, [selectedDate])

  async function handleSaveRoutine(type, habitIds) {
    const updated = await saveRoutine(type, habitIds)
    setRoutines(prev => ({ ...prev, [type]: updated }))
    setEditing(null)
  }

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <p className='text-slate-400'>Loading routines...</p>
      </div>
    )
  }

  if (editing) {
    return (
      <div className='card'>
        <RoutineSetup
          type={editing}
          allHabits={allHabits}
          routine={routines[editing]}
          onSave={ids => handleSaveRoutine(editing, ids)}
          onCancel={() => setEditing(null)}
        />
      </div>
    )
  }

  return (
    <div className='space-y-4'>
      {ROUTINE_TYPES.map(cfg => (
        <RoutineRunner
          key={cfg.id}
          type={cfg.id}
          allHabits={allHabits}
          routine={routines[cfg.id]}
          completions={completions}
          onComplete={() => {}}
          onEdit={() => setEditing(cfg.id)}
        />
      ))}
    </div>
  )
}