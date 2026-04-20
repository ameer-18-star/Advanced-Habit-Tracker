import { useState, useEffect } from 'react'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'
import { getCompletionsInRange } from '../../db/completions.db'
import { getAllHabits } from '../../db/habits.db'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const TOOLTIP_STYLE = {
  backgroundColor: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f1f5f9',
}

function getDayColor(rate, isBest, isWorst) {
  if (isBest)  return '#22c55e'
  if (isWorst) return '#ef4444'
  if (rate >= 75) return '#4f46e5'
  if (rate >= 50) return '#6366f1'
  if (rate >= 25) return '#f59e0b'
  return '#64748b'
}

export default function BestWorstDays() {
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod]   = useState('month')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const now  = new Date()
        const to   = format(now, 'yyyy-MM-dd')
        const from =
          period === 'month'  ? format(subDays(now, 30),  'yyyy-MM-dd') :
          period === 'quarter'? format(subDays(now, 90),  'yyyy-MM-dd') :
          period === 'year'   ? format(subDays(now, 365), 'yyyy-MM-dd') :
          '2000-01-01'

        const [habits, completions] = await Promise.all([
          getAllHabits(),
          getCompletionsInRange(from, to),
        ])

        // Build per-day-of-week stats
        // dowStats[0..6] = { totalScheduled, totalCompleted, dates: Set }
        const dowStats = Array.from({ length: 7 }, () => ({
          totalCompleted: 0,
          totalScheduled: 0,
          dates: new Set(),
        }))

        // Get all days in range
        const fromDate = new Date(from + 'T00:00:00')
        const toDate   = new Date(to   + 'T00:00:00')
        const allDays  = eachDayOfInterval({
          start: fromDate,
          end:   toDate,
        })

        // Count how many times each DOW appeared in the range
        allDays.forEach(day => {
          const dow     = day.getDay()
          const dateStr = format(day, 'yyyy-MM-dd')
          dowStats[dow].dates.add(dateStr)
        })

        // Count completions and scheduled per DOW
        completions.forEach(c => {
          const dow = new Date(c.scheduled_date + 'T00:00:00').getDay()
          dowStats[dow].totalScheduled++
          if (c.status === 'completed') {
            dowStats[dow].totalCompleted++
          }
        })

        // Build chart data
        const chartData = DAY_NAMES.map((name, i) => {
          const s    = dowStats[i]
          const rate = s.totalScheduled > 0
            ? Math.round((s.totalCompleted / s.totalScheduled) * 100)
            : 0
          return {
            day:       name,
            rate,
            completed: s.totalCompleted,
            scheduled: s.totalScheduled,
            dayCount:  s.dates.size,
          }
        })

        setData(chartData)
      } catch (err) {
        console.error('BestWorstDays error:', err)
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
          <div className='text-4xl mb-3'>📅</div>
          <p className='text-slate-400'>Analyzing your days...</p>
        </div>
      </div>
    )
  }

  const validData = data.filter(d => d.scheduled > 0)

  if (validData.length === 0) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>📅</div>
        <p className='text-white font-bold mb-2'>Not enough data yet</p>
        <p className='text-slate-400 text-sm'>
          Complete habits for at least a few days to see your best and worst days
        </p>
      </div>
    )
  }

  const bestDay  = [...data].sort((a, b) => b.rate - a.rate)[0]
  const worstDay = [...data]
    .filter(d => d.scheduled > 0)
    .sort((a, b) => a.rate - b.rate)[0]

  const avgRate = validData.length > 0
    ? Math.round(
        validData.reduce((sum, d) => sum + d.rate, 0) / validData.length
      )
    : 0

  return (
    <div className='space-y-5'>

      {/* Period selector */}
      <div className='flex items-center justify-between flex-wrap gap-3'>
        <h2 className='font-bold text-white'>
          Best & Worst Days of the Week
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

      {/* Best / Worst / Avg summary cards */}
      <div className='grid grid-cols-3 gap-4'>
        <div className='card text-center bg-green-900/20
          border border-green-900/40'>
          <p className='text-3xl mb-1'>🏆</p>
          <p className='text-2xl font-black text-green-400'>
            {bestDay?.day}
          </p>
          <p className='text-lg font-bold text-white'>
            {bestDay?.rate}%
          </p>
          <p className='text-xs text-slate-400 mt-1'>Best Day</p>
        </div>

        <div className='card text-center'>
          <p className='text-3xl mb-1'>📊</p>
          <p className='text-2xl font-black text-indigo-400'>
            {avgRate}%
          </p>
          <p className='text-xs text-slate-400 mt-1'>
            Weekly Average
          </p>
          <p className='text-xs text-slate-500 mt-0.5'>
            across all days
          </p>
        </div>

        <div className='card text-center bg-red-900/20
          border border-red-900/40'>
          <p className='text-3xl mb-1'>💪</p>
          <p className='text-2xl font-black text-red-400'>
            {worstDay?.day}
          </p>
          <p className='text-lg font-bold text-white'>
            {worstDay?.rate}%
          </p>
          <p className='text-xs text-slate-400 mt-1'>Needs Work</p>
        </div>
      </div>

      {/* Bar chart */}
      <div className='card'>
        <h3 className='font-bold text-white mb-1'>
          Completion Rate by Day
        </h3>
        <p className='text-xs text-slate-500 mb-4'>
          Green = best day · Red = needs most improvement
        </p>
        <ResponsiveContainer width='100%' height={240}>
          <BarChart
            data={data}
            margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
          >
            <XAxis
              dataKey='day'
              tick={{ fill: '#94A3B8', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              domain={[0, 100]}
              tickFormatter={v => `${v}%`}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value, name, props) => [
                `${value}%`,
                'Completion Rate',
              ]}
              labelFormatter={label => `${label}day`}
            />
            <Bar
              dataKey='rate'
              radius={[6, 6, 0, 0]}
              name='Completion Rate'
            >
              {data.map((entry, i) => (
                <Cell
                  key={i}
                  fill={getDayColor(
                    entry.rate,
                    entry.day === bestDay?.day,
                    entry.day === worstDay?.day,
                  )}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Day breakdown table */}
      <div className='card'>
        <h3 className='font-bold text-white mb-4'>
          Day by Day Breakdown
        </h3>
        <div className='space-y-3'>
          {[...data]
            .sort((a, b) => b.rate - a.rate)
            .map((d, i) => {
              const isBest  = d.day === bestDay?.day
              const isWorst = d.day === worstDay?.day &&
                d.scheduled > 0

              return (
                <div key={d.day} className='space-y-1'>
                  <div className='flex items-center
                    justify-between'>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs w-4 text-slate-600
                        font-bold'>
                        {i + 1}
                      </span>
                      <span className={`text-sm font-bold w-8
                        ${isBest  ? 'text-green-400' :
                          isWorst ? 'text-red-400'   :
                          'text-white'
                        }`}>
                        {d.day}
                      </span>
                      {isBest && (
                        <span className='text-xs bg-green-900/40
                          text-green-400 px-2 py-0.5 rounded-full'>
                          🏆 Best
                        </span>
                      )}
                      {isWorst && (
                        <span className='text-xs bg-red-900/40
                          text-red-400 px-2 py-0.5 rounded-full'>
                          💪 Focus here
                        </span>
                      )}
                    </div>
                    <div className='flex items-center gap-3'>
                      <span className='text-xs text-slate-500'>
                        {d.completed}/{d.scheduled} done
                      </span>
                      <span className={`text-sm font-bold w-10
                        text-right
                        ${isBest  ? 'text-green-400' :
                          isWorst ? 'text-red-400'   :
                          'text-slate-300'
                        }`}>
                        {d.scheduled > 0 ? `${d.rate}%` : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className='h-1.5 bg-slate-800 rounded-full
                    overflow-hidden ml-6'>
                    <div
                      className='h-1.5 rounded-full transition-all
                        duration-700'
                      style={{
                        width: `${d.rate}%`,
                        backgroundColor: getDayColor(
                          d.rate, isBest, isWorst
                        ),
                      }}
                    />
                  </div>
                </div>
              )
            })}
        </div>
      </div>

      {/* Insight card */}
      {bestDay && worstDay && bestDay.day !== worstDay.day && (
        <div className='card bg-indigo-900/10 border
          border-indigo-900/30'>
          <p className='text-sm font-bold text-indigo-300 mb-2'>
            💡 Insight
          </p>
          <p className='text-sm text-slate-300'>
            You perform{' '}
            <span className='text-green-400 font-bold'>
              {bestDay.rate - worstDay.rate}% better
            </span>{' '}
            on {bestDay.day}s than on {worstDay.day}s.
            {worstDay.rate < 50 && (
              <span className='text-slate-400'>
                {' '}Consider scheduling fewer or easier habits
                on {worstDay.day}s.
              </span>
            )}
          </p>
        </div>
      )}

    </div>
  )
}