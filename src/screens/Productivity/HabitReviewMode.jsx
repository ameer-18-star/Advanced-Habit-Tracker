import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { saveJournalEntry } from '../../db/journal.db'
import {
  format,
  startOfWeek,
  endOfWeek,
  subWeeks,
} from 'date-fns'

const EFFORT_OPTIONS = [
  { value: 1, emoji: '😞', label: 'Poor'     },
  { value: 2, emoji: '😐', label: 'Fair'     },
  { value: 3, emoji: '🙂', label: 'Good'     },
  { value: 4, emoji: '😄', label: 'Great'    },
  { value: 5, emoji: '🔥', label: 'Excellent'},
]

function ProgressBar({ current, total }) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0
  return (
    <div className='space-y-1'>
      <div className='flex justify-between text-xs text-slate-400'>
        <span>Habit {current} of {total}</span>
        <span>{pct}%</span>
      </div>
      <div className='h-1.5 bg-slate-800 rounded-full overflow-hidden'>
        <div
          className='h-full rounded-full transition-all duration-500'
          style={{ width: `${pct}%`, backgroundColor: '#6366f1' }}
        />
      </div>
    </div>
  )
}

export default function HabitReviewMode() {
  const { settings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [habits,    setHabits]    = useState([])
  const [weekStats, setWeekStats] = useState({})
  const [step,      setStep]      = useState(0)
  const [reviews,   setReviews]   = useState({})
  const [effort,    setEffort]    = useState(null)
  const [note,      setNote]      = useState('')
  const [done,      setDone]      = useState(false)
  const [loading,   setLoading]   = useState(true)

  const reviewHabits  = habits.filter(h => !h.is_archived)
  const currentHabit  = reviewHabits[step - 1]
  const isIntro       = step === 0
  const isFinished    = step > reviewHabits.length

  useEffect(() => {
    async function load() {
      const now       = new Date()
      const weekStart = format(
        startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 }),
        'yyyy-MM-dd'
      )
      const weekEnd = format(
        endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 }),
        'yyyy-MM-dd'
      )

      const [habitList, completions] = await Promise.all([
        getAllHabits(),
        getCompletionsInRange(weekStart, weekEnd),
      ])

      const stats = {}
      habitList.forEach(h => {
        const hComps = completions.filter(c => c.habit_id === h.id)
        const done   = hComps.filter(c =>
          c.status === 'completed'
        ).length
        const total  = hComps.length
        stats[h.id]  = {
          done,
          total,
          rate: total > 0
            ? Math.round((done / total) * 100)
            : 0,
        }
      })

      setHabits(habitList)
      setWeekStats(stats)
      setLoading(false)
    }
    load()
  }, [])

  function saveCurrentReview() {
    if (currentHabit && effort !== null) {
      setReviews(prev => ({
        ...prev,
        [currentHabit.id]: { effort, note },
      }))
    }
  }

  function handleNext() {
    saveCurrentReview()
    setEffort(null)
    setNote('')
    setStep(s => s + 1)
  }

  function handleBack() {
    setStep(s => s - 1)
    setEffort(null)
    setNote('')
  }

  async function handleFinish() {
    saveCurrentReview()

    const allReviews = {
      ...reviews,
      ...(currentHabit && effort !== null
        ? { [currentHabit.id]: { effort, note } }
        : {}
      ),
    }

    // Build journal summary
    const today   = format(new Date(), 'yyyy-MM-dd')
    const lines   = [
      '📋 Weekly Review',
      `📅 Week of ${format(
        startOfWeek(subWeeks(new Date(), 1), { weekStartsOn: 1 }),
        'MMM d'
      )} — ${format(
        endOfWeek(subWeeks(new Date(), 1), { weekStartsOn: 1 }),
        'MMM d, yyyy'
      )}`,
      '',
    ]

    Object.entries(allReviews).forEach(([id, r]) => {
      const habit  = habits.find(h => h.id === id)
      const stars  = '⭐'.repeat(r.effort)
      const stats  = weekStats[id]
      const rate   = stats ? `${stats.rate}%` : 'N/A'
      lines.push(
        `${habit?.icon || '📌'} ${habit?.name}: ${stars} (${rate})${
          r.note ? `\n   → ${r.note}` : ''
        }`
      )
    })

    await saveJournalEntry(today, lines.join('\n'), null)

    setDone(true)
    addToast({
      type:     'success',
      message:  '✅ Weekly review complete and saved!',
      icon:     '✅',
      duration: 4000,
    })
  }

  function handleReset() {
    setStep(0)
    setReviews({})
    setEffort(null)
    setNote('')
    setDone(false)
  }

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <p className='text-slate-400'>Loading your habits...</p>
      </div>
    )
  }

  // ── Done screen ─────────────────────────────────────────
  if (done || isFinished) {
    return (
      <div className='card text-center py-16 space-y-4'>
        <div className='text-6xl'>🎉</div>
        <h2 className='text-2xl font-bold text-white'>
          Review Complete!
        </h2>
        <p className='text-slate-400'>
          Your weekly review has been saved to your journal.
        </p>
        <button
          onClick={handleReset}
          className='px-6 py-3 rounded-xl font-bold text-white
            text-sm transition-colors'
          style={{ backgroundColor: accent }}
        >
          🔄 Review Again
        </button>
      </div>
    )
  }

  // ── Intro screen ────────────────────────────────────────
  if (isIntro) {
    return (
      <div className='card space-y-6 text-center py-8'>
        <div className='text-6xl'>📋</div>
        <div>
          <h2 className='text-2xl font-bold text-white'>
            Weekly Review
          </h2>
          <p className='text-slate-400 text-sm mt-2
            leading-relaxed max-w-sm mx-auto'>
            Take 5 minutes to review last week's habits.
            Rate your effort and add a note for each one.
          </p>
        </div>

        <div className='grid grid-cols-3 gap-3'>
          <div className='bg-slate-800 rounded-xl p-3 text-center'>
            <p className='text-2xl mb-1'>🎯</p>
            <p className='text-sm font-bold text-white'>
              {reviewHabits.length}
            </p>
            <p className='text-xs text-slate-400'>habits</p>
          </div>
          <div className='bg-slate-800 rounded-xl p-3 text-center'>
            <p className='text-2xl mb-1'>⏱️</p>
            <p className='text-sm font-bold text-white'>~5</p>
            <p className='text-xs text-slate-400'>minutes</p>
          </div>
          <div className='bg-slate-800 rounded-xl p-3 text-center'>
            <p className='text-2xl mb-1'>📝</p>
            <p className='text-sm font-bold text-white'>saved</p>
            <p className='text-xs text-slate-400'>to journal</p>
          </div>
        </div>

        <button
          onClick={() => setStep(1)}
          disabled={reviewHabits.length === 0}
          className='w-full py-4 rounded-2xl font-bold text-white
            text-base transition-colors disabled:opacity-40'
          style={{ backgroundColor: accent }}
        >
          Start Review →
        </button>

        {reviewHabits.length === 0 && (
          <p className='text-slate-500 text-sm'>
            Add some habits first to use the weekly review.
          </p>
        )}
      </div>
    )
  }

  // ── Per-habit review ────────────────────────────────────
  const stats = weekStats[currentHabit.id] || {
    done: 0, total: 0, rate: 0,
  }

  return (
    <div className='space-y-5'>

      {/* Progress */}
      <ProgressBar
        current={step}
        total={reviewHabits.length}
      />

      {/* Habit card */}
      <div className='card space-y-5'>

        {/* Habit header */}
        <div className='flex items-center gap-3'>
          <span className='text-4xl'>
            {currentHabit.icon || '📌'}
          </span>
          <div>
            <h3 className='text-xl font-bold text-white'>
              {currentHabit.name}
            </h3>
            <p className='text-sm text-slate-400 mt-0.5'>
              Last week: {stats.done}/{stats.total} completed
              ({stats.rate}%)
            </p>
          </div>
        </div>

        {/* Completion rate bar */}
        <div className='space-y-1'>
          <div className='flex justify-between text-xs
            text-slate-500'>
            <span>Last week completion</span>
            <span
              className={
                stats.rate >= 80 ? 'text-green-400' :
                stats.rate >= 50 ? 'text-amber-400' :
                'text-red-400'
              }
            >
              {stats.rate}%
            </span>
          </div>
          <div className='h-2 bg-slate-800 rounded-full
            overflow-hidden'>
            <div
              className='h-full rounded-full transition-all
                duration-500'
              style={{
                width: `${stats.rate}%`,
                backgroundColor:
                  stats.rate >= 80 ? '#16a34a' :
                  stats.rate >= 50 ? '#d97706' : '#dc2626',
              }}
            />
          </div>
        </div>

        {/* Effort rating */}
        <div className='space-y-2'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide'>
            Rate your effort this week
          </p>
          <div className='flex gap-2'>
            {EFFORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setEffort(opt.value)}
                className={`flex-1 flex flex-col items-center
                  gap-1 py-3 rounded-xl transition-all text-sm
                  ${effort === opt.value
                    ? 'scale-105'
                    : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                style={effort === opt.value ? {
                  backgroundColor: accent + '20',
                  border:          `1px solid ${accent}`,
                } : {}}
              >
                <span className='text-2xl'>{opt.emoji}</span>
                <span className='text-xs text-slate-400'>
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div className='space-y-2'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide'>
            Quick note (optional)
          </p>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder='What worked? What would you change?'
            rows={3}
            className='w-full bg-slate-800 border border-slate-700
              rounded-xl px-3 py-2.5 text-sm text-slate-100
              placeholder-slate-600 focus:outline-none
              focus:border-indigo-500 resize-none
              transition-colors'
          />
        </div>

        {/* Navigation buttons */}
        <div className='flex gap-3'>
          {step > 1 && (
            <button
              onClick={handleBack}
              className='px-4 py-3 bg-slate-800
                hover:bg-slate-700 text-slate-300 font-bold
                rounded-xl text-sm transition-colors'
            >
              ← Back
            </button>
          )}

          {step < reviewHabits.length ? (
            <button
              onClick={handleNext}
              disabled={effort === null}
              className='flex-1 py-3 rounded-xl font-bold
                text-white text-sm transition-colors
                disabled:opacity-40 disabled:cursor-not-allowed'
              style={{ backgroundColor: accent }}
            >
              Next Habit →
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={effort === null}
              className='flex-1 py-3 rounded-xl font-bold
                text-white text-sm transition-colors
                disabled:opacity-40 disabled:cursor-not-allowed
                bg-green-600 hover:bg-green-500'
            >
              ✅ Finish Review
            </button>
          )}
        </div>
      </div>
    </div>
  )
}