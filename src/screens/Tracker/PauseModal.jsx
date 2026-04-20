import { useState } from 'react'
import { format, addDays } from 'date-fns'
import { pauseHabit, resumeHabit } from '../../db/habits.db'
import { useAppStore } from '../../store/index'

const PAUSE_OPTIONS = [
  { days: 1,  label: '1 Day',     icon: '😴' },
  { days: 3,  label: '3 Days',    icon: '🌙' },
  { days: 7,  label: '1 Week',    icon: '📅' },
  { days: 14, label: '2 Weeks',   icon: '🗓️' },
  { days: 30, label: '1 Month',   icon: '⏸️' },
]

export default function PauseModal({
  habit,
  isOpen,
  onClose,
  onUpdate,
}) {
  const [selected, setSelected] = useState(null)
  const [saving, setSaving]     = useState(false)
  const addToast = useAppStore(s => s.addToast)

  if (!isOpen || !habit) return null

  const isPaused    = habit.is_paused
  const pausedUntil = habit.paused_until
    ? format(
        new Date(habit.paused_until + 'T00:00:00'),
        'MMM d, yyyy'
      )
    : null

  async function handlePause() {
    if (!selected) return
    setSaving(true)
    try {
      const until = format(
        addDays(new Date(), selected.days),
        'yyyy-MM-dd'
      )
      await pauseHabit(habit.id, until)
      addToast({
        type: 'info',
        message: `⏸️ ${habit.name} paused until ${format(
          addDays(new Date(), selected.days),
          'MMM d'
        )}`,
        icon: '⏸️',
      })
      onClose()
      onUpdate()
    } catch (err) {
      console.error('Pause error:', err)
    } finally {
      setSaving(false)
    }
  }

  async function handleResume() {
    setSaving(true)
    try {
      await resumeHabit(habit.id)
      addToast({
        type: 'success',
        message: `▶️ ${habit.name} resumed!`,
        icon: '▶️',
      })
      onClose()
      onUpdate()
    } catch (err) {
      console.error('Resume error:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className='fixed inset-0 bg-black/60 backdrop-blur-sm z-50'
        onClick={onClose}
      />

      {/* Modal */}
      <div className='fixed inset-0 z-50 flex items-center
        justify-center p-4 pointer-events-none'>
        <div
          className='bg-slate-900 border border-slate-700
            rounded-2xl shadow-2xl w-full max-w-sm
            pointer-events-auto animate-fade-in-up'
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className='flex items-center justify-between
            p-5 border-b border-slate-800'>
            <div>
              <h3 className='font-bold text-white'>
                {isPaused ? '▶️ Resume Habit' : '⏸️ Pause Habit'}
              </h3>
              <p className='text-slate-400 text-sm mt-0.5'>
                {habit.icon} {habit.name}
              </p>
            </div>
            <button
              onClick={onClose}
              className='text-slate-400 hover:text-white
                transition-colors text-2xl leading-none'
            >
              ✕
            </button>
          </div>

          <div className='p-5 space-y-4'>

            {/* Already paused state */}
            {isPaused ? (
              <div className='space-y-4'>
                <div className='bg-amber-900/20 border
                  border-amber-800/40 rounded-xl p-4 text-center'>
                  <p className='text-amber-400 font-bold text-lg'>
                    ⏸️ Currently Paused
                  </p>
                  {pausedUntil && (
                    <p className='text-slate-400 text-sm mt-1'>
                      Resumes on {pausedUntil}
                    </p>
                  )}
                </div>

                <p className='text-slate-400 text-sm text-center'>
                  Your streak is safe while paused.
                  Resume early anytime.
                </p>

                <button
                  onClick={handleResume}
                  disabled={saving}
                  className='w-full py-3 bg-green-600
                    hover:bg-green-500 text-white font-bold
                    rounded-xl transition-colors
                    disabled:opacity-50'
                >
                  {saving ? '⏳ Resuming...' : '▶️ Resume Now'}
                </button>
              </div>
            ) : (
              /* Pause duration picker */
              <div className='space-y-4'>
                <p className='text-slate-400 text-sm'>
                  The habit will be hidden from your tracker
                  and your streak will be preserved.
                </p>

                {/* Duration options */}
                <div className='space-y-2'>
                  {PAUSE_OPTIONS.map(opt => (
                    <button
                      key={opt.days}
                      onClick={() => setSelected(opt)}
                      className={`w-full flex items-center gap-3
                        px-4 py-3 rounded-xl border-2 transition-all
                        text-left
                        ${selected?.days === opt.days
                          ? 'border-indigo-500 bg-indigo-900/20'
                          : 'border-slate-700 hover:border-slate-600 bg-slate-800/50'
                        }`}
                    >
                      <span className='text-2xl'>{opt.icon}</span>
                      <div className='flex-1'>
                        <p className='font-medium text-white text-sm'>
                          {opt.label}
                        </p>
                        <p className='text-xs text-slate-400'>
                          Until {format(
                            addDays(new Date(), opt.days),
                            'EEEE, MMM d'
                          )}
                        </p>
                      </div>
                      {selected?.days === opt.days && (
                        <span className='text-indigo-400 text-lg'>
                          ●
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Confirm button */}
                <button
                  onClick={handlePause}
                  disabled={!selected || saving}
                  className='w-full py-3 bg-amber-600
                    hover:bg-amber-500 text-white font-bold
                    rounded-xl transition-colors
                    disabled:opacity-40 disabled:cursor-not-allowed'
                >
                  {saving
                    ? '⏳ Pausing...'
                    : selected
                      ? `⏸️ Pause for ${selected.label}`
                      : '⏸️ Select a duration'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}