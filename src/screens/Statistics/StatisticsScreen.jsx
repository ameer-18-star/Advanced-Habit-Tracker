import CSVExport from './CSVExport'
import HabitScore from './HabitScore'
import BadgesScreen from '../Gamification/BadgesScreen'
import WeeklyLeaderboard from '../Gamification/WeeklyLeaderboard'
import DateRangePicker from '../../components/ui/DateRangePicker'
import CorrelationChart from './CorrelationChart'
import StreakCalendar from './StreakCalendar'
import TimeOfDayAnalysis from './TimeOfDayAnalysis'
import BestWorstDays from './BestWorstDays'
import { useState, useEffect } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
  AreaChart, Area,
} from 'recharts'
import { getCompletionsInRange } from '../../db/completions.db'
import { getAllHabits } from '../../db/habits.db'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import { SECTION_COLORS, SECTION_LABELS } from '../../utils/constants'
import YearHeatmap from './YearHeatmap'
import ReportCard from './ReportCard'
import IkigaiStats from './IkigaiStats'

const PERIODS = [
  { value: 'week',  label: 'Week'     },
  { value: 'month', label: 'Month'    },
  { value: 'year',  label: 'Year'     },
  { value: 'all',   label: 'All Time' },
]

const TABS = [
  { value: 'overview',     label: '📊 Overview'    },
  { value: 'ikigai',       label: '🌸 Ikigai'      },
  { value: 'heatmap',      label: '🗓️ Heatmap'     },
  { value: 'report-card',  label: '📋 Report Card' },
  { value: 'best-worst',   label: '📅 Best Days'   },
  { value: 'time-of-day',  label: '⏰ Time of Day' },
  { value: 'streak-cal',   label: '🔥 Streaks'     },
  { value: 'correlation',  label: '🔗 Correlations'},
  { value: 'habit-score',  label: '🏆 Scores'      },
  { value: 'badges',       label: '🎖️ Badges'      },
  { value: 'leaderboard',  label: '🏅 Leaderboard' },
  { value: 'csv-export',   label: '⬇️ Export'      },
]

const TOOLTIP_STYLE = {
  backgroundColor: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f1f5f9',
}

export default function StatisticsScreen() {
  const [period, setPeriod]       = useState('month')
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats]         = useState(null)
  const [loading, setLoading]     = useState(true)
  const [customFrom, setCustomFrom] = useState(null)
  const [customTo, setCustomTo]     = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const now = new Date()
        const from = customFrom ||
          (period === 'week'  ? format(subDays(now, 7),   'yyyy-MM-dd') :
           period === 'month' ? format(subDays(now, 30),  'yyyy-MM-dd') :
           period === 'year'  ? format(subDays(now, 365), 'yyyy-MM-dd') :
           '2000-01-01')

        const to = customTo || format(now, 'yyyy-MM-dd')

        const [habits, completions] = await Promise.all([
          getAllHabits(),
          getCompletionsInRange(from, to),
        ])

        const completed = completions.filter(c => c.status === 'completed')
        const rate = completions.length > 0
          ? Math.round((completed.length / completions.length) * 100)
          : 0

        const sectionData = Object.entries(SECTION_LABELS).map(
          ([key, label]) => {
            const sHabits    = habits.filter(h => h.section === key)
            const sCompleted = completed.filter(c =>
              sHabits.find(h => h.id === c.habit_id)
            )
            return {
              name:  label,
              value: sCompleted.length,
              color: SECTION_COLORS[key],
            }
          }
        ).filter(s => s.value > 0)

        const days = eachDayOfInterval({
          start: subDays(now, 13),
          end:   now,
        })

        const barData = days.map(d => {
          const dateStr = format(d, 'yyyy-MM-dd')
          const count   = completed.filter(
            c => c.scheduled_date === dateStr
          ).length
          return { date: format(d, 'MMM d'), count }
        })

        const trendData = days.map(d => {
          const dateStr = format(d, 'yyyy-MM-dd')
          const dayTotal = completions.filter(
            c => c.scheduled_date === dateStr
          ).length
          const dayDone = completed.filter(
            c => c.scheduled_date === dateStr
          ).length
          return {
            date: format(d, 'MMM d'),
            rate: dayTotal > 0
              ? Math.round((dayDone / dayTotal) * 100)
              : 0,
          }
        })

        const habitRanking = habits
          .map(h => {
            const hCompleted = completed.filter(
              c => c.habit_id === h.id
            ).length
            const hTotal = completions.filter(
              c => c.habit_id === h.id
            ).length
            return {
              name:      `${h.icon || '📌'} ${h.name}`,
              rate:      hTotal > 0
                ? Math.round((hCompleted / hTotal) * 100)
                : 0,
              completed: hCompleted,
            }
          })
          .filter(h => h.completed > 0)
          .sort((a, b) => b.rate - a.rate)
          .slice(0, 8)

        let bestStreak = 0
        if (completed.length > 0) {
          const dates = [...new Set(
            completed.map(c => c.scheduled_date)
          )].sort()
          let streak = 1
          for (let i = 1; i < dates.length; i++) {
            const diff =
              (new Date(dates[i]) - new Date(dates[i - 1])) / 86400000
            if (diff === 1) {
              streak++
              if (streak > bestStreak) bestStreak = streak
            } else {
              streak = 1
            }
          }
          if (bestStreak === 0 && dates.length > 0) bestStreak = 1
        }

        setStats({
          total: completed.length,
          rate,
          habitCount: habits.length,
          bestStreak,
          sectionData,
          barData,
          trendData,
          habitRanking,
        })
      } catch (err) {
        console.error('Stats error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [period, customFrom, customTo])

  if (loading) {
    return (
      <div className='flex items-center justify-center min-h-[60vh]'>
        <p className='text-slate-400'>Loading statistics...</p>
      </div>
    )
  }

  if (!stats) return null

  const kpis = [
    { label: 'Completions',     value: stats.total,            icon: '✅' },
    { label: 'Completion Rate', value: `${stats.rate}%`,       icon: '📊' },
    { label: 'Active Habits',   value: stats.habitCount,       icon: '🎯' },
    { label: 'Best Streak',     value: `${stats.bestStreak}d`, icon: '🔥' },
  ]

  return (
    <div className='space-y-6 w-full'>

      {/* Header */}
      <div className='flex items-center justify-between flex-wrap gap-3'>
        <h1 className='text-2xl font-bold text-white'>Statistics</h1>

        {/* Period selector + date range picker — overview tab */}
        {activeTab === 'overview' && (
          <div className='flex items-center gap-3 flex-wrap'>
            <div className='flex gap-2'>
              {PERIODS.map(p => (
                <button
                  key={p.value}
                  onClick={() => {
                    setPeriod(p.value)
                    setCustomFrom(null)
                    setCustomTo(null)
                  }}
                  className={`px-4 py-1.5 rounded-lg text-sm
                    font-medium transition-colors
                    ${period === p.value && !customFrom
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                    }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <DateRangePicker
              from={customFrom || format(
                subDays(new Date(),
                  period === 'week'  ? 7   :
                  period === 'month' ? 30  :
                  period === 'year'  ? 365 : 0
                ),
                'yyyy-MM-dd'
              )}
              to={customTo || format(new Date(), 'yyyy-MM-dd')}
              onChange={(f, t) => {
                setCustomFrom(f)
                setCustomTo(t)
                setPeriod(null)
              }}
            />
          </div>
        )}
      </div>

      {/* Tab switcher */}
      <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
        {TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors
              ${activeTab === tab.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          {/* KPI Cards */}
          <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
            {kpis.map(kpi => (
              <div key={kpi.label} className='card text-center'>
                <div className='text-3xl mb-2'>{kpi.icon}</div>
                <div className='text-2xl font-bold text-white mb-1'>
                  {kpi.value}
                </div>
                <div className='text-xs text-slate-400'>{kpi.label}</div>
              </div>
            ))}
          </div>

          {stats.total === 0 && (
            <div className='card text-center py-16'>
              <div className='text-5xl mb-4'>📊</div>
              <h2 className='text-xl font-bold text-white mb-2'>
                No data yet
              </h2>
              <p className='text-slate-400'>
                Start completing habits to see your statistics here
              </p>
            </div>
          )}

          {stats.total > 0 && (
            <>
              {/* Daily Completions Bar Chart */}
              <div className='card'>
                <h3 className='font-bold text-white mb-4'>
                  Daily Completions — Last 14 Days
                </h3>
                <ResponsiveContainer width='100%' height={220}>
                  <BarChart data={stats.barData}>
                    <XAxis
                      dataKey='date'
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar
                      dataKey='count'
                      fill='#4F46E5'
                      radius={[4, 4, 0, 0]}
                      name='Completions'
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Completion Rate Trend */}
              <div className='card'>
                <h3 className='font-bold text-white mb-4'>
                  Completion Rate Trend — Last 14 Days
                </h3>
                <ResponsiveContainer width='100%' height={220}>
                  <AreaChart data={stats.trendData}>
                    <defs>
                      <linearGradient
                        id='rateGradient'
                        x1='0' y1='0' x2='0' y2='1'>
                        <stop
                          offset='5%'
                          stopColor='#4F46E5'
                          stopOpacity={0.3}
                        />
                        <stop
                          offset='95%'
                          stopColor='#4F46E5'
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey='date'
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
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
                      formatter={v => [`${v}%`, 'Rate']}
                    />
                    <Area
                      type='monotone'
                      dataKey='rate'
                      stroke='#4F46E5'
                      strokeWidth={2}
                      fill='url(#rateGradient)'
                      name='Completion Rate'
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Two column charts */}
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>

                {stats.sectionData.length > 0 && (
                  <div className='card'>
                    <h3 className='font-bold text-white mb-4'>
                      Section Breakdown
                    </h3>
                    <ResponsiveContainer width='100%' height={220}>
                      <PieChart>
                        <Pie
                          data={stats.sectionData}
                          dataKey='value'
                          nameKey='name'
                          cx='50%'
                          cy='50%'
                          outerRadius={80}
                          innerRadius={40}
                        >
                          {stats.sectionData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Legend
                          formatter={v => (
                            <span style={{ color: '#94A3B8', fontSize: 12 }}>
                              {v}
                            </span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {stats.habitRanking.length > 0 && (
                  <div className='card'>
                    <h3 className='font-bold text-white mb-4'>
                      Top Habits by Completion Rate
                    </h3>
                    <div className='space-y-3'>
                      {stats.habitRanking.map((h, i) => (
                        <div key={i}>
                          <div className='flex items-center
                            justify-between mb-1'>
                            <span className='text-sm text-slate-300
                              truncate flex-1'>
                              {h.name}
                            </span>
                            <span className='text-sm font-bold
                              text-indigo-400 ml-2'>
                              {h.rate}%
                            </span>
                          </div>
                          <div className='h-1.5 bg-slate-800
                            rounded-full'>
                            <div
                              className='h-1.5 bg-indigo-500
                                rounded-full transition-all duration-500'
                              style={{ width: `${h.rate}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Ikigai Tab */}
      {activeTab === 'ikigai' && <IkigaiStats />}

      {/* Heatmap Tab */}
      {activeTab === 'heatmap' && (
        <YearHeatmap year={new Date().getFullYear()} />
      )}

      {/* Report Card Tab */}
      {activeTab === 'report-card' && (
        <ReportCard />
      )}

      {/* Best & Worst Days Tab */}
      {activeTab === 'best-worst' && (
        <BestWorstDays />
      )}

      {/* Time of Day Tab */}
      {activeTab === 'time-of-day' && (
        <TimeOfDayAnalysis />
      )}

      {/* Streak Calendar Tab */}
      {activeTab === 'streak-cal' && (
        <StreakCalendar />
      )}

      {/* Correlation Chart Tab */}
      {activeTab === 'correlation' && (
        <CorrelationChart />
      )}

      {/* Habit Score Tab */}
      {activeTab === 'habit-score' && (
        <HabitScore />
      )}

      {/* CSV Export Tab */}
      {activeTab === 'csv-export' && (
        <CSVExport />
      )}

      {/* Badges Tab */}
      {activeTab === 'badges' && (
        <BadgesScreen />
      )}

      {/* Leaderboard Tab */}
      {activeTab === 'leaderboard' && (
        <WeeklyLeaderboard />
      )}

    </div>
  )
}