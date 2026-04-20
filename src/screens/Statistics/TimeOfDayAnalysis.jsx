import { useState, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, Cell,
} from 'recharts'
import { getCompletionsInRange } from '../../db/completions.db'
import { getAllHabits } from '../../db/habits.db'
import { getTimeGroup } from '../../utils/timeGrouping'
import {
  TIME_GROUPS,
  TIME_GROUP_LABELS,
  TIME_GROUP_COLORS,
} from '../../utils/constants'

const TOOLTIP_STYLE = {
  backgroundColor: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f1f5f9',
}

const TIME_ORDER = [
  TIME_GROUPS.MORNING,
  TIME_GROUPS.AFTERNOON,
  TIME_GROUPS.EVENING,
  TIME_GROUPS.ANYTIME,
]

export default function TimeOfDayAnalysis() {
  const [data, setData]       = useState([])
  const [habits, setHabits]   = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod]   = useState('month')
  const [selected, setSelected] = useState(null)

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

        // Map habit id to habit
        const habitMap = {}
        habitList.forEach(h => { habitMap[h.id] = h })

        // Group completions by time group
        const groupStats = {}
        TIME_ORDER.forEach(g => {
          groupStats[g] = {
            completed:  0,
            scheduled:  0,
            skipped:    0,
            habits:     new Set(),
          }
        })

        completions.forEach(c => {
          const habit = habitMap[c.habit_id]
          if (!habit) return
          const group = getTimeGroup(habit)
          if (!groupStats[group]) return

          groupStats[group].scheduled++
          groupStats[group].habits.add(habit.id)

          if (c.status === 'completed') groupStats[group].completed++
          if (c.status === 'skipped')   groupStats[group].skipped++
        })

        // Build chart data
        const chartData = TIME_ORDER.map(group => {
          const s    = groupStats[group]
          const active = s.scheduled - s.skipped
          const rate = active > 0
            ? Math.round((s.completed / active) * 100)
            : 0

          return {
            group,
            label:     TIME_GROUP_LABELS[group],
            color:     TIME_GROUP_COLORS[group],
            rate,
            completed: s.completed,
            scheduled: s.scheduled,
            skipped:   s.skipped,
            habitCount: s.habits.size,
          }
        })

        // Per-habit breakdown grouped by time
        const habitBreakdown = {}
        TIME_ORDER.forEach(g => { habitBreakdown[g] = [] })

        habitList.forEach(habit => {
          const group       = getTimeGroup(habit)
          const hCompletions = completions.filter(
            c => c.habit_id === habit.id
          )
          const hCompleted  = hCompletions.filter(
            c => c.status === 'completed'
          ).length
          const hSkipped    = hCompletions.filter(
            c => c.status === 'skipped'
          ).length
          const hActive     = hCompletions.length - hSkipped
          const hRate       = hActive > 0
            ? Math.round((hCompleted / hActive) * 100)
            : 0

          if (hCompletions.length > 0) {
            habitBreakdown[group].push({
              id:        habit.id,
              name:      habit.name,
              icon:      habit.icon || '📌',
              rate:      hRate,
              completed: hCompleted,
              total:     hCompletions.length,
            })
          }
        })

        // Sort each group by rate desc
        TIME_ORDER.forEach(g => {
          habitBreakdown[g].sort((a, b) => b.rate - a.rate)
        })

        setData(chartData)
        setHabits(habitBreakdown)
        setSelected(null)
      } catch (err) {
        console.error('TimeOfDay error:', err)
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
          <div className='text-4xl mb-3'>⏰</div>
          <p className='text-slate-400'>Analyzing your schedule...</p>
        </div>
      </div>
    )
  }

  const validData = data.filter(d => d.scheduled > 0)

  if (validData.length === 0) {
    return (
      <div className='card text-center py-16'>
        <div className='text-5xl mb-4'>⏰</div>
        <p className='text-white font-bold mb-2'>Not enough data yet</p>
        <p className='text-slate-400 text-sm'>
          Complete habits for a few days to see your time of day patterns
        </p>
      </div>
    )
  }

  const bestGroup = [...validData].sort((a, b) => b.rate - a.rate)[0]

  // Radar chart data
  const radarData = data.map(d => ({
    subject: d.label.split(' ')[1], // strip emoji
    rate:    d.rate,
    fullMark: 100,
  }))

  const selectedData = selected
    ? data.find(d => d.group === selected)
    : null

  return (
    <div className='space-y-5'>

      {/* Header + period */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>
        <h2 className='font-bold text-white'>
          Time of Day Analysis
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

      {/* Best time insight */}
      {bestGroup && (
        <div className='card border'
          style={{
            borderColor: bestGroup.color + '40',
            backgroundColor: bestGroup.color + '10',
          }}>
          <div className='flex items-center gap-3'>
            <span className='text-3xl'>
              {bestGroup.label.split(' ')[0]}
            </span>
            <div>
              <p className='font-bold text-white'>
                You are most consistent in the{' '}
                <span style={{ color: bestGroup.color }}>
                  {bestGroup.label.split(' ')[1]}
                </span>
              </p>
              <p className='text-sm text-slate-400 mt-0.5'>
                {bestGroup.rate}% completion rate ·{' '}
                {bestGroup.habitCount} habits ·{' '}
                {bestGroup.completed} completions
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Two column — bar chart + radar */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>

        {/* Bar chart */}
        <div className='card'>
          <h3 className='font-bold text-white mb-4'>
            Completion Rate by Time
          </h3>
          <ResponsiveContainer width='100%' height={220}>
            <BarChart
              data={data}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <XAxis
                dataKey='label'
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => v.split(' ')[1]}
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
                formatter={v => [`${v}%`, 'Completion Rate']}
              />
              <Bar
                dataKey='rate'
                radius={[6, 6, 0, 0]}
                onClick={d => setSelected(
                  selected === d.group ? null : d.group
                )}
                cursor='pointer'
              >
                {data.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.color}
                    opacity={
                      selected && selected !== entry.group
                        ? 0.3
                        : 1
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart */}
        <div className='card'>
          <h3 className='font-bold text-white mb-4'>
            Performance Radar
          </h3>
          <ResponsiveContainer width='100%' height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke='#334155' />
              <PolarAngleAxis
                dataKey='subject'
                tick={{ fill: '#94A3B8', fontSize: 11 }}
              />
              <Radar
                name='Completion Rate'
                dataKey='rate'
                stroke='#4f46e5'
                fill='#4f46e5'
                fillOpacity={0.3}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={v => [`${v}%`, 'Rate']}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary cards */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
        {data.map(d => (
          <button
            key={d.group}
            onClick={() => setSelected(
              selected === d.group ? null : d.group
            )}
            className={`rounded-2xl p-4 text-left border-2
              transition-all
              ${selected === d.group
                ? 'scale-105'
                : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
              }`}
            style={selected === d.group ? {
              borderColor: d.color,
              backgroundColor: d.color + '15',
            } : {}}
          >
            <p className='text-2xl mb-1'>
              {d.label.split(' ')[0]}
            </p>
            <p className='font-bold text-white text-sm'>
              {d.label.split(' ')[1]}
            </p>
            <p
              className='text-2xl font-black mt-1'
              style={{ color: d.color }}
            >
              {d.scheduled > 0 ? `${d.rate}%` : '—'}
            </p>
            <p className='text-xs text-slate-500 mt-1'>
              {d.habitCount} habits
            </p>
          </button>
        ))}
      </div>

      {/* Selected group habit breakdown */}
      {selected && habits[selected] && (
        <div className='card animate-fade-in-up'>
          <h3 className='font-bold text-white mb-4 flex
            items-center gap-2'>
            <span>
              {TIME_GROUP_LABELS[selected]}
            </span>
            <span className='text-xs text-slate-400
              font-normal'>
              — habit breakdown
            </span>
          </h3>

          {habits[selected].length === 0 ? (
            <p className='text-slate-500 text-sm'>
              No habits tracked in this time slot yet
            </p>
          ) : (
            <div className='space-y-3'>
              {habits[selected].map(h => (
                <div key={h.id}>
                  <div className='flex items-center
                    justify-between mb-1'>
                    <span className='text-sm text-slate-300
                      flex items-center gap-1.5'>
                      <span>{h.icon}</span>
                      <span className='truncate max-w-[180px]'>
                        {h.name}
                      </span>
                    </span>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs text-slate-500'>
                        {h.completed}/{h.total}
                      </span>
                      <span
                        className='text-sm font-bold'
                        style={{
                          color: TIME_GROUP_COLORS[selected],
                        }}
                      >
                        {h.rate}%
                      </span>
                    </div>
                  </div>
                  <div className='h-1.5 bg-slate-800
                    rounded-full overflow-hidden'>
                    <div
                      className='h-1.5 rounded-full
                        transition-all duration-500'
                      style={{
                        width: `${h.rate}%`,
                        backgroundColor: TIME_GROUP_COLORS[selected],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  )
}