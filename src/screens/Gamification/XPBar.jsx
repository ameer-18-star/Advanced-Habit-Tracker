import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { getGamificationState, getLevelInfo } from '../../db/gamification.db'

export default function XPBar({ collapsed }) {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)
  const [info, setInfo] = useState(null)

  useEffect(() => {
    async function load() {
      const state = await getGamificationState()
      setInfo(getLevelInfo(state.totalXP))
    }
    load()

    // Refresh every time window gets focus (after completions)
    window.addEventListener('focus', load)
    // Also listen for custom XP event
    window.addEventListener('xp-updated', load)
    return () => {
      window.removeEventListener('focus', load)
      window.removeEventListener('xp-updated', load)
    }
  }, [])

  if (!info) return null

  // Collapsed — show just level badge
  if (collapsed) {
    return (
      <div className='flex justify-center py-2'>
        <div
          className='w-7 h-7 rounded-full flex items-center
            justify-center text-xs font-black text-white'
          style={{ backgroundColor: accent }}
          title={`Level ${info.current.level} — ${info.totalXP} XP`}
        >
          {info.current.level}
        </div>
      </div>
    )
  }

  return (
    <div className='px-3 py-3 space-y-1.5'>
      {/* Level label */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-1.5'>
          <div
            className='w-5 h-5 rounded-full flex items-center
              justify-center text-xs font-black text-white
              flex-shrink-0'
            style={{ backgroundColor: accent }}
          >
            {info.current.level}
          </div>
          <span className='text-xs font-bold text-white truncate'>
            {info.current.title}
          </span>
        </div>
        <span className='text-xs text-slate-500 flex-shrink-0'>
          {info.totalXP} XP
        </span>
      </div>

      {/* XP Progress bar */}
      <div className='h-1.5 bg-slate-800 rounded-full overflow-hidden'>
        <div
          className='h-full rounded-full transition-all duration-500'
          style={{
            width:           `${info.progress}%`,
            backgroundColor: accent,
          }}
        />
      </div>

      {/* Next level */}
      {info.next && (
        <p className='text-xs text-slate-600 text-right'>
          {info.xpNeeded - info.xpIntoLevel} XP to Lv.{info.next.level}
        </p>
      )}
    </div>
  )
}