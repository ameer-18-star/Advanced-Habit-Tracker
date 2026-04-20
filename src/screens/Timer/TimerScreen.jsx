import { useState, useEffect, useRef } from 'react'
import { saveTimerSession } from '../../db/timer.db'
import { saveTimerSession as saveHistorySession } from '../../db/timerHistory.db'
import { useAppStore } from '../../store/index'
import Button from '../../components/ui/Button'
import TimerHistory from './TimerHistory'
import SoundPicker from './SoundPicker'
import { playTimerSound } from '../../utils/timerSounds'
import CustomIntervals from './CustomIntervals'
import PomodoroTracker from './PomodoroTracker'
import { logPomodoro } from '../../db/pomodoro.db'
import PomodoroTimer from './PomodoroTimer'


function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return [h, m, s]
    .map(v => String(v).padStart(2, '0'))
    .join(':')
}

const COUNTDOWN_PRESETS = [5, 10, 15, 20, 25, 30, 45, 60]

const INTERVAL_PRESETS = [
  {
    name: 'Pomodoro',
    icon: '🍅',
    work: 25 * 60,
    rest: 5 * 60,
    rounds: 4,
  },
  {
    name: 'Tabata',
    icon: '⚡',
    work: 20,
    rest: 10,
    rounds: 8,
  },
  {
    name: 'HIIT',
    icon: '🏋️',
    work: 40,
    rest: 20,
    rounds: 10,
  },
]

export default function TimerScreen() {
  const [tab, setTab] = useState('stopwatch')
  const [mainTab, setMainTab] = useState('timer')
  const [historySubTab, setHistorySubTab] = useState('sessions')
  const addToast      = useAppStore(s => s.addToast)
  const setBgTimer    = useAppStore(s => s.setBgTimer)
  const updateBgTimer = useAppStore(s => s.updateBgTimer)
  const clearBgTimer  = useAppStore(s => s.clearBgTimer)
  const bgTimer       = useAppStore(s => s.bgTimer)
  const settings      = useAppStore(s => s.settings)

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false)
  const [swElapsed, setSwElapsed] = useState(0)
  const [laps, setLaps] = useState([])

  // Countdown state
  const [cdTarget, setCdTarget] = useState(25 * 60)
  const [cdRemaining, setCdRemaining] = useState(25 * 60)
  const [cdRunning, setCdRunning] = useState(false)
  const [cdFinished, setCdFinished] = useState(false)

  // Interval state
  const [ivConfig, setIvConfig] = useState({
    work: 25 * 60,
    rest: 5 * 60,
    rounds: 4,
  })
  const [ivRunning, setIvRunning] = useState(false)
  const [ivPhase, setIvPhase] = useState('work')
  const [ivRemaining, setIvRemaining] = useState(25 * 60)
  const [ivCurrentRound, setIvCurrentRound] = useState(1)
  const [ivFinished, setIvFinished] = useState(false)

  const intervalRef = useRef(null)
  const startTimeRef = useRef(null)

  // Clear interval on unmount
  useEffect(() => {
    return () => clearInterval(intervalRef.current)
  }, [])

  // ─── Stopwatch ─────────────────────────────────────────
  useEffect(() => {
    if (swRunning) {
      intervalRef.current = setInterval(() => {
        setSwElapsed(e => e + 1)
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [swRunning])

  function handleSwLap() {
    setLaps(l => [
      { lap: l.length + 1, time: swElapsed },
      ...l,
    ])
  }

  function handleSwReset() {
    setSwRunning(false)
    setSwElapsed(0)
    setLaps([])
  }

  async function handleSwSave() {
    if (swElapsed === 0) return
    await saveTimerSession({
      session_type: 'stopwatch',
      started_at: new Date(
        Date.now() - swElapsed * 1000
      ).toISOString(),
      ended_at: new Date().toISOString(),
      duration_seconds: swElapsed,
      laps,
    })
    addToast({
      type: 'success',
      message: `Stopwatch session saved — ${formatTime(swElapsed)}`,
      icon: '⏱️',
    })
    handleSwReset()
  }

  // ─── Countdown ─────────────────────────────────────────
  useEffect(() => {
    if (cdRunning) {
      intervalRef.current = setInterval(() => {
        setCdRemaining(r => {
          const next = r - 1
          // Sync background timer
          updateBgTimer({ remaining: Math.max(0, next) })
          if (r <= 1) {
            setCdRunning(false)
            setCdFinished(true)
            clearBgTimer()
            clearInterval(intervalRef.current)
            // Play completion sound
            playTimerSound(settings.timerSound || 'bell')
            // Save to history
            saveHistorySession({
              session_type:     'focus',
              duration_seconds: cdTarget,
              completed:        true,
              started_at:       new Date(
                Date.now() - cdTarget * 1000
              ).toISOString(),
              date: new Date().toISOString().slice(0, 10),
            }).catch(console.error)
            return 0
          }
          return r - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [cdRunning])

  function handleCdPreset(minutes) {
    setCdRunning(false)
    setCdFinished(false)
    setCdTarget(minutes * 60)
    setCdRemaining(minutes * 60)
    clearBgTimer()
  }

  function handleCdReset() {
    setCdRunning(false)
    setCdFinished(false)
    setCdRemaining(cdTarget)
    clearBgTimer()
  }

  async function handleCdSave() {
    const elapsed = cdTarget - cdRemaining
    if (elapsed === 0) return
    await saveTimerSession({
      session_type: 'countdown',
      started_at: new Date(
        Date.now() - elapsed * 1000
      ).toISOString(),
      ended_at: new Date().toISOString(),
      duration_seconds: elapsed,
      target_seconds: cdTarget,
    })
    addToast({
      type: 'success',
      message: `Countdown session saved!`,
      icon: '⏲️',
    })
    handleCdReset()
  }

  // ─── Intervals ─────────────────────────────────────────
  useEffect(() => {
    if (ivRunning) {
      intervalRef.current = setInterval(() => {
        setIvRemaining(r => {
          if (r <= 1) {
            // Switch phase
            setIvPhase(phase => {
              if (phase === 'work') {
                // Log a completed pomodoro
                logPomodoro(null, 'Focus Session', '🍅')
                  .catch(console.error)
                setIvRemaining(ivConfig.rest)
                return 'rest'
              } else {
                setIvCurrentRound(round => {
                  if (round >= ivConfig.rounds) {
                    setIvRunning(false)
                    setIvFinished(true)
                    clearInterval(intervalRef.current)
                    // Play completion sound
                    playTimerSound(settings.timerSound || 'bell')
                    // Save completed interval session to history
                    const totalWork = ivConfig.work * ivConfig.rounds
                    saveHistorySession({
                      session_type:     'focus',
                      duration_seconds: totalWork,
                      completed:        true,
                      started_at:       new Date(
                        Date.now() - totalWork * 1000
                      ).toISOString(),
                      date: new Date().toISOString().slice(0, 10),
                    }).catch(console.error)
                    return round
                  }
                  setIvRemaining(ivConfig.work)
                  return round + 1
                })
                return 'work'
              }
            })
            return r
          }
          return r - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [ivRunning, ivConfig])

  function handleIvPreset(preset) {
    setIvRunning(false)
    setIvFinished(false)
    setIvPhase('work')
    setIvCurrentRound(1)
    setIvConfig({
      work: preset.work,
      rest: preset.rest,
      rounds: preset.rounds,
    })
    setIvRemaining(preset.work)
  }

  function handleIvReset() {
    setIvRunning(false)
    setIvFinished(false)
    setIvPhase('work')
    setIvCurrentRound(1)
    setIvRemaining(ivConfig.work)
  }

  const cdProgress = cdTarget > 0
    ? ((cdTarget - cdRemaining) / cdTarget) * 100
    : 0

  const ivPhaseColor = ivPhase === 'work'
    ? '#4F46E5'
    : '#16A34A'

  return (
    <div className='max-w-lg mx-auto space-y-6'>

      {/* Main tab switcher — Timer vs History */}
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold text-white'>Timer</h1>
        <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
          {[
            { value: 'timer',   label: '⏱️ Timer'   },
            { value: 'history', label: '📋 History' },
          ].map(t => (
            <button
              key={t.value}
              onClick={() => setMainTab(t.value)}
              className={`px-4 py-1.5 rounded-lg text-sm
                font-medium transition-colors
                ${mainTab === t.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* History tab */}
      {mainTab === 'history' && (
        <div className='space-y-5'>
          {/* Sub tabs */}
          <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
            {[
              { value: 'sessions',  label: '📋 Sessions'  },
              { value: 'pomodoros', label: '🍅 Pomodoros' },
            ].map(t => (
              <button
                key={t.value}
                onClick={() => setHistorySubTab(t.value)}
                className={`flex-1 py-2 rounded-lg text-sm
                  font-medium transition-colors
                  ${historySubTab === t.value
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {historySubTab === 'sessions'  && <TimerHistory />}
          {historySubTab === 'pomodoros' && <PomodoroTracker />}
        </div>
      )}

      {/* Timer tab */}
      {mainTab === 'timer' && <>

      {/* Tab Switcher */}
      <div className='flex bg-slate-900 rounded-xl p-1 gap-1'>
        {[
          { value: 'stopwatch', label: '⏱ Stopwatch' },
          { value: 'countdown', label: '⏲ Countdown' },
          { value: 'intervals', label: '🔄 Intervals' },
          { value: 'custom',    label: '⚙️ Custom'    },
          { value: 'pomodoro', label: '🍅 Pomodoro' },
        
        ].map(t => (
          <button
            key={t.value}
            onClick={() => {
              setTab(t.value)
              clearInterval(intervalRef.current)
              setSwRunning(false)
              setCdRunning(false)
              setIvRunning(false)
            }}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors
              ${tab === t.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ─── Stopwatch ─── */}
      {tab === 'stopwatch' && (
        <div className='card text-center space-y-6'>
          <div className='text-7xl font-mono font-bold text-white
            tracking-wider py-4'>
            {formatTime(swElapsed)}
          </div>

          <div className='flex gap-3 justify-center'>
            <Button
              onClick={() => setSwRunning(r => !r)}
              size='lg'
              className='w-32'
            >
              {swRunning ? '⏸ Pause' : '▶ Start'}
            </Button>
            {swRunning && (
              <Button
                variant='secondary'
                size='lg'
                onClick={handleSwLap}
              >
                🏁 Lap
              </Button>
            )}
            {!swRunning && swElapsed > 0 && (
              <>
                <Button
                  variant='secondary'
                  size='lg'
                  onClick={handleSwReset}
                >
                  ↺ Reset
                </Button>
                <Button
                  variant='success'
                  size='lg'
                  onClick={handleSwSave}
                >
                  💾 Save
                </Button>
              </>
            )}
          </div>

          {/* Laps */}
          {laps.length > 0 && (
            <div className='text-left space-y-1 max-h-48
              overflow-y-auto'>
              <p className='text-xs text-slate-400 font-medium
                mb-2'>
                Laps
              </p>
              {laps.map((lap, i) => (
                <div
                  key={i}
                  className='flex justify-between text-sm
                    py-1.5 border-b border-slate-800'
                >
                  <span className='text-slate-400'>
                    Lap {lap.lap}
                  </span>
                  <span className='text-white font-mono'>
                    {formatTime(lap.time)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Countdown ─── */}
      {tab === 'countdown' && (
        <div className='card text-center space-y-6'>

          {/* Preset buttons */}
          {!cdRunning && (
            <div className='flex flex-wrap gap-2 justify-center'>
              {COUNTDOWN_PRESETS.map(min => (
                <button
                  key={min}
                  onClick={() => handleCdPreset(min)}
                  className={`px-3 py-1.5 rounded-lg text-sm
                    font-medium transition-colors
                    ${cdTarget === min * 60
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                >
                  {min}m
                </button>
              ))}
            </div>
          )}

          {/* Circular progress */}
          <div className='relative inline-flex items-center
            justify-center mx-auto'>
            <svg width={200} height={200}
              className='-rotate-90'>
              <circle
                cx={100} cy={100} r={85}
                fill='none'
                stroke='#1e293b'
                strokeWidth={10}
              />
              <circle
                cx={100} cy={100} r={85}
                fill='none'
                stroke={cdFinished ? '#16A34A' : '#4F46E5'}
                strokeWidth={10}
                strokeDasharray={2 * Math.PI * 85}
                strokeDashoffset={
                  2 * Math.PI * 85 * (1 - cdProgress / 100)
                }
                strokeLinecap='round'
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className='absolute inset-0 flex flex-col
              items-center justify-center'>
              <span className='text-4xl font-mono font-bold
                text-white'>
                {formatTime(cdRemaining)}
              </span>
              {cdFinished && (
                <span className='text-green-400 text-sm
                  font-medium mt-1'>
                  Done! 🎉
                </span>
              )}
            </div>
          </div>

          <div className='flex gap-3 justify-center'>
            <Button
              onClick={() => {
                const next = !cdRunning
                setCdRunning(next)
                setCdFinished(false)
                if (next) {
                  // Start background timer
                  setBgTimer({
                    type:      'countdown',
                    remaining: cdRemaining,
                    total:     cdTarget,
                    running:   true,
                    habitName: 'Focus Session',
                  })
                } else {
                  // Pause background timer
                  updateBgTimer({ running: false })
                }
              }}
              size='lg'
              className='w-32'
              disabled={cdFinished && cdRemaining === 0}
            >
              {cdRunning ? '⏸ Pause' : '▶ Start'}
            </Button>
            <Button
              variant='secondary'
              size='lg'
              onClick={handleCdReset}
            >
              ↺ Reset
            </Button>
            {cdTarget - cdRemaining > 0 && (
              <Button
                variant='success'
                size='lg'
                onClick={handleCdSave}
              >
                💾 Save
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ─── Intervals ─── */}
      {tab === 'intervals' && (
        <div className='card text-center space-y-6'>

          {/* Presets */}
          {!ivRunning && !ivFinished && (
            <div className='flex gap-2 justify-center flex-wrap'>
              {INTERVAL_PRESETS.map(p => (
                <button
                  key={p.name}
                  onClick={() => handleIvPreset(p)}
                  className='px-4 py-2 bg-slate-800 hover:bg-slate-700
                    text-slate-300 rounded-xl text-sm font-medium
                    transition-colors flex items-center gap-2'
                >
                  <span>{p.icon}</span>
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Phase indicator */}
          <div
            className='text-sm font-bold uppercase tracking-widest
              py-2 px-4 rounded-full inline-block transition-colors'
            style={{
              backgroundColor: ivPhaseColor + '20',
              color: ivPhaseColor,
            }}
          >
            {ivFinished
              ? '🏆 Complete!'
              : `${ivPhase === 'work' ? '💪 Work' : '😴 Rest'} — Round ${ivCurrentRound}/${ivConfig.rounds}`}
          </div>

          {/* Timer display */}
          <div className='text-7xl font-mono font-bold text-white
            tracking-wider py-2'>
            {formatTime(ivRemaining)}
          </div>

          {/* Round dots */}
          <div className='flex gap-2 justify-center'>
            {Array.from({ length: ivConfig.rounds }).map((_, i) => (
              <div
                key={i}
                className='w-3 h-3 rounded-full transition-colors'
                style={{
                  backgroundColor:
                    i < ivCurrentRound - 1
                      ? '#16A34A'
                      : i === ivCurrentRound - 1
                        ? ivPhaseColor
                        : '#1e293b',
                  border: `2px solid ${
                    i === ivCurrentRound - 1
                      ? ivPhaseColor
                      : 'transparent'
                  }`,
                }}
              />
            ))}
          </div>

          <div className='flex gap-3 justify-center'>
            <Button
              onClick={() => setIvRunning(r => !r)}
              size='lg'
              className='w-32'
              disabled={ivFinished}
            >
              {ivRunning ? '⏸ Pause' : '▶ Start'}
            </Button>
            <Button
              variant='secondary'
              size='lg'
              onClick={handleIvReset}
            >
              ↺ Reset
            </Button>
          </div>
        </div>
      )}

            {/* ─── Custom Intervals ─── */}
      {tab === 'custom' && (
        <div className='space-y-4'>
          <CustomIntervals
            onApply={(config) => {
              // Apply config to interval timer and switch to it
              setIvRunning(false)
              setIvFinished(false)
              setIvPhase('work')
              setIvCurrentRound(1)
              setIvConfig({
                work:   config.work,
                rest:   config.rest,
                rounds: config.rounds,
              })
              setIvRemaining(config.work)
              setTab('intervals')
              // Auto start
              setTimeout(() => setIvRunning(true), 300)
            }}

            />
        </div>
      )}
      {tab === 'pomodoro' && (
<PomodoroTimer onSessionComplete={() => setMainTab('history')} />
)}

      {/* Sound picker — always visible in timer tab */}
      <SoundPicker />

      </>}
    </div>
  )
}