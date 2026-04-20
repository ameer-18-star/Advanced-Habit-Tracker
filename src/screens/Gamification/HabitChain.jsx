import { useState, useEffect } from 'react'
import { getCompletionsInRange } from '../../db/completions.db'
import { format, subDays } from 'date-fns'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { useAppStore } from '../../store/index'

export default function HabitChain({ habit, compact = false }) {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)
  const [chain, setChain] = useState([])

  useEffect(() => {
    async function load() {
      const today = format(new Date(), 'yyyy-MM-dd')
      const from  = format(subDays(new Date(), 13), 'yyyy-MM-dd')
      const comps = await getCompletionsInRange(from, today)
      const mine  = comps.filter(c => c.habit_id === habit.id)
      const doneSet = new Set(
        mine
          .filter(c => c.status === 'completed')
          .map(c => c.scheduled_date)
      )

      const days = Array.from({ length: 14 }, (_, i) => {
        const d = format(subDays(new Date(), 13 - i), 'yyyy-MM-dd')
        return { date: d, done: doneSet.has(d) }
      })

      setChain(days)
    }
    load()
  }, [habit.id])

  if (chain.length === 0) return null

  // Compact — show last 7 days only as tiny dots
  if (compact) {
    return (
      <div className='flex items-center gap-0.5'>
        {chain.slice(-7).map((day, i) => (
          <div
            key={day.date}
            className='w-2 h-2 rounded-full flex-shrink-0'
            style={{
              backgroundColor: day.done
                ? accent
                : '#334155',
            }}
            title={day.date}
          />
        ))}
      </div>
    )
  }

  return (
    <div className='flex items-center gap-0.5'>
      {chain.map((day, i) => {
        const isToday = day.date ===
          format(new Date(), 'yyyy-MM-dd')
        return (
          <div
            key={day.date}
            className={`rounded-sm flex-shrink-0
              transition-all
              ${isToday ? 'ring-1 ring-white/30' : ''}
            `}
            style={{
              width:           '10px',
              height:          '18px',
              backgroundColor: day.done ? accent : '#1e293b',
              borderBottom:    day.done
                ? `2px solid ${accent}`
                : '2px solid #334155',
            }}
            title={`${day.date}${day.done ? ' ✓' : ''}`}
          />
        )
      })}
    </div>
  )
}