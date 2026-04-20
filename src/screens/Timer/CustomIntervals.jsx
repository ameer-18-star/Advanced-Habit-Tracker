import { useState } from 'react'
import { useAppStore } from '../../store/index'

// Clamp a value between min and max
function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max)
}

function NumberStepper({
  label,
  sublabel,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = 'min',
}) {
  function decrement() {
    onChange(clamp(value - step, min, max))
  }

  function increment() {
    onChange(clamp(value + step, min, max))
  }

  function handleInput(e) {
    const parsed = parseInt(e.target.value, 10)
    if (!isNaN(parsed)) {
      onChange(clamp(parsed, min, max))
    }
  }

  return (
    <div className='bg-slate-800 rounded-xl p-4'>
      <div className='flex items-center justify-between mb-3'>
        <div>
          <p className='text-sm font-bold text-white'>
            {label}
          </p>
          {sublabel && (
            <p className='text-xs text-slate-400 mt-0.5'>
              {sublabel}
            </p>
          )}
        </div>
        <span className='text-xs text-slate-500'>
          {min}–{max} {unit}
        </span>
      </div>

      <div className='flex items-center gap-3'>
        {/* Decrement */}
        <button
          onClick={decrement}
          disabled={value <= min}
          className='w-10 h-10 rounded-xl bg-slate-700
            hover:bg-slate-600 text-white font-bold text-xl
            flex items-center justify-center transition-colors
            disabled:opacity-30 disabled:cursor-not-allowed
            flex-shrink-0'
        >
          −
        </button>

        {/* Value input */}
        <div className='flex-1 flex items-center
          justify-center gap-1'>
          <input
            type='number'
            value={value}
            onChange={handleInput}
            min={min}
            max={max}
            className='w-16 bg-slate-900 border border-slate-600
              rounded-xl text-center text-2xl font-black
              text-white focus:outline-none
              focus:border-indigo-500 py-1.5
              [appearance:textfield]
              [&::-webkit-outer-spin-button]:appearance-none
              [&::-webkit-inner-spin-button]:appearance-none'
          />
          <span className='text-slate-400 text-sm font-medium'>
            {unit}
          </span>
        </div>

        {/* Increment */}
        <button
          onClick={increment}
          disabled={value >= max}
          className='w-10 h-10 rounded-xl bg-slate-700
            hover:bg-slate-600 text-white font-bold text-xl
            flex items-center justify-center transition-colors
            disabled:opacity-30 disabled:cursor-not-allowed
            flex-shrink-0'
        >
          +
        </button>
      </div>

      {/* Progress bar showing value relative to max */}
      <div className='mt-3 h-1 bg-slate-700 rounded-full
        overflow-hidden'>
        <div
          className='h-1 bg-indigo-500 rounded-full
            transition-all duration-200'
          style={{
            width: `${((value - min) / (max - min)) * 100}%`
          }}
        />
      </div>
    </div>
  )
}

const QUICK_PRESETS = [
  {
    name:   'Pomodoro',
    icon:   '🍅',
    work:   25,
    rest:   5,
    rounds: 4,
    longBreak: 15,
    longBreakAfter: 4,
  },
  {
    name:   'Short Focus',
    icon:   '⚡',
    work:   15,
    rest:   3,
    rounds: 6,
    longBreak: 10,
    longBreakAfter: 6,
  },
  {
    name:   'Deep Work',
    icon:   '🧠',
    work:   50,
    rest:   10,
    rounds: 3,
    longBreak: 30,
    longBreakAfter: 3,
  },
  {
    name:   'Tabata',
    icon:   '🏋️',
    work:   1,
    rest:   1,
    rounds: 8,
    longBreak: 5,
    longBreakAfter: 8,
  },
]

export default function CustomIntervals({ onApply }) {
  const { settings, updateSettings } = useAppStore()

  // Load saved custom config or use defaults
  const saved = settings.customIntervals || {
    work:           25,
    rest:           5,
    rounds:         4,
    longBreak:      15,
    longBreakAfter: 4,
    enableLongBreak: true,
  }

  const [work,            setWork]            = useState(saved.work)
  const [rest,            setRest]            = useState(saved.rest)
  const [rounds,          setRounds]          = useState(saved.rounds)
  const [longBreak,       setLongBreak]       = useState(saved.longBreak)
  const [longBreakAfter,  setLongBreakAfter]  = useState(saved.longBreakAfter)
  const [enableLongBreak, setEnableLongBreak] = useState(
    saved.enableLongBreak ?? true
  )
  const [saved_, setSaved_] = useState(false)

  function handlePreset(preset) {
    setWork(preset.work)
    setRest(preset.rest)
    setRounds(preset.rounds)
    setLongBreak(preset.longBreak)
    setLongBreakAfter(preset.longBreakAfter)
  }

  function handleSave() {
    const config = {
      work,
      rest,
      rounds,
      longBreak,
      longBreakAfter,
      enableLongBreak,
    }
    updateSettings({ customIntervals: config })
    setSaved_(true)
    setTimeout(() => setSaved_(false), 2000)
  }

  function handleApply() {
    handleSave()
    onApply?.({
      work:           work * 60,
      rest:           rest * 60,
      rounds,
      longBreak:      longBreak * 60,
      longBreakAfter,
      enableLongBreak,
    })
  }

  // Total session time calculation
  const totalMins = work * rounds +
    rest * (rounds - 1) +
    (enableLongBreak ? longBreak : 0)

  function formatTotal(mins) {
    if (mins < 60) return `${mins} min`
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }

  return (
    <div className='space-y-4'>

      {/* Quick presets */}
      <div>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide mb-3'>
          Quick Presets
        </p>
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
          {QUICK_PRESETS.map(preset => (
            <button
              key={preset.name}
              onClick={() => handlePreset(preset)}
              className={`flex flex-col items-center gap-1
                p-3 rounded-xl transition-colors text-center
                ${work === preset.work &&
                  rest === preset.rest &&
                  rounds === preset.rounds
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
            >
              <span className='text-xl'>{preset.icon}</span>
              <span className='text-xs font-bold'>
                {preset.name}
              </span>
              <span className='text-xs opacity-70'>
                {preset.work}m / {preset.rest}m
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Work duration */}
      <NumberStepper
        label='Work Duration'
        sublabel='How long each focus block lasts'
        value={work}
        onChange={setWork}
        min={1}
        max={120}
        step={5}
        unit='min'
      />

      {/* Rest duration */}
      <NumberStepper
        label='Short Break'
        sublabel='Rest between focus blocks'
        value={rest}
        onChange={setRest}
        min={1}
        max={30}
        step={1}
        unit='min'
      />

      {/* Rounds */}
      <NumberStepper
        label='Rounds'
        sublabel='Number of work blocks per session'
        value={rounds}
        onChange={setRounds}
        min={1}
        max={12}
        step={1}
        unit='rounds'
      />

      {/* Long break section */}
      <div className='bg-slate-800 rounded-xl p-4 space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <p className='text-sm font-bold text-white'>
              Long Break
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Extended rest after multiple rounds
            </p>
          </div>
          <button
            onClick={() => setEnableLongBreak(e => !e)}
            className={`w-12 h-6 rounded-full transition-all
              relative flex-shrink-0
              ${enableLongBreak
                ? 'bg-indigo-600'
                : 'bg-slate-600'
              }`}
          >
            <div className={`w-5 h-5 bg-white rounded-full
              absolute top-0.5 transition-all
              ${enableLongBreak ? 'left-6' : 'left-0.5'}`}
            />
          </button>
        </div>

        {enableLongBreak && (
          <div className='space-y-3 pt-2 border-t
            border-slate-700'>
            <NumberStepper
              label='Long Break Duration'
              value={longBreak}
              onChange={setLongBreak}
              min={5}
              max={60}
              step={5}
              unit='min'
            />
            <NumberStepper
              label='Long Break After'
              sublabel='Take a long break after this many rounds'
              value={longBreakAfter}
              onChange={setLongBreakAfter}
              min={1}
              max={rounds}
              step={1}
              unit='rounds'
            />
          </div>
        )}
      </div>

      {/* Session summary */}
      <div className='bg-slate-900 rounded-xl p-4'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide mb-3'>
          Session Summary
        </p>
        <div className='grid grid-cols-4 gap-3'>
          <div className='text-center'>
            <p className='text-xl font-black text-indigo-400'>
              {work}m
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Work
            </p>
          </div>
          <div className='text-center'>
            <p className='text-xl font-black text-green-400'>
              {rest}m
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Break
            </p>
          </div>
          <div className='text-center'>
            <p className='text-xl font-black text-amber-400'>
              {rounds}
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Rounds
            </p>
          </div>
          <div className='text-center'>
            <p className='text-xl font-black text-white'>
              {formatTotal(totalMins)}
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Total
            </p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className='flex gap-3'>
        <button
          onClick={handleSave}
          className='flex-1 py-3 bg-slate-800
            hover:bg-slate-700 text-slate-300
            font-bold rounded-xl transition-colors text-sm'
        >
          {saved_ ? '✅ Saved!' : '💾 Save as Default'}
        </button>
        <button
          onClick={handleApply}
          className='flex-1 py-3 bg-indigo-600
            hover:bg-indigo-500 text-white
            font-bold rounded-xl transition-colors text-sm'
        >
          ▶ Apply & Start
        </button>
      </div>
    </div>
  )
}