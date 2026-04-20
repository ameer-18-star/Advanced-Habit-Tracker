import { useState, useEffect } from 'react'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsForHabit } from '../../db/completions.db'
import { calcHabitGrade } from '../../utils/habitScore'
import { SECTION_LABELS, SECTION_COLORS } from '../../utils/constants'
import { getSectionColor } from '../../utils/getSectionColors'
import { useAppStore } from '../../store/index'

function TrendArrow({ trend }) {
  if (trend === 'up')   return <span className='text-green-400 text-lg'>↑</span>
  if (trend === 'down') return <span className='text-red-400 text-lg'>↓</span>
  return <span className='text-slate-500 text-lg'>→</span>
}

function GradeCard({ habit, gradeData }) {
  const [expanded, setExpanded] = useState(false)
  const settings     = useAppStore(s => s.settings)
  const sectionColor = getSectionColor(settings, habit.section)

  return (
    <div
      className={`rounded-2xl border border-slate-800
        overflow-hidden transition-all duration-200
        hover:border-slate-700 cursor-pointer
        ${gradeData.bg}`}
      onClick={() => setExpanded(e => !e)}
    >
      {/* Main row */}
      <div className='flex items-center gap-4 p-4'>

        {/* Grade badge */}
        <div className={`w-14 h-14 rounded-2xl flex items-center
          justify-center flex-shrink-0 bg-slate-900/60`}>
          <span className={`text-2xl font-black ${gradeData.color}`}>
            {gradeData.grade}
          </span>
        </div>

        {/* Habit info */}
        <div className='flex-1 min-w-0'>
          <div className='flex items-center gap-2'>
            <span className='text-lg'>{habit.icon || '📌'}</span>
            <p className='font-bold text-white text-sm truncate'>
              {habit.name}
            </p>
          </div>
          <div className='flex items-center gap-2 mt-1'>
            <div
              className='w-1.5 h-1.5 rounded-full flex-shrink-0'
              style={{ backgroundColor: sectionColor }}
            />
            <span className='text-xs text-slate-400'>
              {SECTION_LABELS[habit.section]}
            </span>
            <span className='text-slate-700'>·</span>
            <span className='text-xs text-slate-400'>
              Score: {gradeData.score}/100
            </span>
          </div>
        </div>

        {/* Right side */}
        <div className='flex items-center gap-3 flex-shrink-0'>
          <TrendArrow trend={gradeData.trend} />
          <div className='text-right'>
            <p className='text-xs text-slate-400'>
              {gradeData.details.rate}% rate
            </p>
            <p className='text-xs text-orange-400'>
              🔥 {gradeData.details.streak}
            </p>
          </div>
          <span className='text-slate-600 text-sm'>
            {expanded ? '▲' : '▼'}
          </span>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className='border-t border-slate-800/60 px-4 pb-4
          pt-3 animate-fade-in-up'>
          <div className='grid grid-cols-3 gap-3'>

            <div className='bg-slate-900/60 rounded-xl p-3
              text-center'>
              <p className={`text-2xl font-black ${gradeData.color}`}>
                {gradeData.details.rate}%
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Completion Rate
              </p>
            </div>

            <div className='bg-slate-900/60 rounded-xl p-3
              text-center'>
              <p className='text-2xl font-black text-orange-400'>
                {gradeData.details.streak}
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Current Streak
              </p>
            </div>

            <div className='bg-slate-900/60 rounded-xl p-3
              text-center'>
              <p className='text-2xl font-black text-indigo-400'>
                {gradeData.details.consistency}%
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Consistency
              </p>
            </div>

          </div>

          {/* Score bar */}
          <div className='mt-3'>
            <div className='flex justify-between text-xs
              text-slate-500 mb-1'>
              <span>Overall Score</span>
              <span>{gradeData.score}/100</span>
            </div>
            <div className='h-2 bg-slate-800 rounded-full
              overflow-hidden'>
              <div
                className={`h-2 rounded-full transition-all
                  duration-700
                  ${gradeData.score >= 80 ? 'bg-green-500'  :
                    gradeData.score >= 60 ? 'bg-indigo-500' :
                    gradeData.score >= 40 ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}
                style={{ width: `${gradeData.score}%` }}
              />
            </div>
          </div>

          {/* Completion counts */}
          <div className='flex gap-4 mt-3 text-xs text-slate-400'>
            <span>✅ {gradeData.details.completed} completed</span>
            <span>⟳ {gradeData.details.skipped} skipped</span>
            <span>
              ✗ {
                gradeData.details.total -
                gradeData.details.completed -
                gradeData.details.skipped
              } missed
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

const SORT_OPTIONS = [
  { value: 'grade',   label: 'Grade'    },
  { value: 'rate',    label: 'Rate'     },
  { value: 'streak',  label: 'Streak'   },
  { value: 'name',    label: 'Name'     },
]

const FILTER_OPTIONS = [
  { value: 'all',  label: 'All'      },
  { value: 'good', label: 'A & B'    },
  { value: 'mid',  label: 'C'        },
  { value: 'poor', label: 'D & F'    },
]

export default function ReportCard() {
  const [habits, setHabits]         = useState([])
  const [grades, setGrades]         = useState({})
  const [loading, setLoading]       = useState(true)
  const [sortBy, setSortBy]         = useState('grade')
  const [filter, setFilter]         = useState('all')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const habitList = await getAllHabits()

        const gradeMap = {}
        await Promise.all(
          habitList.map(async habit => {
            const completions = await getCompletionsForHabit(habit.id)
            gradeMap[habit.id] = calcHabitGrade(habit, completions)
          })
        )

        setHabits(habitList)
        setGrades(gradeMap)
      } catch (err) {
        console.error('Report card error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Summary stats
  const gradeCounts = { A: 0, B: 0, C: 0, D: 0, F: 0 }
  Object.values(grades).forEach(g => {
    if (g.grade.startsWith('A'))      gradeCounts.A++
    else if (g.grade.startsWith('B')) gradeCounts.B++
    else if (g.grade.startsWith('C')) gradeCounts.C++
    else if (g.grade.startsWith('D')) gradeCounts.D++
    else if (g.grade === 'F')         gradeCounts.F++
  })

  // Filter
  const filtered = habits.filter(h => {
    const g = grades[h.id]
    if (!g) return false
    if (filter === 'good') return g.grade.startsWith('A') || g.grade.startsWith('B')
    if (filter === 'mid')  return g.grade.startsWith('C')
    if (filter === 'poor') return g.grade.startsWith('D') || g.grade === 'F'
    return true
  })

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    const ga = grades[a.id]
    const gb = grades[b.id]
    if (!ga || !gb) return 0
    if (sortBy === 'grade')  return gb.score - ga.score
    if (sortBy === 'rate')   return gb.details.rate - ga.details.rate
    if (sortBy === 'streak') return gb.details.streak - ga.details.streak
    if (sortBy === 'name')   return a.name.localeCompare(b.name)
    return 0
  })

  if (loading) {
    return (
      <div className='flex items-center justify-center py-16'>
        <div className='text-center'>
          <div className='text-4xl mb-3'>📊</div>
          <p className='text-slate-400'>Calculating grades...</p>
        </div>
      </div>
    )
  }

  if (habits.length === 0) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>📋</div>
        <p className='text-slate-400'>No habits to grade yet</p>
      </div>
    )
  }

  return (
    <div className='space-y-5'>

      {/* Summary row */}
      <div className='grid grid-cols-5 gap-2'>
        {[
          { letter: 'A', count: gradeCounts.A, color: 'text-green-400',  bg: 'bg-green-900/20'  },
          { letter: 'B', count: gradeCounts.B, color: 'text-indigo-400', bg: 'bg-indigo-900/20' },
          { letter: 'C', count: gradeCounts.C, color: 'text-yellow-400', bg: 'bg-yellow-900/20' },
          { letter: 'D', count: gradeCounts.D, color: 'text-orange-400', bg: 'bg-orange-900/20' },
          { letter: 'F', count: gradeCounts.F, color: 'text-red-400',    bg: 'bg-red-900/20'    },
        ].map(({ letter, count, color, bg }) => (
          <div
            key={letter}
            className={`rounded-2xl p-3 text-center ${bg}
              border border-slate-800`}
          >
            <p className={`text-2xl font-black ${color}`}>
              {letter}
            </p>
            <p className='text-lg font-bold text-white'>
              {count}
            </p>
            <p className='text-xs text-slate-500'>habits</p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>

        {/* Filter */}
        <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
          {FILTER_OPTIONS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${filter === f.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className='flex items-center gap-2'>
          <span className='text-xs text-slate-500'>Sort:</span>
          <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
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
      </div>

      {/* Grade cards */}
      <div className='space-y-3'>
        {sorted.length === 0 ? (
          <div className='card text-center py-8'>
            <p className='text-slate-400 text-sm'>
              No habits match this filter
            </p>
          </div>
        ) : (
          sorted.map(habit => (
            <GradeCard
              key={habit.id}
              habit={habit}
              gradeData={grades[habit.id]}
            />
          ))
        )}
      </div>

      {/* Grading key */}
      <div className='card'>
        <p className='text-xs font-bold text-slate-400 mb-3'>
          How grades are calculated
        </p>
        <div className='space-y-1.5 text-xs text-slate-500'>
          <p>📈 <span className='text-slate-400'>Completion Rate</span> — 50% weight. How often you complete vs miss.</p>
          <p>🔥 <span className='text-slate-400'>Streak</span> — 25% weight. Current streak normalized to 30 days.</p>
          <p>📅 <span className='text-slate-400'>Consistency</span> — 25% weight. Penalizes large gaps between completions.</p>
          <p>↑↓ <span className='text-slate-400'>Trend</span> — last 7 days vs previous 7 days.</p>
        </div>
      </div>

    </div>
  )
}