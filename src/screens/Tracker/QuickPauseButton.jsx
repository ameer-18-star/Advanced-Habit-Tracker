import { useState } from 'react'
import { format, addDays } from 'date-fns'
import { pauseHabit, resumeHabit } from '../../db/habits.db'
import { useAppStore } from '../../store/index'

const PAUSE_OPTIONS = [
  { days: 1,  label: '1 Day',   icon: '😴' },
  { days: 3,  label: '3 Days',  icon: '🌙' },
  { days: 7,  label: '1 Week',  icon: '📅' },
  { days: 14, label: '2 Weeks', icon: '🗓️' },
  { days: 30, label: '1 Month', icon: '⏸️' },
]

/**
 * QuickPauseButton — a self-contained pause/resume toggle
 * that renders a small ⏸ icon button on the habit card.
 * On click it shows an inline popover (no modal needed).
 *
 * Usage in DraggableHabitCard:
 *   import QuickPauseButton from './QuickPauseButton'
 *   <QuickPauseButton habit={habit} onUpdate={onUpdate} />
 */
export default function QuickPauseButton({ habit, onUpdate }) {
  const [open,   setOpen]   = useState(false)
  const [saving, setSaving] = useState(false)
  const addToast = useAppStore(s => s.addToast)

  const isPaused = habit.is_paused

  async function handlePause(opt) {
    setSaving(true)
    try {
      const until = format(addDays(new Date(), opt.days), 'yyyy-MM-dd')
      await pauseHabit(habit.id, until)
      addToast({
        type:    'info',
        message: `⏸️ ${habit.name} paused for ${opt.label}`,
        icon:    '⏸️',
      })
      setOpen(false)
      onUpdate?.()
    } catch (err) {
      console.error('QuickPause error:', err)
    } finally {
      setSaving(false)
    }
  }

  async function handleResume() {
    setSaving(true)
    try {
      await resumeHabit(habit.id)
      addToast({
        type:    'success',
        message: `▶️ ${habit.name} resumed!`,
        icon:    '▶️',
      })
      setOpen(false)
      onUpdate?.()
    } catch (err) {
      console.error('QuickResume error:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='relative'>
      {/* Trigger button */}
      <button
        onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
        title={isPaused ? 'Resume habit' : 'Pause habit'}
        className={`p-1.5 rounded-lg transition-colors text-sm
          ${isPaused
            ? 'text-amber-400 bg-amber-400/10 hover:bg-amber-400/20'
            : 'text-slate-500 hover:text-amber-400 hover:bg-slate-700'
          }`}
      >
        {isPaused ? '▶️' : '⏸'}
      </button>

      {/* Popover */}
      {open && (
        <>
          {/* Click-outside backdrop */}
          <div
            className='fixed inset-0 z-40'
            onClick={() => setOpen(false)}
          />

          <div
            className='absolute right-0 top-9 z-50 w-52
              bg-slate-900 border border-slate-700
              rounded-xl shadow-2xl overflow-hidden'
            onClick={e => e.stopPropagation()}
          >
            {isPaused ? (
              /* Resume panel */
              <div className='p-3 space-y-2'>
                <p className='text-xs text-slate-400 font-medium
                  px-1'>
                  Currently paused
                  {habit.paused_until && (
                    <span className='text-amber-400 ml-1'>
                      until {format(
                        new Date(habit.paused_until + 'T00:00:00'),
                        'MMM d'
                      )}
                    </span>
                  )}
                </p>
                <button
                  onClick={handleResume}
                  disabled={saving}
                  className='w-full py-2.5 bg-green-600
                    hover:bg-green-500 text-white text-sm
                    font-bold rounded-lg transition-colors
                    disabled:opacity-50'
                >
                  {saving ? '⏳...' : '▶️ Resume Now'}
                </button>
              </div>
            ) : (
              /* Pause duration panel */
              <div className='p-2'>
                <p className='text-xs text-slate-500 font-medium
                  px-2 py-1'>
                  Pause for how long?
                </p>
                {PAUSE_OPTIONS.map(opt => (
                  <button
                    key={opt.days}
                    onClick={() => handlePause(opt)}
                    disabled={saving}
                    className='w-full flex items-center gap-3
                      px-3 py-2.5 hover:bg-slate-800
                      rounded-lg transition-colors text-left
                      disabled:opacity-50'
                  >
                    <span className='text-base'>{opt.icon}</span>
                    <div className='flex-1'>
                      <p className='text-sm text-white font-medium'>
                        {opt.label}
                      </p>
                      <p className='text-xs text-slate-500'>
                        Until {format(
                          addDays(new Date(), opt.days),
                          'MMM d'
                        )}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}