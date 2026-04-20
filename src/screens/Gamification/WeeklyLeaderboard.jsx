import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getWeeklyScores,
  saveWeeklyScore,
  getGamificationState,
} from '../../db/gamification.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { getAllHabits } from '../../db/habits.db'
import {
  format,
  startOfWeek,
  endOfWeek,
  subWeeks,
  eachDayOfInterval,
} from 'date-fns'

function computeWeekScore(completions, habits, from, to) {
  const days    = eachDayOfInterval({
    start: new Date(from + 'T00:00:00'),
    end:   new Date(to   + 'T00:00:00'),
  })

  let total = 0
  let done  = 0

  days.forEach(day => {
    const dateStr = format(day, 'yyyy-MM-dd')
    const dayCmps = completions.filter(
      c => c.scheduled_date === dateStr
    )
    total += dayCmps.length
    done  += dayCmps.filter(c => c.status === 'completed').length
  })

  const rate = total > 0
    ? Math.round((done / total) * 100)
    : 0

  // Score = rate * log(completions + 1) — rewards consistency + volume
  return Math.round(rate * Math.log(done + 1))
}

export default function WeeklyLeaderboard() {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)

  const [scores,       setScores]       = useState([])
  const [thisWeek,     setThisWeek]     = useState(null)
  const [loading,      setLoading]      = useState(true)

  useEffect(() => {
    async function load() {
      const now       = new Date()
      const weekStart = format(
        startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd'
      )
      const weekEnd   = format(
        endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd'
      )
      const weekLabel = `Week of ${format(
        startOfWeek(now, { weekStartsOn: 1 }), 'MMM d'
      )}`

      const [completions, habits] = await Promise.all([
        getCompletionsInRange('2000-01-01', weekEnd),
        getAllHabits(),
      ])

      const score = computeWeekScore(
        completions, habits, weekStart, weekEnd
      )

      // Save this week's score
      if (score > 0) {
        await saveWeeklyScore(score, weekLabel)
      }

      const allScores = await getWeeklyScores()
      setScores(allScores)
      setThisWeek({ score, label: weekLabel })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <p className='text-slate-400'>Loading leaderboard...</p>
      </div>
    )
  }

  const topScore   = scores[0]?.score || 0
  const myRank     = scores.findIndex(
    s => s.week === thisWeek?.label
  ) + 1

  return (
    <div className='space-y-6'>

      {/* This week summary */}
      <div className='card space-y-3'>
        <h3 className='font-bold text-white'>
          📅 This Week
        </h3>
        <div className='flex items-center gap-4'>
          <div
            className='w-16 h-16 rounded-2xl flex items-center
              justify-center text-2xl font-black text-white
              flex-shrink-0'
            style={{ backgroundColor: accent }}
          >
            {thisWeek?.score || 0}
          </div>
          <div>
            <p className='text-xl font-black text-white'>
              Score: {thisWeek?.score || 0}
            </p>
            <p className='text-sm text-slate-400'>
              {thisWeek?.label}
            </p>
            {myRank > 0 && (
              <p className='text-xs mt-1'
                style={{ color: accent }}>
                #{myRank} on your personal leaderboard
              </p>
            )}
          </div>
        </div>

        {/* vs personal best */}
        {topScore > 0 && (
          <div className='pt-3 border-t border-slate-800'>
            <div className='flex justify-between text-xs
              text-slate-400 mb-1.5'>
              <span>This week</span>
              <span>Personal best: {topScore}</span>
            </div>
            <div className='h-2 bg-slate-800 rounded-full
              overflow-hidden'>
              <div
                className='h-full rounded-full transition-all
                  duration-700'
                style={{
                  width: `${Math.min(100,
                    Math.round(
                      ((thisWeek?.score || 0) / topScore) * 100
                    )
                  )}%`,
                  backgroundColor: accent,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top weeks leaderboard */}
      <div className='space-y-3'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide'>
          🏆 Your Best Weeks
        </p>

        {scores.length === 0 && (
          <div className='card text-center py-10'>
            <p className='text-4xl mb-3'>📊</p>
            <p className='text-slate-400 text-sm'>
              Complete habits this week to set your first score
            </p>
          </div>
        )}

        {scores.slice(0, 10).map((entry, i) => {
          const isThisWeek = entry.week === thisWeek?.label
          const barWidth   = topScore > 0
            ? Math.round((entry.score / topScore) * 100)
            : 0

          return (
            <div
              key={entry.week}
              className={`card space-y-2
                ${isThisWeek ? 'ring-1' : ''}`}
              style={isThisWeek ? {
                ringColor:   accent,
                borderColor: accent + '50',
              } : {}}
            >
              <div className='flex items-center
                justify-between gap-3'>
                <div className='flex items-center gap-3'>
                  <span className={`text-lg font-black
                    w-6 text-center flex-shrink-0
                    ${i === 0
                      ? 'text-yellow-400'
                      : i === 1
                        ? 'text-slate-300'
                        : i === 2
                          ? 'text-amber-600'
                          : 'text-slate-600'
                    }`}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' :
                     i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                  <div>
                    <p className='text-sm font-bold text-white'>
                      {entry.week}
                      {isThisWeek && (
                        <span className='ml-2 text-xs px-1.5
                          py-0.5 rounded-full'
                          style={{
                            backgroundColor: accent + '20',
                            color: accent,
                          }}>
                          this week
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <span className='text-sm font-black text-white
                  flex-shrink-0'>
                  {entry.score}
                </span>
              </div>

              {/* Score bar */}
              <div className='h-1.5 bg-slate-800 rounded-full
                overflow-hidden'>
                <div
                  className='h-full rounded-full'
                  style={{
                    width:           `${barWidth}%`,
                    backgroundColor: i === 0 ? '#f59e0b' : accent,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}