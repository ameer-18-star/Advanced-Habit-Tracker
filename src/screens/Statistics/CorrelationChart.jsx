import { useState, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { SECTION_COLORS } from '../../utils/constants'

function calcCorrelations(habits, completionsByDate) {
  const dates = Object.keys(completionsByDate)
  if (dates.length === 0) return []

  const pairs = []

  for (let i = 0; i < habits.length; i++) {
    for (let j = i + 1; j < habits.length; j++) {
      const a = habits[i]
      const b = habits[j]

      let bothDone  = 0
      let aDone     = 0
      let bDone     = 0
      let total     = 0

      dates.forEach(date => {
        const dayMap   = completionsByDate[date]
        const aStatus  = dayMap[a.id]?.status
        const bStatus  = dayMap[b.id]?.status

        // Only count days where both habits were scheduled
        if (aStatus && bStatus) {
          total++
          if (aStatus === 'completed') aDone++
          if (bStatus === 'completed') bDone++
          if (
            aStatus === 'completed' &&
            bStatus === 'completed'
          ) bothDone++
        }
      })

      if (total < 5) continue // not enough data

      // Correlation: how often both done / how often either done
      const eitherDone = aDone + bDone - bothDone
      const correlation = eitherDone > 0
        ? Math.round((bothDone / eitherDone) * 100)
        : 0

      // When A is done, how often is B done
      const aLeadsB = aDone > 0
        ? Math.round((bothDone / aDone) * 100)
        : 0

      // When B is done, how often is A done
      const bLeadsA = bDone > 0
        ? Math.round((bothDone / bDone) * 100)
        : 0

      pairs.push({
        a,
        b,
        bothDone,
        aDone,
        bDone,
        total,
        correlation,
        aLeadsB,
        bLeadsA,
      })
    }
  }

  return pairs.sort((x, y) => y.correlation - x.correlation)
}

function CorrelationBadge({ value }) {
  const color =
    value >= 80 ? 'text-green-400  bg-green-900/30'  :
    value >= 60 ? 'text-indigo-400 bg-indigo-900/30' :
    value >= 40 ? 'text-yellow-400 bg-yellow-900/30' :
    value >= 20 ? 'text-orange-400 bg-orange-900/30' :
                  'text-red-400    bg-red-900/30'

  return (
    <span className={`text-xs font-bold px-2 py-0.5
      rounded-full ${color}`}>
      {value}%
    </span>
  )
}

function MatrixCell({ value, habitA, habitB, onClick }) {
  if (habitA.id === habitB.id) {
    return (
      <div className='w-8 h-8 rounded-md bg-slate-700
        flex items-center justify-center'>
        <span className='text-slate-500 text-xs'>—</span>
      </div>
    )
  }

  const bg =
    value === null ? '#1e293b' :
    value >= 80    ? '#15803d' :
    value >= 60    ? '#1d4ed8' :
    value >= 40    ? '#92400e' :
    value >= 20    ? '#7c2d12' :
                     '#1e293b'

  return (
    <div
      onClick={() => value !== null && onClick(habitA, habitB)}
      title={
        value !== null
          ? `${habitA.name} + ${habitB.name}: ${value}%`
          : 'No data'
      }
      className={`w-8 h-8 rounded-md flex items-center
        justify-center transition-all hover:scale-125
        hover:z-10 relative
        ${value !== null
          ? 'cursor-pointer hover:ring-2 hover:ring-white'
          : 'cursor-default opacity-30'
        }`}
      style={{ backgroundColor: bg }}
    >
      {value !== null && value >= 60 && (
        <span className='text-white text-xs font-bold'>
          {value}
        </span>
      )}
    </div>
  )
}

export default function CorrelationChart() {
  const [habits, setHabits]           = useState([])
  const [pairs, setPairs]             = useState([])
  const [matrix, setMatrix]           = useState({})
  const [loading, setLoading]         = useState(true)
  const [period, setPeriod]           = useState('month')
  const [selectedPair, setSelectedPair] = useState(null)
  const [view, setView]               = useState('list')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const now  = new Date()
        const to   = format(now, 'yyyy-MM-dd')
        const from =
          period === 'month'   ? format(subDays(now, 30),  'yyyy-MM-dd') :
          period === 'quarter' ? format(subDays(now, 90),  'yyyy-MM-dd') :
          period === 'year'    ? format(subDays(now, 365), 'yyyy-MM-dd') :
          '2000-01-01'

        const [habitList, completions] = await Promise.all([
          getAllHabits(),
          getCompletionsInRange(from, to),
        ])

        // Build completionsByDate map
        const byDate = {}
        completions.forEach(c => {
          if (!byDate[c.scheduled_date]) {
            byDate[c.scheduled_date] = {}
          }
          byDate[c.scheduled_date][c.habit_id] = c
        })

        const correlationPairs = calcCorrelations(habitList, byDate)

        // Build matrix lookup
        const matrixMap = {}
        correlationPairs.forEach(p => {
          const key1 = `${p.a.id}-${p.b.id}`
          const key2 = `${p.b.id}-${p.a.id}`
          matrixMap[key1] = p.correlation
          matrixMap[key2] = p.correlation
        })

        setHabits(habitList)
        setPairs(correlationPairs)
        setMatrix(matrixMap)
        setSelectedPair(null)
      } catch (err) {
        console.error('Correlation error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [period])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-16'>
        <div className='text-center'>
          <div className='text-4xl mb-3'>🔗</div>
          <p className='text-slate-400'>
            Analyzing habit correlations...
          </p>
        </div>
      </div>
    )
  }

  if (habits.length < 2) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>🔗</div>
        <p className='text-white font-bold mb-2'>
          Need at least 2 habits
        </p>
        <p className='text-slate-400 text-sm'>
          Add more habits and complete them to see correlations
        </p>
      </div>
    )
  }

  if (pairs.length === 0) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>🔗</div>
        <p className='text-white font-bold mb-2'>
          Not enough shared data yet
        </p>
        <p className='text-slate-400 text-sm'>
          Complete multiple habits on the same days to
          discover correlations
        </p>
      </div>
    )
  }

  const topPairs   = pairs.slice(0, 10)
  const strongPairs = pairs.filter(p => p.correlation >= 60)

  return (
    <div className='space-y-5'>

      {/* Header */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>
        <h2 className='font-bold text-white'>
          Habit Correlations
        </h2>
        <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
          {[
            { value: 'month',   label: '30 Days'  },
            { value: 'quarter', label: '90 Days'  },
            { value: 'year',    label: '1 Year'   },
            { value: 'all',     label: 'All Time' },
          ].map(p => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${period === p.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Strong pairs summary */}
      {strongPairs.length > 0 && (
        <div className='card bg-indigo-900/10
          border border-indigo-900/30'>
          <p className='text-sm font-bold text-indigo-300 mb-3'>
            🔗 Strong Habit Pairs
          </p>
          <div className='space-y-2'>
            {strongPairs.slice(0, 3).map((p, i) => (
              <div
                key={i}
                className='flex items-center gap-2
                  flex-wrap'
              >
                <span className='text-sm'>
                  {p.a.icon} {p.a.name}
                </span>
                <span className='text-slate-500 text-xs'>
                  +
                </span>
                <span className='text-sm'>
                  {p.b.icon} {p.b.name}
                </span>
                <span className='text-xs text-slate-400'>
                  go together
                </span>
                <CorrelationBadge value={p.correlation} />
                <span className='text-xs text-slate-500'>
                  of the time
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* View toggle */}
      <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
        {[
          { value: 'list',   label: '📋 List View'   },
          { value: 'matrix', label: '🔲 Matrix View' },
        ].map(v => (
          <button
            key={v.value}
            onClick={() => setView(v.value)}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors
              ${view === v.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* List View */}
      {view === 'list' && (
        <div className='space-y-3'>
          {topPairs.map((p, i) => (
            <div
              key={i}
              onClick={() => setSelectedPair(
                selectedPair?.a.id === p.a.id &&
                selectedPair?.b.id === p.b.id
                  ? null : p
              )}
              className='card cursor-pointer hover:border-slate-600
                transition-all'
            >
              {/* Pair header */}
              <div className='flex items-center
                justify-between gap-3'>
                <div className='flex items-center gap-3 flex-1
                  min-w-0'>
                  <span className='text-2xl font-black
                    text-slate-600'>
                    #{i + 1}
                  </span>
                  <div className='flex items-center gap-2
                    flex-wrap flex-1 min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <div
                        className='w-2 h-2 rounded-full'
                        style={{
                          backgroundColor:
                            SECTION_COLORS[p.a.section]
                        }}
                      />
                      <span className='text-sm text-white
                        truncate'>
                        {p.a.icon} {p.a.name}
                      </span>
                    </div>
                    <span className='text-slate-500 text-sm
                      font-bold'>
                      ↔
                    </span>
                    <div className='flex items-center gap-1.5'>
                      <div
                        className='w-2 h-2 rounded-full'
                        style={{
                          backgroundColor:
                            SECTION_COLORS[p.b.section]
                        }}
                      />
                      <span className='text-sm text-white
                        truncate'>
                        {p.b.icon} {p.b.name}
                      </span>
                    </div>
                  </div>
                </div>

                <div className='flex items-center gap-2
                  flex-shrink-0'>
                  <CorrelationBadge value={p.correlation} />
                  <span className='text-slate-600 text-sm'>
                    {selectedPair?.a.id === p.a.id ? '▲' : '▼'}
                  </span>
                </div>
              </div>

              {/* Expanded detail */}
              {selectedPair?.a.id === p.a.id &&
               selectedPair?.b.id === p.b.id && (
                <div className='mt-4 pt-4 border-t
                  border-slate-800 space-y-3
                  animate-fade-in-up'>

                  {/* Stats grid */}
                  <div className='grid grid-cols-3 gap-3'>
                    <div className='bg-slate-800 rounded-xl
                      p-3 text-center'>
                      <p className='text-xl font-black
                        text-green-400'>
                        {p.bothDone}
                      </p>
                      <p className='text-xs text-slate-400
                        mt-0.5'>
                        Done Together
                      </p>
                    </div>
                    <div className='bg-slate-800 rounded-xl
                      p-3 text-center'>
                      <p className='text-xl font-black
                        text-indigo-400'>
                        {p.total}
                      </p>
                      <p className='text-xs text-slate-400
                        mt-0.5'>
                        Shared Days
                      </p>
                    </div>
                    <div className='bg-slate-800 rounded-xl
                      p-3 text-center'>
                      <p className='text-xl font-black
                        text-white'>
                        {p.correlation}%
                      </p>
                      <p className='text-xs text-slate-400
                        mt-0.5'>
                        Together Rate
                      </p>
                    </div>
                  </div>

                  {/* Direction stats */}
                  <div className='space-y-2'>
                    <div className='flex items-center
                      justify-between text-sm'>
                      <span className='text-slate-400'>
                        When you do{' '}
                        <span className='text-white'>
                          {p.a.icon} {p.a.name}
                        </span>
                      </span>
                      <span className='text-green-400
                        font-bold'>
                        {p.aLeadsB}% also do {p.b.icon}
                      </span>
                    </div>
                    <div className='h-1.5 bg-slate-800
                      rounded-full overflow-hidden'>
                      <div
                        className='h-1.5 bg-green-500
                          rounded-full'
                        style={{ width: `${p.aLeadsB}%` }}
                      />
                    </div>

                    <div className='flex items-center
                      justify-between text-sm mt-2'>
                      <span className='text-slate-400'>
                        When you do{' '}
                        <span className='text-white'>
                          {p.b.icon} {p.b.name}
                        </span>
                      </span>
                      <span className='text-indigo-400
                        font-bold'>
                        {p.bLeadsA}% also do {p.a.icon}
                      </span>
                    </div>
                    <div className='h-1.5 bg-slate-800
                      rounded-full overflow-hidden'>
                      <div
                        className='h-1.5 bg-indigo-500
                          rounded-full'
                        style={{ width: `${p.bLeadsA}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Matrix View */}
      {view === 'matrix' && (
        <div className='card overflow-x-auto'>
          <h3 className='font-bold text-white mb-4'>
            Correlation Matrix
          </h3>
          <p className='text-xs text-slate-500 mb-4'>
            Darker = stronger correlation.
            Click any cell to see details.
          </p>

          <div className='inline-block min-w-full'>
            {/* Column headers */}
            <div className='flex items-end gap-1 mb-1 ml-28'>
              {habits.map(h => (
                <div
                  key={h.id}
                  className='w-8 flex-shrink-0'
                  title={h.name}
                >
                  <p className='text-xs text-slate-400
                    writing-mode-vertical transform
                    -rotate-45 origin-bottom-left
                    truncate w-16 h-6 overflow-hidden'>
                    {h.icon}
                  </p>
                </div>
              ))}
            </div>

            {/* Rows */}
            {habits.map(habitA => (
              <div
                key={habitA.id}
                className='flex items-center gap-1 mb-1'
              >
                {/* Row label */}
                <div className='w-28 flex-shrink-0 flex
                  items-center gap-1.5'>
                  <span className='text-sm'>
                    {habitA.icon}
                  </span>
                  <span className='text-xs text-slate-400
                    truncate'>
                    {habitA.name}
                  </span>
                </div>

                {/* Cells */}
                {habits.map(habitB => {
                  const key   = `${habitA.id}-${habitB.id}`
                  const value = habitA.id === habitB.id
                    ? null
                    : (matrix[key] ?? null)

                  return (
                    <MatrixCell
                      key={habitB.id}
                      value={value}
                      habitA={habitA}
                      habitB={habitB}
                      onClick={(a, b) => {
                        const pair = pairs.find(
                          p =>
                            (p.a.id === a.id &&
                             p.b.id === b.id) ||
                            (p.a.id === b.id &&
                             p.b.id === a.id)
                        )
                        if (pair) {
                          setSelectedPair(pair)
                          setView('list')
                        }
                      }}
                    />
                  )
                })}
              </div>
            ))}
          </div>

          {/* Matrix legend */}
          <div className='flex items-center gap-3 mt-4
            pt-3 border-t border-slate-800 flex-wrap'>
            {[
              { color: '#1e293b', label: 'No data' },
              { color: '#7c2d12', label: '1–19%'   },
              { color: '#92400e', label: '20–39%'  },
              { color: '#1d4ed8', label: '40–59%'  },
              { color: '#15803d', label: '60–79%'  },
              { color: '#166534', label: '80%+'    },
            ].map(l => (
              <div key={l.label}
                className='flex items-center gap-1.5'>
                <div
                  className='w-3 h-3 rounded-sm'
                  style={{ backgroundColor: l.color }}
                />
                <span className='text-xs text-slate-400'>
                  {l.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Explanation */}
      <div className='card bg-slate-900/50'>
        <p className='text-xs font-bold text-slate-400 mb-2'>
          How correlations are calculated
        </p>
        <p className='text-xs text-slate-500'>
          A correlation measures how often two habits are
          completed on the same day relative to how often
          either is completed. Only days where both habits
          were scheduled are counted. Pairs need at least
          5 shared days to appear.
        </p>
      </div>

    </div>
  )
}