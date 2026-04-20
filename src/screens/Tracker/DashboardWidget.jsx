import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { format } from 'date-fns'

const MOTIVATIONAL_MESSAGES = {
  zero:    [ '🌅 A fresh start awaits!', '🌱 Ready to grow today?', '✨ Make today count!' ],
  low:     [ '🚀 Good start, keep going!', '💪 You\'re on your way!', '🎯 Stay focused!' ],
  mid:     [ '🔥 You\'re on a roll!', '⚡ Halfway there!', '💫 Great momentum!' ],
  high:    [ '🌟 Almost there!', '🏆 So close to perfect!', '✨ Finish strong!' ],
  perfect: [ '🎉 All done! Amazing!', '🏆 Perfect day!', '🌟 You crushed it!' ],
}

function getMotivationalMessage(pct) {
  let key = 'zero'
  if (pct === 100)     key = 'perfect'
  else if (pct >= 75)  key = 'high'
  else if (pct >= 50)  key = 'mid'
  else if (pct > 0)    key = 'low'
  const msgs = MOTIVATIONAL_MESSAGES[key]
  return msgs[Math.floor(Math.random() * msgs.length)]
}

// Mini arc progress ring
function MiniRing({ pct, accent, size = 64 }) {
  const r      = (size / 2) - 6
  const circ   = 2 * Math.PI * r
  const offset = circ * (1 - pct / 100)

  return (
    <div className='relative flex-shrink-0'
      style={{ width: size, height: size }}>
      <svg width={size} height={size}
        className='-rotate-90 absolute inset-0'>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill='none' stroke='#1e293b' strokeWidth='5'
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill='none'
          stroke={accent}
          strokeWidth='5'
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap='round'
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className='absolute inset-0 flex items-center
        justify-center'>
        <span className='text-sm font-black text-white'>
          {Math.round(pct)}%
        </span>
      </div>
    </div>
  )
}

export default function DashboardWidget({
  habits     = [],
  completions = {},
}) {
  const { settings, updateSettings, selectedDate } = useAppStore()
  const accent    = getGlobalAccentColor(settings)
  const collapsed = settings.dashboardCollapsed ?? false

  const [message, setMessage] = useState('')

  // Stats
  const total     = habits.length
  const completed = habits.filter(
    h => completions[h.id]?.status === 'completed'
  ).length
  const skipped = habits.filter(
    h => completions[h.id]?.status === 'skipped'
  ).length
  const active  = total - skipped
  const pct     = active > 0
    ? Math.round((completed / active) * 100)
    : 0

  // Count habits with streaks
  const streakCount = habits.filter(
    h => (h.streak_current || 0) >= 1
  ).length

  // Top streak
  const topStreak = habits.reduce(
    (max, h) => Math.max(max, h.streak_current || 0), 0
  )

  useEffect(() => {
    setMessage(getMotivationalMessage(pct))
  }, [pct, selectedDate])

  function toggleCollapse() {
    updateSettings({ dashboardCollapsed: !collapsed })
  }

  const dateLabel = format(
    new Date(selectedDate + 'T00:00:00'),
    'EEEE, MMMM d'
  )

  return (
    <div
      className='rounded-2xl border border-slate-700/50
        overflow-hidden transition-all duration-300'
      style={{ backgroundColor: accent + '10',
               borderColor:      accent + '30' }}
    >
      {/* Header row — always visible */}
      <div className='flex items-center justify-between
        px-4 py-3'>
        <div className='flex items-center gap-3'>
          {/* Accent dot */}
          <div
            className='w-2 h-2 rounded-full flex-shrink-0'
            style={{ backgroundColor: accent }}
          />
          <div>
            <p className='text-xs text-slate-400'>
              {dateLabel}
            </p>
            <p className='text-sm font-bold text-white'>
              {message || '✨ Make today count!'}
            </p>
          </div>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={toggleCollapse}
          className='text-slate-500 hover:text-slate-300
            transition-colors text-xs px-2 py-1
            bg-slate-800 rounded-lg flex-shrink-0'
        >
          {collapsed ? '▼ Show' : '▲ Hide'}
        </button>
      </div>

      {/* Expanded content */}
      {!collapsed && (
        <div className='px-4 pb-4 space-y-4'>

          {/* Divider */}
          <div
            className='h-px'
            style={{ backgroundColor: accent + '20' }}
          />

          {/* Stats row */}
          <div className='flex items-center gap-4'>

            {/* Progress ring */}
            <MiniRing pct={pct} accent={accent} size={72} />

            {/* Stats grid */}
            <div className='flex-1 grid grid-cols-3 gap-3'>
              <div className='text-center'>
                <p className='text-2xl font-black text-white'>
                  {completed}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Done
                </p>
              </div>
              <div className='text-center'>
                <p className='text-2xl font-black'
                  style={{ color: accent }}>
                  {active - completed}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Left
                </p>
              </div>
              <div className='text-center'>
                <p className='text-2xl font-black text-amber-400'>
                  {streakCount}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Streaks
                </p>
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div className='flex justify-between mb-1.5'>
              <span className='text-xs text-slate-400'>
                Today's progress
              </span>
              <span
                className='text-xs font-bold'
                style={{ color: accent }}
              >
                {completed}/{active} habits
              </span>
            </div>
            <div className='h-2 bg-slate-800 rounded-full
              overflow-hidden'>
              <div
                className='h-2 rounded-full transition-all
                  duration-700'
                style={{
                  width:           `${pct}%`,
                  backgroundColor: accent,
                }}
              />
            </div>
          </div>

          {/* Bottom badges */}
          <div className='flex items-center gap-2 flex-wrap'>
            {skipped > 0 && (
              <span className='text-xs px-2 py-1
                bg-amber-900/20 text-amber-500
                rounded-lg border border-amber-900/30'>
                ⟳ {skipped} skipped
              </span>
            )}
            {topStreak >= 3 && (
              <span
                className='text-xs px-2 py-1 rounded-lg
                  border font-medium'
                style={{
                  backgroundColor: accent + '15',
                  borderColor:     accent + '30',
                  color:           accent,
                }}
              >
                🔥 Best streak: {topStreak} days
              </span>
            )}
            {pct === 100 && total > 0 && (
              <span className='text-xs px-2 py-1
                bg-green-900/20 text-green-400
                rounded-lg border border-green-900/30'>
                🎉 Perfect day!
              </span>
            )}
            {total === 0 && (
              <span className='text-xs text-slate-500'>
                No habits scheduled today
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}