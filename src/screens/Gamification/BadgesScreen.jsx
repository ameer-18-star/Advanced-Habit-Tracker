import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getAllBadges,
  getGamificationState,
  getLevelInfo,
} from '../../db/gamification.db'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { format, subDays } from 'date-fns'

export default function BadgesScreen() {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)

  const [badges,  setBadges]  = useState([])
  const [xpInfo,  setXpInfo]  = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [allBadges, state, habits, completions] =
        await Promise.all([
          getAllBadges(),
          getGamificationState(),
          getAllHabits(),
          getCompletionsInRange('2000-01-01',
            format(new Date(), 'yyyy-MM-dd')),
        ])

      const done = completions.filter(c => c.status === 'completed')

      // Build stats for badge checking
      let bestStreak = 0
      const allStreaks = habits.map(h => h.streak_best || 0)
      bestStreak = Math.max(0, ...allStreaks)

      setBadges(allBadges)
      setXpInfo(getLevelInfo(state.totalXP))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <p className='text-slate-400'>Loading achievements...</p>
      </div>
    )
  }

  const earned   = badges.filter(b => b.earned)
  const unearned = badges.filter(b => !b.earned)

  return (
    <div className='space-y-6'>

      {/* XP + Level summary */}
      {xpInfo && (
        <div className='card space-y-3'>
          <div className='flex items-center gap-4'>
            <div
              className='w-16 h-16 rounded-2xl flex items-center
                justify-center text-2xl font-black text-white
                flex-shrink-0 shadow-lg'
              style={{ backgroundColor: accent }}
            >
              {xpInfo.current.level}
            </div>
            <div className='flex-1'>
              <p className='text-xl font-black text-white'>
                Level {xpInfo.current.level}
              </p>
              <p className='text-sm text-slate-400'>
                {xpInfo.current.title}
              </p>
              <p className='text-xs text-slate-500 mt-0.5'>
                {xpInfo.totalXP} XP total
              </p>
            </div>
            <div className='text-right flex-shrink-0'>
              <p className='text-xs text-slate-400'>
                {earned.length} / {badges.length}
              </p>
              <p className='text-xs text-slate-600'>badges</p>
            </div>
          </div>

          {/* XP bar */}
          {xpInfo.next && (
            <div className='space-y-1'>
              <div className='flex justify-between text-xs
                text-slate-500'>
                <span>{xpInfo.xpIntoLevel} XP</span>
                <span>{xpInfo.xpNeeded} XP to Lv.{xpInfo.next.level}</span>
              </div>
              <div className='h-2 bg-slate-800 rounded-full
                overflow-hidden'>
                <div
                  className='h-full rounded-full transition-all
                    duration-700'
                  style={{
                    width:           `${xpInfo.progress}%`,
                    backgroundColor: accent,
                  }}
                />
              </div>
              <p className='text-xs text-slate-600 text-right'>
                {xpInfo.xpNeeded - xpInfo.xpIntoLevel} XP
                until {xpInfo.next.title}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Earned badges */}
      {earned.length > 0 && (
        <div className='space-y-3'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide'>
            🏆 Earned — {earned.length}
          </p>
          <div className='grid grid-cols-2 gap-3'>
            {earned.map(badge => (
              <div
                key={badge.id}
                className='card flex items-center gap-3'
                style={{
                  borderColor:     accent + '40',
                  backgroundColor: accent + '08',
                }}
              >
                <div
                  className='w-12 h-12 rounded-xl flex items-center
                    justify-center text-2xl flex-shrink-0'
                  style={{ backgroundColor: accent + '20' }}
                >
                  {badge.icon}
                </div>
                <div className='flex-1 min-w-0'>
                  <p className='text-sm font-bold text-white truncate'>
                    {badge.name}
                  </p>
                  <p className='text-xs text-slate-400 mt-0.5
                    leading-relaxed'>
                    {badge.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Locked badges */}
      {unearned.length > 0 && (
        <div className='space-y-3'>
          <p className='text-xs font-bold text-slate-600
            uppercase tracking-wide'>
            🔒 Locked — {unearned.length}
          </p>
          <div className='grid grid-cols-2 gap-3'>
            {unearned.map(badge => (
              <div
                key={badge.id}
                className='card flex items-center gap-3
                  opacity-40'
              >
                <div className='w-12 h-12 rounded-xl
                  bg-slate-800 flex items-center justify-center
                  text-2xl flex-shrink-0 grayscale'>
                  {badge.icon}
                </div>
                <div className='flex-1 min-w-0'>
                  <p className='text-sm font-bold text-slate-400
                    truncate'>
                    {badge.name}
                  </p>
                  <p className='text-xs text-slate-600 mt-0.5
                    leading-relaxed'>
                    {badge.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {badges.length === 0 && (
        <div className='card text-center py-16'>
          <div className='text-5xl mb-4'>🎖️</div>
          <p className='text-white font-bold'>
            No badges yet
          </p>
          <p className='text-slate-400 text-sm mt-1'>
            Complete habits to earn your first badge
          </p>
        </div>
      )}
    </div>
  )
}