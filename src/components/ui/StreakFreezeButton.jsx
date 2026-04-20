import { useState, useEffect } from 'react'
import {
  getFreezeTokens,
  useFreezeToken,
  markHabitFrozenToday,
  isHabitFrozenToday,
} from '../../db/streakFreeze.db'
import { useAppStore } from '../../store/index'

/**
 * StreakFreezeButton
 * Shown on a habit card when the habit has a streak > 0
 * and was not completed yesterday (streak at risk).
 *
 * Props:
 *   habit        — the habit object
 *   selectedDate — current date string YYYY-MM-DD
 *   onFreeze     — callback after freeze is applied
 */
export default function StreakFreezeButton({
  habit,
  selectedDate,
  onFreeze,
}) {
  const { addToast } = useAppStore()
  const [tokens,   setTokens]   = useState(0)
  const [frozen,   setFrozen]   = useState(false)
  const [showTip,  setShowTip]  = useState(false)
  const [confirm,  setConfirm]  = useState(false)

  useEffect(() => {
    const state = getFreezeTokens()
    setTokens(state.count)
    setFrozen(isHabitFrozenToday(habit.id, selectedDate))
  }, [habit.id, selectedDate])

  if (!habit.streak_current || habit.streak_current < 1) return null

  async function handleFreeze() {
    if (tokens <= 0) {
      addToast({
        type:    'error',
        message: '❌ No freeze tokens left. Earn more by completing 7-day streaks!',
        icon:    '🧊',
        duration: 5000,
      })
      setConfirm(false)
      return
    }

    const ok = useFreezeToken(habit.id, habit.name)
    if (!ok) return

    markHabitFrozenToday(habit.id, selectedDate)
    setFrozen(true)
    setTokens(t => t - 1)
    setConfirm(false)

    addToast({
      type:    'success',
      message: `🧊 Streak frozen for "${habit.name}"! ${tokens - 1} token${tokens - 1 !== 1 ? 's' : ''} remaining.`,
      icon:    '🧊',
      duration: 5000,
    })

    onFreeze?.()
  }

  if (frozen) {
    return (
      <div
        className='flex items-center gap-1 px-2 py-0.5
          rounded-lg text-xs font-bold text-cyan-400
          bg-cyan-900/20 border border-cyan-800/40'
        title='Streak protected today'
      >
        🧊 Frozen
      </div>
    )
  }

  return (
    <div className='relative'>
      {/* Confirm popover */}
      {confirm && (
        <div
          className='absolute bottom-full right-0 mb-2
            w-56 bg-slate-800 border border-slate-600
            rounded-xl p-3 shadow-2xl z-50 space-y-2'
        >
          <p className='text-xs text-white font-bold'>
            🧊 Use a freeze token?
          </p>
          <p className='text-xs text-slate-400 leading-relaxed'>
            Protects your{' '}
            <span className='text-orange-400 font-bold'>
              🔥 {habit.streak_current}-day streak
            </span>{' '}
            from breaking today.
          </p>
          <p className='text-xs text-slate-500'>
            You have{' '}
            <span className='text-cyan-400 font-bold'>
              {tokens} token{tokens !== 1 ? 's' : ''}
            </span>{' '}
            left.
          </p>
          <div className='flex gap-2'>
            <button
              onClick={() => setConfirm(false)}
              className='flex-1 py-1.5 text-xs bg-slate-700
                hover:bg-slate-600 text-slate-300
                rounded-lg transition-colors font-bold'
            >
              Cancel
            </button>
            <button
              onClick={handleFreeze}
              className='flex-1 py-1.5 text-xs bg-cyan-600
                hover:bg-cyan-500 text-white rounded-lg
                transition-colors font-bold'
            >
              Freeze!
            </button>
          </div>
          {/* Arrow */}
          <div
            className='absolute -bottom-1.5 right-4
              w-3 h-3 bg-slate-800 border-r border-b
              border-slate-600 rotate-45'
          />
        </div>
      )}

      {/* Token count tooltip */}
      {showTip && !confirm && (
        <div
          className='absolute bottom-full right-0 mb-2
            w-44 bg-slate-800 border border-slate-700
            rounded-xl px-3 py-2 shadow-xl z-50 text-xs
            text-slate-300 leading-relaxed'
        >
          🧊 <span className='font-bold text-cyan-400'>
            {tokens} freeze token{tokens !== 1 ? 's' : ''}
          </span> available.
          Earn more by hitting 7-day streak milestones.
          <div
            className='absolute -bottom-1.5 right-4
              w-3 h-3 bg-slate-800 border-r border-b
              border-slate-700 rotate-45'
          />
        </div>
      )}

      <button
        onClick={() => {
          setShowTip(false)
          setConfirm(c => !c)
        }}
        onMouseEnter={() => setShowTip(true)}
        onMouseLeave={() => setShowTip(false)}
        className={`flex items-center gap-1 px-2 py-0.5
          rounded-lg text-xs font-bold transition-all
          border
          ${tokens > 0
            ? 'text-cyan-400 bg-cyan-900/10 border-cyan-800/30 hover:bg-cyan-900/30'
            : 'text-slate-600 bg-slate-800/40 border-slate-700/30 cursor-not-allowed'
          }`}
        title={
          tokens > 0
            ? `Use a freeze token to protect this streak (${tokens} left)`
            : 'No freeze tokens — earn them via 7-day streaks'
        }
      >
        🧊
        <span className='text-xs'>{tokens}</span>
      </button>
    </div>
  )
}