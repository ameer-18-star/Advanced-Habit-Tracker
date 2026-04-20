import { useState, useEffect } from 'react'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import {
  LineChart, Line, ResponsiveContainer, Tooltip,
} from 'recharts'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsForHabit } from '../../db/completions.db'
import { calcHabitGrade } from '../../utils/habitScore'
import { SECTION_COLORS, SECTION_LABELS } from '../../utils/constants'
import { getSectionColor } from '../../utils/getSectionColors'
import { useAppStore } from '../../store/index'

// Build 14-day sparkline data for a habit
function buildSparkline(completions) {
  const today = new Date()
  const days  = eachDayOfInterval({
    start: subDays(today, 13),
    end:   today,
  })

  const completionMap = {}
  completions.forEach(c => {
    completionMap[c.scheduled_date] = c.status
  })

  return days.map(d => {
    const dateStr = format(d, 'yyyy-MM-dd')
    const status  = completionMap[dateStr]
    return {
      date:  format(d, 'MMM d'),
      value: status === 'completed' ? 1 :
             status === 'skipped'   ? 0.3 : 0,
    }
  })
}

function Sparkline({ data, color }) {
  return (
    <ResponsiveContainer width={80} height={32}>
      <LineChart data={data}>
        <Line
          type='monotone'
          dataKey='value'
          stroke={color}
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '6px',
            fontSize: '11px',
            color: '#f1f5f9',
          }}
          formatter={(v) => [
            v === 1 ? '✓ Done' : v === 0.3 ? '⟳ Skip' : '✗ Miss',
            '',
          ]}
          labelFormatter={l => l}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

function ScoreRing({ score, color }) {
  const radius      = 20
  const circumference = 2 * Math.PI * radius
  const offset      = circumference - (score / 100) * circumference

  return (
    <div className='relative w-14 h-14 flex items-center
      justify-center flex-shrink-0'>
      <svg
        width='56'
        height='56'
        className='-rotate-90 absolute'
      >
        {/* Background ring */}
        <circle
          cx='28'
          cy='28'
          r={radius}
          fill='none'
          stroke='#1e293b'
          strokeWidth='4'
        />
        {/* Score arc */}
        <circle
          cx='28'
          cy='28'
          r={radius}
          fill='none'
          stroke={color}
          strokeWidth='4'
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap='round'
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <span
        className='text-xs font-black z-10'
        style={{ color }}
      >
        {score}
      </span>
    </div>
  )
}

function ScoreCard({ habit, gradeData, sparkline, rank }) {
  const [expanded, setExpanded] = useState(false)
  const settings     = useAppStore(s => s.settings)
  const sectionColor = getSectionColor(settings, habit.section)

  const scoreColor =
    gradeData.score >= 80 ? '#22c55e' :
    gradeData.score >= 60 ? '#6366f1' :
    gradeData.score >= 40 ? '#f59e0b' :
    '#ef4444'

  const trendIcon  =
    gradeData.trend === 'up'   ? '↑' :
    gradeData.trend === 'down' ? '↓' : '→'

  const trendColor =
    gradeData.trend === 'up'   ? 'text-green-400' :
    gradeData.trend === 'down' ? 'text-red-400'   :
    'text-slate-400'

  return (
    <div
      className={`card cursor-pointer transition-all
        hover:border-slate-600
        ${expanded ? 'border-slate-600' : ''}`}
      onClick={() => setExpanded(e => !e)}
    >
      {/* Main row */}
      <div className='flex items-center gap-4'>

        {/* Rank */}
        <span className={`text-lg font-black w-7 flex-shrink-0
          ${rank === 1 ? 'text-yellow-400' :
            rank === 2 ? 'text-slate-300'  :
            rank === 3 ? 'text-amber-600'  :
            'text-slate-600'
          }`}>
          {rank === 1 ? '🥇' :
           rank === 2 ? '🥈' :
           rank === 3 ? '🥉' :
           `#${rank}`}
        </span>

        {/* Score ring */}
        <ScoreRing score={gradeData.score} color={scoreColor} />

        {/* Habit info */}
        <div className='flex-1 min-w-0'>
          <div className='flex items-center gap-2'>
            <span className='text-lg'>{habit.icon || '📌'}</span>
            <p className='font-bold text-white text-sm truncate'>
              {habit.name}
            </p>
            <span className={`text-sm font-bold ${trendColor}`}>
              {trendIcon}
            </span>
          </div>
          <div className='flex items-center gap-2 mt-0.5'>
            <div
              className='w-1.5 h-1.5 rounded-full flex-shrink-0'
              style={{ backgroundColor: sectionColor }}
            />
            <span className='text-xs text-slate-400'>
              {SECTION_LABELS[habit.section]}
            </span>
            <span className='text-slate-700'>·</span>
            <span className={`text-xs font-bold
              ${gradeData.color}`}>
              Grade: {gradeData.grade}
            </span>
          </div>
        </div>

        {/* Sparkline */}
        <div className='flex-shrink-0 hidden md:block'>
          <Sparkline data={sparkline} color={scoreColor} />
        </div>

        {/* Quick stats */}
        <div className='flex-shrink-0 text-right hidden sm:block'>
          <p className='text-xs text-slate-400'>
            {gradeData.details.rate}% rate
          </p>
          <p className='text-xs text-orange-400'>
            🔥 {gradeData.details.streak}
          </p>
        </div>

        <span className='text-slate-600 text-sm flex-shrink-0'>
          {expanded ? '▲' : '▼'}
        </span>
      </div>

      {/* Expanded breakdown */}
      {expanded && (
        <div className='mt-4 pt-4 border-t border-slate-800
          space-y-4 animate-fade-in-up'>

          {/* Score breakdown bars */}
          <div className='space-y-3'>
            <p className='text-xs font-bold text-slate-400'>
              Score Breakdown
            </p>

            {[
              {
                label:  'Completion Rate',
                value:  gradeData.details.rate,
                weight: '50%',
                color:  '#22c55e',
                contrib: Math.round(gradeData.details.rate * 0.5),
              },
              {
                label:  'Streak',
                value:  Math.min(
                  Math.round(
                    (gradeData.details.streak / 30) * 100
                  ), 100
                ),
                weight: '25%',
                color:  '#f97316',
                contrib: Math.round(
                  Math.min(gradeData.details.streak / 30, 1) * 25
                ),
              },
              {
                label:  'Consistency',
                value:  gradeData.details.consistency,
                weight: '25%',
                color:  '#6366f1',
                contrib: Math.round(
                  gradeData.details.consistency * 0.25
                ),
              },
            ].map(item => (
              <div key={item.label}>
                <div className='flex items-center
                  justify-between mb-1'>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs text-slate-300'>
                      {item.label}
                    </span>
                    <span className='text-xs text-slate-600'>
                      ({item.weight} weight)
                    </span>
                  </div>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs text-slate-400'>
                      +{item.contrib} pts
                    </span>
                    <span
                      className='text-xs font-bold'
                      style={{ color: item.color }}
                    >
                      {item.value}%
                    </span>
                  </div>
                </div>
                <div className='h-1.5 bg-slate-800 rounded-full
                  overflow-hidden'>
                  <div
                    className='h-1.5 rounded-full
                      transition-all duration-700'
                    style={{
                      width:           `${item.value}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Completion counts */}
          <div className='grid grid-cols-3 gap-3'>
            <div className='bg-slate-800 rounded-xl p-3
              text-center'>
              <p className='text-xl font-black text-green-400'>
                {gradeData.details.completed}
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Completed
              </p>
            </div>
            <div className='bg-slate-800 rounded-xl p-3
              text-center'>
              <p className='text-xl font-black text-amber-400'>
                {gradeData.details.skipped}
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Skipped
              </p>
            </div>
            <div className='bg-slate-800 rounded-xl p-3
              text-center'>
              <p className='text-xl font-black text-red-400'>
                {gradeData.details.total -
                 gradeData.details.completed -
                 gradeData.details.skipped}
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Missed
              </p>
            </div>
          </div>

          {/* Trend explanation */}
          <div className={`rounded-xl p-3 text-sm
            ${gradeData.trend === 'up'
              ? 'bg-green-900/20 border border-green-900/30'
              : gradeData.trend === 'down'
                ? 'bg-red-900/20 border border-red-900/30'
                : 'bg-slate-800'
            }`}>
            <span className={trendColor}>
              {gradeData.trend === 'up'
                ? '↑ Improving — you are doing better this week than last week'
                : gradeData.trend === 'down'
                  ? '↓ Declining — you did better last week than this week'
                  : '→ Stable — consistent performance week over week'
              }
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

const SORT_OPTIONS = [
  { value: 'score',  label: '🏆 Score'   },
  { value: 'rate',   label: '📊 Rate'    },
  { value: 'streak', label: '🔥 Streak'  },
  { value: 'trend',  label: '↑ Trending' },
]

export default function HabitScore() {
  const [habits, setHabits]     = useState([])
  const [grades, setGrades]     = useState({})
  const [sparklines, setSparklines] = useState({})
  const [loading, setLoading]   = useState(true)
  const [sortBy, setSortBy]     = useState('score')
  const [showOnly, setShowOnly] = useState('all')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const habitList = await getAllHabits()

        const gradeMap     = {}
        const sparklineMap = {}

        await Promise.all(
          habitList.map(async habit => {
            const completions = await getCompletionsForHabit(
              habit.id
            )
            gradeMap[habit.id]     = calcHabitGrade(
              habit, completions
            )
            sparklineMap[habit.id] = buildSparkline(completions)
          })
        )

        setHabits(habitList)
        setGrades(gradeMap)
        setSparklines(sparklineMap)
      } catch (err) {
        console.error('HabitScore error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-16'>
        <div className='text-center'>
          <div className='text-4xl mb-3'>🏆</div>
          <p className='text-slate-400'>
            Calculating habit scores...
          </p>
        </div>
      </div>
    )
  }

  if (habits.length === 0) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>🏆</div>
        <p className='text-white font-bold mb-2'>
          No habits yet
        </p>
        <p className='text-slate-400 text-sm'>
          Add and complete habits to see your leaderboard
        </p>
      </div>
    )
  }

  // Filter
  const filtered = habits.filter(h => {
    const g = grades[h.id]
    if (!g) return false
    if (showOnly === 'improving') return g.trend === 'up'
    if (showOnly === 'declining') return g.trend === 'down'
    if (showOnly === 'strong')    return g.score >= 70
    if (showOnly === 'weak')      return g.score < 40
    return true
  })

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    const ga = grades[a.id]
    const gb = grades[b.id]
    if (!ga || !gb) return 0
    if (sortBy === 'score')  return gb.score - ga.score
    if (sortBy === 'rate')   return gb.details.rate - ga.details.rate
    if (sortBy === 'streak') return (
      gb.details.streak - ga.details.streak
    )
    if (sortBy === 'trend') {
      const trendVal = t =>
        t === 'up' ? 2 : t === 'stable' ? 1 : 0
      return trendVal(gb.trend) - trendVal(ga.trend)
    }
    return 0
  })

  // Overall stats
  const avgScore = habits.length > 0
    ? Math.round(
        habits.reduce(
          (sum, h) => sum + (grades[h.id]?.score || 0), 0
        ) / habits.length
      )
    : 0

  const improving = habits.filter(
    h => grades[h.id]?.trend === 'up'
  ).length

  const topHabit = [...habits].sort(
    (a, b) => (grades[b.id]?.score || 0) - (grades[a.id]?.score || 0)
  )[0]

  return (
    <div className='space-y-5'>

      {/* Header */}
      <h2 className='font-bold text-white'>
        Habit Score Leaderboard
      </h2>

      {/* Summary cards */}
      <div className='grid grid-cols-3 gap-4'>
        <div className='card text-center'>
          <p className='text-3xl font-black text-indigo-400'>
            {avgScore}
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Average Score
          </p>
          <p className='text-xs text-slate-600 mt-0.5'>
            out of 100
          </p>
        </div>
        <div className='card text-center'>
          <p className='text-3xl font-black text-green-400'>
            {improving}
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Improving
          </p>
          <p className='text-xs text-slate-600 mt-0.5'>
            habits trending up
          </p>
        </div>
        <div className='card text-center'>
          <p className='text-2xl mb-0.5'>
            {topHabit?.icon || '📌'}
          </p>
          <p className='text-xs text-white font-bold truncate
            px-1'>
            {topHabit?.name || '—'}
          </p>
          <p className='text-xs text-slate-400 mt-0.5'>
            Top Performer
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>

        {/* Filter */}
        <div className='flex gap-1 bg-slate-900
          rounded-xl p-1 flex-wrap'>
          {[
            { value: 'all',       label: 'All'        },
            { value: 'strong',    label: '💪 Strong'  },
            { value: 'improving', label: '↑ Improving'},
            { value: 'declining', label: '↓ Declining'},
            { value: 'weak',      label: '⚠️ Weak'    },
          ].map(f => (
            <button
              key={f.value}
              onClick={() => setShowOnly(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${showOnly === f.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className='flex gap-1 bg-slate-900
          rounded-xl p-1'>
          {SORT_OPTIONS.map(s => (
            <button
              key={s.value}
              onClick={() => setSortBy(s.value)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${sortBy === s.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Leaderboard */}
      <div className='space-y-3'>
        {sorted.length === 0 ? (
          <div className='card text-center py-8'>
            <p className='text-slate-400 text-sm'>
              No habits match this filter
            </p>
          </div>
        ) : (
          sorted.map((habit, i) => (
            <ScoreCard
              key={habit.id}
              habit={habit}
              gradeData={grades[habit.id]}
              sparkline={sparklines[habit.id] || []}
              rank={i + 1}
            />
          ))
        )}
      </div>

      {/* Scoring explanation */}
      <div className='card bg-slate-900/50'>
        <p className='text-xs font-bold text-slate-400 mb-3'>
          How the score is calculated
        </p>
        <div className='space-y-2'>
          {[
            {
              icon: '📊',
              label: 'Completion Rate',
              weight: '50 pts',
              desc: 'How often you complete vs miss',
              color: 'text-green-400',
            },
            {
              icon: '🔥',
              label: 'Streak',
              weight: '25 pts',
              desc: 'Current streak normalized to 30 days',
              color: 'text-orange-400',
            },
            {
              icon: '📅',
              label: 'Consistency',
              weight: '25 pts',
              desc: 'Penalizes large gaps between completions',
              color: 'text-indigo-400',
            },
          ].map(item => (
            <div
              key={item.label}
              className='flex items-start gap-3'
            >
              <span className='text-base flex-shrink-0'>
                {item.icon}
              </span>
              <div className='flex-1 min-w-0'>
                <div className='flex items-center gap-2'>
                  <span className={`text-xs font-bold
                    ${item.color}`}>
                    {item.label}
                  </span>
                  <span className='text-xs text-slate-600'>
                    max {item.weight}
                  </span>
                </div>
                <p className='text-xs text-slate-500 mt-0.5'>
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}