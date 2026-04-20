import { useState, useEffect, useRef } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { logCompletion } from '../../db/completions.db'
import { format } from 'date-fns'

export default function FocusMode({ habit, onClose, onComplete }) {
  const { settings, selectedDate, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const duration    = (habit.duration_minutes || 25) * 60
  const [timeLeft,  setTimeLeft]  = useState(duration)
  const [running,   setRunning]   = useState(false)
  const [finished,  setFinished]  = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    return () => clearInterval(intervalRef.current)
  }, [])

  useEffect(() => {
    if (running && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            clearInterval(intervalRef.current)
            setRunning(false)
            setFinished(true)
            handleAutoComplete()
            return 0
          }
          return t - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [running])

  async function handleAutoComplete() {
    await logCompletion(habit.id, selectedDate, {
      status:       'completed',
      completed_at: new Date().toISOString(),
      value_boolean: true,
    })
    addToast({
      type:    'success',
      message: `🎯 ${habit.name} — Focus session complete!`,
      icon:    '🎯',
      duration: 5000,
    })
    onComplete?.()
  }

  async function handleMarkDone() {
    await logCompletion(habit.id, selectedDate, {
      status:       'completed',
      completed_at: new Date().toISOString(),
      value_boolean: true,
    })
    addToast({
      type:    'success',
      message: `✅ ${habit.name} completed!`,
      icon:    '✅',
    })
    onComplete?.()
    onClose()
  }

  function formatTime(secs) {
    const m = Math.floor(secs / 60).toString().padStart(2, '0')
    const s = (secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const progress = duration > 0
    ? Math.round(((duration - timeLeft) / duration) * 100)
    : 0

  const circumference = 2 * Math.PI * 90

  return (
    <div className='fixed inset-0 z-[9998] bg-slate-950
      flex flex-col items-center justify-center
      px-6 overflow-hidden'>

      {/* Background glow */}
      <div className='absolute inset-0 pointer-events-none'>
        <div
          className='absolute top-1/2 left-1/2 -translate-x-1/2
            -translate-y-1/2 w-96 h-96 rounded-full blur-3xl
            opacity-10'
          style={{ backgroundColor: accent }}
        />
      </div>

      {/* Close button */}
      <button
        onClick={onClose}
        className='absolute top-6 right-6 text-slate-500
          hover:text-white transition-colors text-2xl
          z-10'
      >
        ✕
      </button>

      <div className='relative space-y-8 text-center
        max-w-sm w-full'>

        {/* Habit info */}
        <div>
          <div className='text-5xl mb-3'>
            {habit.icon || '🎯'}
          </div>
          <h1 className='text-2xl font-black text-white
            leading-tight'>
            {habit.name}
          </h1>
          <p className='text-slate-400 text-sm mt-1'>
            Focus Mode
          </p>
        </div>

        {/* Circular timer */}
        <div className='relative flex items-center
          justify-center mx-auto w-52 h-52'>
          <svg
            className='absolute inset-0 w-full h-full
              -rotate-90'
            viewBox='0 0 200 200'
          >
            {/* Background ring */}
            <circle
              cx='100' cy='100' r='90'
              fill='none'
              stroke='#1e293b'
              strokeWidth='8'
            />
            {/* Progress ring */}
            <circle
              cx='100' cy='100' r='90'
              fill='none'
              stroke={finished ? '#22c55e' : accent}
              strokeWidth='8'
              strokeLinecap='round'
              strokeDasharray={circumference}
              strokeDashoffset={
                circumference - (circumference * progress / 100)
              }
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>

          {/* Time display */}
          <div className='relative z-10 text-center'>
            {finished ? (
              <div>
                <div className='text-4xl mb-1'>✅</div>
                <p className='text-green-400 font-bold text-sm'>
                  Done!
                </p>
              </div>
            ) : (
              <>
                <p className='text-4xl font-black text-white
                  tabular-nums'>
                  {formatTime(timeLeft)}
                </p>
                <p className='text-xs text-slate-500 mt-1'>
                  {running ? 'remaining' : 'ready'}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className='flex gap-3 justify-center'>
          {!finished && (
            <>
              <button
                onClick={() => setRunning(r => !r)}
                className='w-16 h-16 rounded-full text-2xl
                  text-white font-bold transition-all
                  active:scale-95 shadow-lg'
                style={{ backgroundColor: accent }}
              >
                {running ? '⏸' : '▶'}
              </button>
              <button
                onClick={() => {
                  setRunning(false)
                  setTimeLeft(duration)
                }}
                className='w-16 h-16 rounded-full text-2xl
                  bg-slate-800 hover:bg-slate-700
                  text-slate-300 transition-all
                  active:scale-95'
                title='Reset'
              >
                ↺
              </button>
            </>
          )}

          <button
            onClick={handleMarkDone}
            className='w-16 h-16 rounded-full text-xl
              bg-green-700 hover:bg-green-600 text-white
              transition-all active:scale-95 shadow-lg'
            title='Mark complete'
          >
            ✓
          </button>
        </div>

        {/* Progress text */}
        <p className='text-xs text-slate-600'>
          {progress}% complete
          {habit.duration_minutes > 0 && (
            <> · {habit.duration_minutes} min session</>
          )}
        </p>
      </div>
    </div>
  )
}