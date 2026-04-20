import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getDailyChallenge,
  completeChallenge,
  awardXP,
} from '../../db/gamification.db'
import { format } from 'date-fns'

export default function DailyChallengeCard({ habits, completions, onXPAwarded }) {
  const { settings, selectedDate, addToast } = useAppStore()
  const accent    = getGlobalAccentColor(settings)
  const [challenge, setChallenge] = useState(null)
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    async function load() {
      if (!habits.length) { setLoading(false); return }
      const c = await getDailyChallenge(habits, selectedDate)
      setChallenge(c)
      setLoading(false)
    }
    load()
  }, [habits, selectedDate])

  // Auto-complete challenge when the habit is completed
  useEffect(() => {
    if (!challenge || challenge.completed) return
    const comp = completions[challenge.habit?.id]
    if (comp?.status === 'completed') {
      handleChallengeComplete()
    }
  }, [completions, challenge])

  async function handleChallengeComplete() {
    if (!challenge || challenge.completed) return
    await completeChallenge()
    await awardXP(challenge.habit.section, true)
    window.dispatchEvent(new Event('xp-updated'))
    setChallenge(prev => ({ ...prev, completed: true }))
    addToast({
      type:    'success',
      message: `⚡ Daily Challenge complete! +${challenge.xp} XP`,
      icon:    '⚡',
      duration: 4000,
    })
    onXPAwarded?.()
  }

  if (loading || !challenge) return null

  const isToday = selectedDate ===
    format(new Date(), 'yyyy-MM-dd')
  if (!isToday) return null

  return (
    <div
      className={`rounded-xl border p-4 transition-all
        ${challenge.completed
          ? 'border-green-800/50 bg-green-900/10'
          : 'border-amber-800/40 bg-amber-900/10'
        }`}
    >
      <div className='flex items-center justify-between gap-3'>
        <div className='flex items-center gap-3 flex-1 min-w-0'>
          <div className='text-2xl flex-shrink-0'>
            {challenge.completed ? '✅' : '⚡'}
          </div>
          <div className='flex-1 min-w-0'>
            <div className='flex items-center gap-2 flex-wrap'>
              <p className='text-xs font-bold uppercase tracking-wide
                text-amber-400'>
                Daily Challenge
              </p>
              <span className='text-xs px-2 py-0.5 rounded-full
                bg-amber-900/40 text-amber-300 font-bold'>
                +{challenge.xp} XP
              </span>
            </div>
            <p className={`text-sm font-bold mt-0.5 truncate
              ${challenge.completed
                ? 'text-green-400 line-through'
                : 'text-white'
              }`}>
              {challenge.habit.icon} {challenge.habit.name}
            </p>
            <p className='text-xs text-slate-500 mt-0.5'>
              {challenge.completed
                ? 'Challenge complete! Bonus XP earned.'
                : 'Complete this habit for bonus XP today'
              }
            </p>
          </div>
        </div>

        {/* Status badge */}
        <div
          className={`flex-shrink-0 w-10 h-10 rounded-full
            flex items-center justify-center text-xl
            ${challenge.completed
              ? 'bg-green-900/30'
              : 'bg-amber-900/30'
            }`}
        >
          {challenge.completed ? '🏆' : '🎯'}
        </div>
      </div>
    </div>
  )
}