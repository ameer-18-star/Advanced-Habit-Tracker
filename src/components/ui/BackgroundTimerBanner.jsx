import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/index'

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function BackgroundTimerBanner() {
  const navigate     = useNavigate()
  const bgTimer      = useAppStore(s => s.bgTimer)
  const updateBgTimer = useAppStore(s => s.updateBgTimer)
  const clearBgTimer  = useAppStore(s => s.clearBgTimer)
  const addToast      = useAppStore(s => s.addToast)
  const intervalRef   = useRef(null)

  useEffect(() => {
    if (!bgTimer?.running) {
      clearInterval(intervalRef.current)
      return
    }

    intervalRef.current = setInterval(() => {
      updateBgTimer({
        remaining: Math.max(0, (bgTimer.remaining ?? 0) - 1)
      })

      if ((bgTimer.remaining ?? 0) <= 1) {
        clearInterval(intervalRef.current)
        updateBgTimer({ running: false, remaining: 0 })
        addToast({
          type:    'success',
          message: bgTimer.habitName
            ? `⏱️ Timer done — ${bgTimer.habitName}`
            : '⏱️ Timer complete!',
          icon: '✅',
        })
      }
    }, 1000)

    return () => clearInterval(intervalRef.current)
  }, [bgTimer?.running, bgTimer?.remaining])

  // Only show when on a non-timer screen and timer is active
  if (!bgTimer || bgTimer.remaining <= 0) return null

  const progress = bgTimer.total > 0
    ? ((bgTimer.total - bgTimer.remaining) / bgTimer.total) * 100
    : 0

  const isUrgent = bgTimer.remaining <= 60

  return (
    <div
      onClick={() => navigate('/timer')}
      className={`fixed top-0 left-0 right-0 z-50
        cursor-pointer transition-all
        ${isUrgent
          ? 'bg-red-900/95 border-b border-red-700'
          : 'bg-indigo-900/95 border-b border-indigo-700'
        }`}
      style={{ backdropFilter: 'blur(8px)' }}
    >
      {/* Progress bar */}
      <div className='h-0.5 bg-white/10'>
        <div
          className={`h-0.5 transition-all duration-1000
            ${isUrgent ? 'bg-red-400' : 'bg-indigo-400'}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Content */}
      <div className='flex items-center justify-between
        px-4 py-2 max-w-3xl mx-auto'>

        <div className='flex items-center gap-3'>
          {/* Pulsing dot */}
          <div className={`w-2 h-2 rounded-full
            ${isUrgent
              ? 'bg-red-400 animate-ping'
              : 'bg-indigo-400 animate-pulse'
            }`}
          />

          {/* Timer info */}
          <div>
            <p className='text-xs text-white/70'>
              {bgTimer.habitName
                ? `⏱️ ${bgTimer.habitName}`
                : '⏱️ Focus Session'
              }
            </p>
          </div>
        </div>

        {/* Time display */}
        <div className='flex items-center gap-3'>
          <span className={`text-lg font-mono font-bold
            ${isUrgent ? 'text-red-300' : 'text-white'}`}>
            {formatTime(bgTimer.remaining)}
          </span>

          {/* Pause/Resume */}
          <button
            onClick={e => {
              e.stopPropagation()
              updateBgTimer({ running: !bgTimer.running })
            }}
            className='text-white/70 hover:text-white
              transition-colors text-sm px-2 py-1
              bg-white/10 rounded-lg'
          >
            {bgTimer.running ? '⏸' : '▶'}
          </button>

          {/* Stop */}
          <button
            onClick={e => {
              e.stopPropagation()
              clearBgTimer()
            }}
            className='text-white/70 hover:text-red-300
              transition-colors text-sm px-2 py-1
              bg-white/10 rounded-lg'
          >
            ✕
          </button>

          {/* Go to timer hint */}
          <span className='text-white/40 text-xs hidden sm:block'>
            Tap to open →
          </span>
        </div>
      </div>
    </div>
  )
}