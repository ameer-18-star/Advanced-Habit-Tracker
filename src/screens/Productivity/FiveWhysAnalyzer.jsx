import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { getBrokenStreaksToday } from '../../utils/streakDetector'
import { saveJournalEntry, getJournalEntry } from '../../db/journal.db'
import { format } from 'date-fns'

const WHY_PROMPTS = [
  {
    label:       '1st Why',
    question:    'Why did you miss this habit today?',
    hint:        'Be honest — what was the most obvious reason?',
    color:       '#6366f1',
  },
  {
    label:       '2nd Why',
    question:    'Why did that happen?',
    hint:        'Dig one layer deeper into your first answer.',
    color:       '#8b5cf6',
  },
  {
    label:       '3rd Why',
    question:    'And why did that happen?',
    hint:        'You\'re uncovering a deeper system problem now.',
    color:       '#a855f7',
  },
  {
    label:       '4th Why',
    question:    'Why does that keep happening?',
    hint:        'This points to a process or habit design gap.',
    color:       '#d946ef',
  },
  {
    label:       '5th Why — Root Cause',
    question:    'What is the real underlying reason?',
    hint:        'This is the root cause you can actually fix.',
    color:       '#ec4899',
  },
]

function WhyStep({ step, value, onChange, isActive, isCompleted }) {
  const prompt = WHY_PROMPTS[step]

  return (
    <div
      className={`rounded-xl border transition-all duration-300 p-4
        ${isActive
          ? 'border-opacity-60'
          : isCompleted
            ? 'opacity-70'
            : 'opacity-30'
        }`}
      style={{
        borderColor: isActive || isCompleted
          ? prompt.color + '60'
          : '#1e293b',
        backgroundColor: isActive
          ? prompt.color + '08'
          : 'transparent',
      }}
    >
      {/* Step header */}
      <div className='flex items-center gap-3 mb-3'>
        <div
          className='w-8 h-8 rounded-full flex items-center
            justify-center text-xs font-black text-white
            flex-shrink-0'
          style={{ backgroundColor: prompt.color }}
        >
          {isCompleted ? '✓' : step + 1}
        </div>
        <div>
          <p
            className='text-xs font-bold uppercase tracking-wide'
            style={{ color: prompt.color }}
          >
            {prompt.label}
          </p>
          <p className='text-sm font-bold text-white mt-0.5'>
            {prompt.question}
          </p>
        </div>
      </div>

      {/* Answer area */}
      {(isActive || isCompleted) && (
        <div className='space-y-2'>
          <p className='text-xs text-slate-500 italic'>
            💡 {prompt.hint}
          </p>
          <textarea
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={isCompleted && !isActive}
            placeholder='Type your answer here...'
            rows={isActive ? 3 : 2}
            className='w-full bg-slate-800 border border-slate-700
              rounded-xl px-3 py-2.5 text-sm text-slate-100
              placeholder-slate-600 focus:outline-none
              focus:border-indigo-500 resize-none transition-colors
              disabled:opacity-60 disabled:cursor-default'
          />
        </div>
      )}
    </div>
  )
}

function HabitSelector({ habits, selected, onSelect }) {
  return (
    <div className='space-y-2'>
      <p className='text-xs font-bold text-slate-400
        uppercase tracking-wide'>
        Which habit did you miss?
      </p>
      <div className='space-y-2 max-h-48 overflow-y-auto pr-1'>
        {habits.map(h => (
          <button
            key={h.id}
            onClick={() => onSelect(h)}
            className={`w-full flex items-center gap-3 p-3
              rounded-xl text-left transition-all
              ${selected?.id === h.id
                ? 'ring-2 ring-indigo-500'
                : 'bg-slate-800 hover:bg-slate-700'
              }`}
            style={selected?.id === h.id ? {
              backgroundColor: '#6366f120',
              border: '1px solid #6366f160',
            } : {}}
          >
            <span className='text-xl flex-shrink-0'>
              {h.icon || '📌'}
            </span>
            <div className='flex-1 min-w-0'>
              <p className='text-sm font-bold text-white truncate'>
                {h.name}
              </p>
              <p className='text-xs text-slate-500 mt-0.5'>
                Streak broken today
              </p>
            </div>
            {selected?.id === h.id && (
              <span className='text-indigo-400 text-lg
                flex-shrink-0'>
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function FiveWhysAnalyzer() {
  const { settings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [brokenHabits, setBrokenHabits] = useState([])
  const [loading,       setLoading]      = useState(true)
  const [selectedHabit, setSelectedHabit] = useState(null)
  const [started,       setStarted]      = useState(false)
  const [currentStep,   setCurrentStep]  = useState(0)
  const [answers,       setAnswers]      = useState(['','','','',''])
  const [rootCauseFix,  setRootCauseFix] = useState('')
  const [completed,     setCompleted]    = useState(false)
  const [alreadyDone,   setAlreadyDone]  = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const broken = await getBrokenStreaksToday()
        setBrokenHabits(broken)

        // Check if already did 5 whys today
        const today = format(new Date(), 'yyyy-MM-dd')
        const entry = await getJournalEntry(`5whys:${today}`)
        if (entry) setAlreadyDone(true)
      } catch (err) {
        console.error('5 Whys load error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  function handleAnswerChange(stepIndex, value) {
    setAnswers(prev => {
      const next = [...prev]
      next[stepIndex] = value
      return next
    })
  }

  function handleNext() {
    if (!answers[currentStep].trim()) return
    if (currentStep < 4) {
      setCurrentStep(s => s + 1)
    }
  }

  async function handleComplete() {
    if (!answers[4].trim()) return

    const today = format(new Date(), 'yyyy-MM-dd')

    // Build journal entry content
    const lines = [
      `🔍 5 Whys Analysis — ${selectedHabit.icon || '📌'} ${selectedHabit.name}`,
      `📅 ${format(new Date(), 'MMMM d, yyyy')}`,
      '',
      ...WHY_PROMPTS.map((p, i) =>
        `${p.label}: ${answers[i]}`
      ),
      '',
      rootCauseFix
        ? `✅ Fix: ${rootCauseFix}`
        : '',
    ].filter(l => l !== undefined)

    const content = lines.join('\n')

    // Save with special key so we can detect it later
    await saveJournalEntry(`5whys:${today}`, content, null)

    // Also append to today's regular journal if it exists
    const regularEntry = await getJournalEntry(today)
    if (regularEntry?.content) {
      const combined = regularEntry.content +
        '\n\n---\n' + content
      await saveJournalEntry(today, combined, regularEntry.mood)
    }

    setCompleted(true)
    setAlreadyDone(true)
    addToast({
      type:    'success',
      message: '🔍 5 Whys analysis saved to journal!',
      icon:    '🔍',
      duration: 4000,
    })
  }

  function handleReset() {
    setSelectedHabit(null)
    setStarted(false)
    setCurrentStep(0)
    setAnswers(['','','','',''])
    setRootCauseFix('')
    setCompleted(false)
  }

  if (loading) {
    return (
      <div className='card flex items-center justify-center py-8'>
        <p className='text-slate-400 text-sm'>
          Checking your habits...
        </p>
      </div>
    )
  }

  // No broken streaks today
  if (brokenHabits.length === 0) {
    return (
      <div className='card text-center py-10 space-y-3'>
        <div className='text-5xl'>🎉</div>
        <p className='text-white font-bold text-lg'>
          No broken streaks today!
        </p>
        <p className='text-slate-400 text-sm'>
          Keep it up — all your habits are on track.
        </p>
        <p className='text-xs text-slate-600 mt-2'>
          The 5 Whys analyzer appears here when you miss
          a habit that was on a streak.
        </p>
      </div>
    )
  }

  // Already completed today
  if (alreadyDone && !completed) {
    return (
      <div className='card text-center py-10 space-y-3'>
        <div className='text-5xl'>✅</div>
        <p className='text-white font-bold text-lg'>
          Analysis done for today
        </p>
        <p className='text-slate-400 text-sm'>
          Your 5 Whys analysis has been saved to your journal.
        </p>
        <button
          onClick={() => setAlreadyDone(false)}
          className='text-sm text-indigo-400
            hover:text-indigo-300 transition-colors'
        >
          Run another analysis →
        </button>
      </div>
    )
  }

  // Completed screen
  if (completed) {
    const rootCause = answers[4]
    return (
      <div className='card space-y-5'>
        <div className='text-center space-y-2'>
          <div className='text-5xl'>🔍</div>
          <h3 className='text-xl font-black text-white'>
            Root Cause Found!
          </h3>
          <p className='text-slate-400 text-sm'>
            Saved to your journal
          </p>
        </div>

        {/* Summary chain */}
        <div className='space-y-2'>
          {WHY_PROMPTS.map((p, i) => (
            <div
              key={i}
              className='flex gap-3 items-start'
            >
              <div
                className='w-6 h-6 rounded-full flex items-center
                  justify-center text-xs font-black text-white
                  flex-shrink-0 mt-0.5'
                style={{ backgroundColor: p.color }}
              >
                {i + 1}
              </div>
              <div className='flex-1'>
                <p className='text-xs text-slate-500'>
                  {p.label}
                </p>
                <p className='text-sm text-slate-300'>
                  {answers[i]}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Root cause highlight */}
        <div className='bg-indigo-900/20 border
          border-indigo-500/30 rounded-xl p-4 text-center'>
          <p className='text-xs font-bold text-indigo-400
            uppercase tracking-wide mb-1'>
            Root Cause
          </p>
          <p className='text-white font-bold text-sm'>
            {rootCause}
          </p>
          {rootCauseFix && (
            <div className='mt-3 pt-3 border-t
              border-indigo-500/20'>
              <p className='text-xs font-bold text-green-400
                uppercase tracking-wide mb-1'>
                Your Fix
              </p>
              <p className='text-green-300 text-sm'>
                {rootCauseFix}
              </p>
            </div>
          )}
        </div>

        <button
          onClick={handleReset}
          className='w-full py-3 rounded-xl font-bold
            text-white text-sm transition-colors'
          style={{ backgroundColor: accent }}
        >
          🔄 Analyze Another Habit
        </button>
      </div>
    )
  }

  // Intro — select habit
  if (!started) {
    return (
      <div className='card space-y-5'>

        {/* Header */}
        <div className='text-center space-y-2'>
          <div className='text-5xl'>🔍</div>
          <h3 className='text-xl font-black text-white'>
            5 Whys Analyzer
          </h3>
          <p className='text-slate-400 text-sm leading-relaxed
            max-w-xs mx-auto'>
            You broke a streak today. Let's find the real
            reason — not just the obvious one.
          </p>
        </div>

        {/* How it works */}
        <div className='grid grid-cols-3 gap-2'>
          {[
            { icon: '❓', label: 'Ask Why 5x', desc: 'Dig deeper each time' },
            { icon: '🎯', label: 'Root Cause', desc: 'Find the real problem' },
            { icon: '💡', label: 'Fix It',     desc: 'Plan a real solution' },
          ].map(s => (
            <div key={s.label}
              className='bg-slate-800 rounded-xl p-3 text-center'>
              <p className='text-2xl mb-1'>{s.icon}</p>
              <p className='text-xs font-bold text-white'>
                {s.label}
              </p>
              <p className='text-xs text-slate-500 mt-0.5'>
                {s.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Broken streaks */}
        <HabitSelector
          habits={brokenHabits}
          selected={selectedHabit}
          onSelect={setSelectedHabit}
        />

        <button
          onClick={() => selectedHabit && setStarted(true)}
          disabled={!selectedHabit}
          className='w-full py-4 rounded-2xl font-bold text-white
            text-base transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed'
          style={{ backgroundColor: accent }}
        >
          Start Analysis →
        </button>
      </div>
    )
  }

  // Active drill — step by step
  const currentAnswer = answers[currentStep]
  const allFiveDone   = answers.every(a => a.trim().length > 0)

  return (
    <div className='space-y-4'>

      {/* Header */}
      <div className='card flex items-center gap-3'>
        <span className='text-3xl'>
          {selectedHabit.icon || '📌'}
        </span>
        <div>
          <p className='font-black text-white'>
            {selectedHabit.name}
          </p>
          <p className='text-xs text-slate-400'>
            5 Whys Analysis
          </p>
        </div>
        <button
          onClick={handleReset}
          className='ml-auto text-slate-600
            hover:text-slate-400 text-sm transition-colors'
        >
          ✕
        </button>
      </div>

      {/* Progress bar */}
      <div className='flex gap-1'>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className='flex-1 h-1.5 rounded-full transition-all
              duration-500'
            style={{
              backgroundColor:
                i < currentStep
                  ? '#22c55e'
                  : i === currentStep
                    ? WHY_PROMPTS[i].color
                    : '#1e293b',
            }}
          />
        ))}
      </div>

      {/* Why steps */}
      <div className='space-y-3'>
        {WHY_PROMPTS.map((_, i) => (
          <WhyStep
            key={i}
            step={i}
            value={answers[i]}
            onChange={val => handleAnswerChange(i, val)}
            isActive={i === currentStep}
            isCompleted={i < currentStep}
          />
        ))}
      </div>

      {/* Fix input — appears after all 5 answers */}
      {allFiveDone && (
        <div className='card space-y-3 border-green-800/40'
          style={{ borderColor: '#16a34a40',
            backgroundColor: '#16a34a08' }}>
          <div className='flex items-center gap-2'>
            <div className='w-8 h-8 bg-green-600 rounded-full
              flex items-center justify-center text-white
              font-black text-sm flex-shrink-0'>
              ✓
            </div>
            <div>
              <p className='text-xs font-bold text-green-400
                uppercase tracking-wide'>
                Root Cause Identified
              </p>
              <p className='text-sm font-bold text-white mt-0.5'>
                What will you do differently?
              </p>
            </div>
          </div>
          <textarea
            value={rootCauseFix}
            onChange={e => setRootCauseFix(e.target.value)}
            placeholder='e.g. I will set a phone alarm at 7pm as a reminder...'
            rows={3}
            className='w-full bg-slate-800 border border-slate-700
              rounded-xl px-3 py-2.5 text-sm text-slate-100
              placeholder-slate-600 focus:outline-none
              focus:border-green-500 resize-none transition-colors'
          />
        </div>
      )}

      {/* Next / Complete button */}
      {!allFiveDone ? (
        <button
          onClick={handleNext}
          disabled={!currentAnswer.trim()}
          className='w-full py-4 rounded-2xl font-bold text-white
            text-base transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed'
          style={{
            backgroundColor: currentAnswer.trim()
              ? WHY_PROMPTS[currentStep].color
              : undefined,
          }}
        >
          {currentStep < 4
            ? `Next Why (${currentStep + 1}/5) →`
            : 'See Root Cause →'
          }
        </button>
      ) : (
        <button
          onClick={handleComplete}
          className='w-full py-4 rounded-2xl font-bold text-white
            text-base transition-colors bg-green-600
            hover:bg-green-500'
        >
          ✅ Save Analysis to Journal
        </button>
      )}
    </div>
  )
}