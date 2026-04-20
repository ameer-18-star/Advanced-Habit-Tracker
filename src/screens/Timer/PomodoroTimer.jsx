import { useState, useEffect, useRef } from 'react'
import { getAllHabits } from '../../db/habits.db'
import { logPomodoro } from '../../db/pomodoro.db'
import { logCompletion } from '../../db/completions.db'
import { awardXP } from '../../db/gamification.db'
import { useAppStore } from '../../store/index'
import { playTimerSound } from '../../utils/timerSounds'
import { format } from 'date-fns'

const PHASES = {
  WORK:       'work',
  SHORT_BREAK: 'short_break',
  LONG_BREAK:  'long_break',
}

const PHASE_LABELS = {
  work:        '🍅 Focus',
  short_break: '☕ Short Break',
  long_break:  '🛋️ Long Break',
}

const PHASE_COLORS = {
  work:        '#ef4444',
  short_break: '#22c55e',
  long_break:  '#3b82f6',
}

const PRESETS = [
  { label: 'Classic',  work: 25, short: 5,  long: 15, rounds: 4 },
  { label: 'Extended', work: 50, short: 10, long: 20, rounds: 4 },
  { label: 'Short',    work: 15, short: 3,  long: 10, rounds: 6 },
  { label: 'Deep',     work: 90, short: 15, long: 30, rounds: 2 },
]

function formatTime(secs) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function PomodoroTimer({ onSessionComplete }) {
  const { addToast, settings, selectedDate } = useAppStore()

  const [preset,     setPreset]     = useState(PRESETS[0])
  const [phase,      setPhase]      = useState(PHASES.WORK)
  const [round,      setRound]      = useState(1)
  const [remaining,  setRemaining]  = useState(PRESETS[0].work * 60)
  const [running,    setRunning]    = useState(false)
  const [finished,   setFinished]   = useState(false)
  const [sessions,   setSessions]   = useState([]) // completed this sitting
  const [linkedHabit, setLinkedHabit] = useState(null)
  const [habits,     setHabits]     = useState([])
  const [showHabitPicker, setShowHabitPicker] = useState(false)
  const [autoNext,   setAutoNext]   = useState(true)

  const intervalRef   = useRef(null)
  const phaseRef      = useRef(phase)
  const roundRef      = useRef(round)
  const presetRef     = useRef(preset)
  phaseRef.current    = phase
  roundRef.current    = round
  presetRef.current   = preset

  useEffect(() => {
    getAllHabits().then(setHabits)
  }, [])

  useEffect(() => {
    return () => clearInterval(intervalRef.current)
  }, [])

  // Update document title while running
  useEffect(() => {
    if (running) {
      document.title = `${formatTime(remaining)} — ${PHASE_LABELS[phase]}`
    } else {
      document.title = 'Habit Tracker'
    }
    return () => { document.title = 'Habit Tracker' }
  }, [running, remaining, phase])

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(intervalRef.current)
            handlePhaseComplete()
            return 0
          }
          return r - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [running])

  async function handlePhaseComplete() {
    const currentPhase  = phaseRef.current
    const currentRound  = roundRef.current
    const currentPreset = presetRef.current

    playTimerSound(settings.timerSound || 'bell')
    setRunning(false)

    if (currentPhase === PHASES.WORK) {
      // Log completed pomodoro
      const habitName = linkedHabit?.name || 'Focus Session'
      const habitIcon = linkedHabit?.icon || '🍅'

      await logPomodoro(
        linkedHabit?.id || null,
        habitName,
        habitIcon
      ).catch(console.error)

      const newSession = {
        id:      Date.now(),
        round:   currentRound,
        habit:   habitName,
        icon:    habitIcon,
        minutes: currentPreset.work,
        time:    new Date().toLocaleTimeString([], {
          hour: '2-digit', minute: '2-digit',
        }),
      }
      setSessions(prev => [...prev, newSession])

      // If linked habit — award XP and mark complete on last round
      if (linkedHabit) {
        await awardXP(linkedHabit.section).catch(console.error)
        window.dispatchEvent(new Event('xp-updated'))

        if (currentRound >= currentPreset.rounds) {
          await logCompletion(
            linkedHabit.id,
            format(new Date(), 'yyyy-MM-dd'),
            {
              status:       'completed',
              completed_at: new Date().toISOString(),
              value_boolean: true,
              notes: `Completed via ${currentRound} Pomodoro rounds`,
            }
          ).catch(console.error)
          addToast({
            type:    'success',
            message: `🍅 ${linkedHabit.name} marked complete after ${currentRound} rounds!`,
            icon:    '✅',
            duration: 5000,
          })
        }
      }

      addToast({
        type:    'success',
        message: `🍅 Round ${currentRound} complete! ${
          currentRound < currentPreset.rounds
            ? 'Take a break.'
            : 'All rounds done! 🏆'
        }`,
        icon:    '🍅',
        duration: 4000,
      })

      // Determine next phase
      if (currentRound >= currentPreset.rounds) {
        setFinished(true)
        onSessionComplete?.()
        return
      }

      const nextPhase = currentRound % 4 === 0
        ? PHASES.LONG_BREAK
        : PHASES.SHORT_BREAK
      const nextDuration = nextPhase === PHASES.LONG_BREAK
        ? currentPreset.long * 60
        : currentPreset.short * 60

      setPhase(nextPhase)
      setRemaining(nextDuration)

      if (autoNext) {
        setTimeout(() => setRunning(true), 1500)
      }
    } else {
      // Break complete — go to next work phase
      const nextRound = currentRound + 1
      setRound(nextRound)
      setPhase(PHASES.WORK)
      setRemaining(currentPreset.work * 60)

      addToast({
        type:    'info',
        message: `☕ Break over! Round ${nextRound} of ${currentPreset.rounds} starting.`,
        icon:    '🍅',
      })

      if (autoNext) {
        setTimeout(() => setRunning(true), 1500)
      }
    }
  }

  function applyPreset(p) {
    setRunning(false)
    setFinished(false)
    setPhase(PHASES.WORK)
    setRound(1)
    setRemaining(p.work * 60)
    setPreset(p)
    clearInterval(intervalRef.current)
  }

  function handleReset() {
    setRunning(false)
    setFinished(false)
    setPhase(PHASES.WORK)
    setRound(1)
    setRemaining(preset.work * 60)
    clearInterval(intervalRef.current)
  }

  function skipPhase() {
    setRunning(false)
    clearInterval(intervalRef.current)
    handlePhaseComplete()
  }

  const totalSeconds  = phase === PHASES.WORK
    ? preset.work * 60
    : phase === PHASES.SHORT_BREAK
      ? preset.short * 60
      : preset.long * 60

  const progress = totalSeconds > 0
    ? ((totalSeconds - remaining) / totalSeconds) * 100
    : 0

  const phaseColor = PHASE_COLORS[phase]

  return (
    <div className='space-y-5'>

      {/* Preset selector */}
      <div className='flex gap-2 flex-wrap'>
        {PRESETS.map(p => (
          <button
            key={p.label}
            onClick={() => applyPreset(p)}
            className={`px-3 py-1.5 rounded-xl text-sm
              font-medium transition-colors border
              ${preset.label === p.label
                ? 'text-white border-transparent'
                : 'bg-slate-800 text-slate-400 hover:text-white border-slate-700'
              }`}
            style={preset.label === p.label
              ? { backgroundColor: phaseColor }
              : {}
            }
          >
            {p.label}
            <span className='text-xs ml-1 opacity-70'>
              {p.work}m
            </span>
          </button>
        ))}
      </div>

      {/* Main timer card */}
      <div className='card text-center space-y-5'>

        {/* Phase badge */}
        <div
          className='inline-flex items-center gap-2 px-4 py-1.5
            rounded-full text-sm font-bold mx-auto'
          style={{
            backgroundColor: phaseColor + '20',
            color:           phaseColor,
          }}
        >
          {PHASE_LABELS[phase]}
          {!finished && (
            <span className='text-xs opacity-70'>
              Round {round}/{preset.rounds}
            </span>
          )}
        </div>

        {/* Circular progress */}
        <div className='relative inline-flex items-center
          justify-center mx-auto'>
          <svg width={200} height={200} className='-rotate-90'>
            <circle cx={100} cy={100} r={85}
              fill='none' stroke='#1e293b' strokeWidth={10} />
            <circle cx={100} cy={100} r={85}
              fill='none'
              stroke={finished ? '#22c55e' : phaseColor}
              strokeWidth={10}
              strokeDasharray={2 * Math.PI * 85}
              strokeDashoffset={
                2 * Math.PI * 85 * (1 - progress / 100)
              }
              strokeLinecap='round'
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <div className='absolute inset-0 flex flex-col
            items-center justify-center gap-1'>
            {finished ? (
              <>
                <span className='text-4xl'>🏆</span>
                <span className='text-green-400 font-bold text-sm'>
                  All Done!
                </span>
              </>
            ) : (
              <>
                <span className='text-5xl font-mono font-black
                  text-white'>
                  {formatTime(remaining)}
                </span>
                {linkedHabit && (
                  <span className='text-xs text-slate-400'>
                    {linkedHabit.icon} {linkedHabit.name}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Round dots */}
        <div className='flex gap-2 justify-center'>
          {Array.from({ length: preset.rounds }, (_, i) => (
            <div
              key={i}
              className='w-3 h-3 rounded-full transition-all'
              style={{
                backgroundColor: i < round - 1
                  ? '#22c55e'
                  : i === round - 1 && phase === PHASES.WORK
                    ? phaseColor
                    : '#1e293b',
                border: `2px solid ${
                  i === round - 1
                    ? phaseColor
                    : 'transparent'
                }`,
              }}
            />
          ))}
        </div>

        {/* Controls */}
        {!finished ? (
          <div className='flex gap-3 justify-center flex-wrap'>
            <button
              onClick={() => setRunning(r => !r)}
              className='px-8 py-3 rounded-xl font-bold
                text-white text-base transition-all
                active:scale-95 min-w-[120px]'
              style={{ backgroundColor: phaseColor }}
            >
              {running ? '⏸ Pause' : '▶ Start'}
            </button>
            <button
              onClick={skipPhase}
              className='px-4 py-3 bg-slate-800
                hover:bg-slate-700 text-slate-300
                rounded-xl font-bold transition-colors'
              title='Skip this phase'
            >
              ⏭ Skip
            </button>
            <button
              onClick={handleReset}
              className='px-4 py-3 bg-slate-800
                hover:bg-slate-700 text-slate-400
                rounded-xl font-bold transition-colors'
            >
              ↺ Reset
            </button>
          </div>
        ) : (
          <div className='flex gap-3 justify-center'>
            <button
              onClick={handleReset}
              className='px-8 py-3 bg-indigo-600
                hover:bg-indigo-500 text-white
                rounded-xl font-bold transition-colors'
            >
              🔄 Start New Session
            </button>
          </div>
        )}

        {/* Auto-next toggle */}
        <div className='flex items-center justify-center gap-2'>
          <button
            onClick={() => setAutoNext(a => !a)}
            className={`w-10 h-5 rounded-full transition-all
              relative`}
            style={{
              backgroundColor: autoNext ? phaseColor : '#334155',
            }}
          >
            <div className={`w-4 h-4 bg-white rounded-full
              absolute top-0.5 transition-all shadow-sm
              ${autoNext ? 'left-5' : 'left-0.5'}`}
            />
          </button>
          <span className='text-xs text-slate-400'>
            Auto-start next phase
          </span>
        </div>
      </div>

      {/* Linked habit */}
      <div className='card space-y-3'>
        <div className='flex items-center justify-between'>
          <p className='text-sm font-bold text-white'>
            🔗 Linked Habit
          </p>
          <button
            onClick={() => setShowHabitPicker(p => !p)}
            className='text-xs text-indigo-400
              hover:text-indigo-300 transition-colors'
          >
            {linkedHabit ? 'Change' : '+ Link habit'}
          </button>
        </div>

        {linkedHabit ? (
          <div className='flex items-center gap-3 p-3
            bg-slate-800 rounded-xl'>
            <span className='text-2xl'>{linkedHabit.icon}</span>
            <div className='flex-1'>
              <p className='text-sm font-bold text-white'>
                {linkedHabit.name}
              </p>
              <p className='text-xs text-slate-400'>
                XP awarded per completed round ·
                Marked complete on final round
              </p>
            </div>
            <button
              onClick={() => setLinkedHabit(null)}
              className='text-slate-500 hover:text-red-400
                transition-colors text-sm'
            >
              ✕
            </button>
          </div>
        ) : (
          <p className='text-xs text-slate-500'>
            Link a habit to earn XP and auto-complete it
            when all rounds finish
          </p>
        )}

        {/* Habit picker dropdown */}
        {showHabitPicker && (
          <div className='bg-slate-800 border border-slate-700
            rounded-xl overflow-hidden max-h-48 overflow-y-auto'>
            {habits.map(h => (
              <button
                key={h.id}
                onClick={() => {
                  setLinkedHabit(h)
                  setShowHabitPicker(false)
                }}
                className={`w-full flex items-center gap-3
                  px-4 py-3 text-left hover:bg-slate-700
                  transition-colors border-b border-slate-700/50
                  last:border-0
                  ${linkedHabit?.id === h.id
                    ? 'bg-indigo-900/20'
                    : ''
                  }`}
              >
                <span className='text-xl'>{h.icon || '📌'}</span>
                <span className='text-sm text-white flex-1
                  truncate'>
                  {h.name}
                </span>
                {linkedHabit?.id === h.id && (
                  <span className='text-indigo-400'>✓</span>
                )}
              </button>
            ))}
            {habits.length === 0 && (
              <p className='text-slate-500 text-sm text-center py-4'>
                No habits yet
              </p>
            )}
          </div>
        )}
      </div>

      {/* Session log */}
      {sessions.length > 0 && (
        <div className='card space-y-3'>
          <p className='text-sm font-bold text-white'>
            🍅 This Session ({sessions.length} round
            {sessions.length !== 1 ? 's' : ''} ·{' '}
            {sessions.reduce((s, r) => s + r.minutes, 0)}min)
          </p>
          <div className='space-y-1.5'>
            {sessions.map(s => (
              <div key={s.id}
                className='flex items-center gap-3 text-sm'>
                <span className='text-red-400'>🍅</span>
                <span className='text-slate-400 text-xs
                  font-mono'>
                  {s.time}
                </span>
                <span className='text-slate-300'>
                  {s.icon} {s.habit}
                </span>
                <span className='ml-auto text-slate-500 text-xs'>
                  {s.minutes}m
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}