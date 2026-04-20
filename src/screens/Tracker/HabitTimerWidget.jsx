import { useState, useEffect, useRef } from 'react'
import { logCompletion } from '../../db/completions.db'
import { logPomodoro } from '../../db/pomodoro.db'
import { playTimerSound } from '../../utils/timerSounds'
import { useAppStore } from '../../store/index'

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function HabitTimerWidget({
  habit,
  completion,
  selectedDate,
  onUpdate,
}) {
  const { settings, addToast } = useAppStore()

  const durationSecs = (habit.duration_minutes || 25) * 60

  const [active,    setActive]    = useState(false)
  const [running,   setRunning]   = useState(false)
  const [remaining, setRemaining] = useState(durationSecs)
  const [finished,  setFinished]  = useState(false)
  const intervalRef = useRef(null)

  const isDone    = completion?.status === 'completed'
  const progress  = ((durationSecs - remaining) / durationSecs) * 100
  const isUrgent  = remaining <= 60 && running

  // Clear interval on unmount
  useEffect(() => {
    return () => clearInterval(intervalRef.current)
  }, [])

  // Countdown tick
  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(intervalRef.current)
            setRunning(false)
            setFinished(true)
            handleComplete()
            return 0
          }
          return r - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [running])

  async function handleComplete() {
    try {
      // Play sound
      playTimerSound(settings.timerSound || 'bell')

      // Mark habit as completed
      await logCompletion(habit.id, selectedDate, {
        status:        'completed',
        completed_at:  new Date().toISOString(),
        value_boolean: true,
        notes:         `Completed via timer (${habit.duration_minutes}m)`,
      })

      // Log pomodoro if duration >= 20 mins
      if ((habit.duration_minutes || 0) >= 20) {
        await logPomodoro(
          habit.id,
          habit.name,
          habit.icon || '🍅'
        )
      }

      addToast({
        type:    'success',
        message: `✅ ${habit.name} completed!`,
        icon:    '✅',
      })

      onUpdate()
    } catch (err) {
      console.error('Timer complete error:', err)
    }
  }

  function handleStart() {
    setActive(true)
    setRunning(true)
    setFinished(false)
    setRemaining(durationSecs)
  }

  function handlePauseResume() {
    setRunning(r => !r)
  }

  function handleStop() {
    clearInterval(intervalRef.current)
    setRunning(false)
    setActive(false)
    setFinished(false)
    setRemaining(durationSecs)
  }

  // If habit is already done show nothing
  if (isDone) return null

  // If no duration set show nothing
  if (!habit.duration_minutes || habit.duration_minutes === 0) {
    return null
  }

  // ── Inactive state — just a small play button ──────────
  if (!active) {
    return (
      <button
        onClick={e => {
          e.stopPropagation()
          handleStart()
        }}
        className='flex items-center gap-1 px-2 py-1
          bg-slate-700 hover:bg-indigo-600
          text-slate-300 hover:text-white
          rounded-lg text-xs font-medium
          transition-all flex-shrink-0'
        title={`Start ${habit.duration_minutes}m timer`}
      >
        <span className='text-xs'>▶</span>
        <span>{habit.duration_minutes}m</span>
      </button>
    )
  }

  // ── Active timer ───────────────────────────────────────
  return (
    <div
      className={`flex items-center gap-2 px-2 py-1.5
        rounded-xl border transition-all flex-shrink-0
        ${finished
          ? 'bg-green-900/30 border-green-700/50'
          : isUrgent
            ? 'bg-red-900/30 border-red-700/50 animate-pulse'
            : 'bg-slate-700/80 border-slate-600'
        }`}
      onClick={e => e.stopPropagation()}
    >
      {/* Circular mini progress */}
      <div className='relative w-7 h-7 flex-shrink-0'>
        <svg
          width='28'
          height='28'
          className='-rotate-90 absolute'
        >
          <circle
            cx='14' cy='14' r='11'
            fill='none'
            stroke='#334155'
            strokeWidth='2.5'
          />
          <circle
            cx='14' cy='14' r='11'
            fill='none'
            stroke={
              finished  ? '#22c55e' :
              isUrgent  ? '#ef4444' :
              '#6366f1'
            }
            strokeWidth='2.5'
            strokeDasharray={2 * Math.PI * 11}
            strokeDashoffset={
              2 * Math.PI * 11 * (1 - progress / 100)
            }
            strokeLinecap='round'
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        {/* Center icon */}
        <div className='absolute inset-0 flex items-center
          justify-center'>
          {finished ? (
            <span className='text-green-400 text-xs'>✓</span>
          ) : (
            <span className={`text-xs font-bold
              ${isUrgent ? 'text-red-400' : 'text-indigo-400'}`}>
              {running ? '▶' : '⏸'}
            </span>
          )}
        </div>
      </div>

      {/* Time remaining */}
      {!finished && (
        <span className={`text-xs font-mono font-bold
          flex-shrink-0
          ${isUrgent ? 'text-red-300' : 'text-white'}`}>
          {formatTime(remaining)}
        </span>
      )}

      {finished && (
        <span className='text-xs font-bold text-green-400
          flex-shrink-0'>
          Done!
        </span>
      )}

      {/* Controls */}
      {!finished && (
        <button
          onClick={handlePauseResume}
          className='text-slate-400 hover:text-white
            transition-colors text-xs flex-shrink-0'
          title={running ? 'Pause' : 'Resume'}
        >
          {running ? '⏸' : '▶'}
        </button>
      )}

      <button
        onClick={handleStop}
        className='text-slate-500 hover:text-red-400
          transition-colors text-xs flex-shrink-0'
        title='Stop timer'
      >
        ✕
      </button>
    </div>
  )
}