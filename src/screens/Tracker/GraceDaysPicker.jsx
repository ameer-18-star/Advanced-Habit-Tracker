import { useState } from 'react'
import { setGraceDays } from '../../db/habits.db'
import { useAppStore } from '../../store/index'

const OPTIONS = [
  {
    value: 0,
    label: 'Off',
    desc:  'Streak breaks on any missed day',
    icon:  '❌',
  },
  {
    value: 1,
    label: '1 Day',
    desc:  'One missed day forgiven',
    icon:  '🛡️',
  },
  {
    value: 2,
    label: '2 Days',
    desc:  'Two missed days forgiven',
    icon:  '🛡️🛡️',
  },
  {
    value: 3,
    label: '3 Days',
    desc:  'Three missed days forgiven',
    icon:  '🛡️🛡️🛡️',
  },
]

export default function GraceDaysPicker({
  habit,
  onClose,
  onUpdate,
}) {
  const { addToast }  = useAppStore()
  const [saving, setSaving] = useState(false)
  const current = habit.grace_days || 0

  async function handleSelect(value) {
    setSaving(true)
    try {
      await setGraceDays(habit.id, value)
      addToast({
        type:    'success',
        message: value === 0
          ? `Grace days disabled for ${habit.name}`
          : `🛡️ ${value} grace day${value > 1 ? 's' : ''} set for ${habit.name}`,
        icon: value === 0 ? '❌' : '🛡️',
      })
      onUpdate()
      onClose()
    } catch (err) {
      console.error('Grace days error:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className='fixed inset-0 bg-black/60 z-50'
        onClick={onClose}
      />

      {/* Modal */}
      <div className='fixed inset-0 z-50 flex items-center
        justify-center p-4 pointer-events-none'>
        <div className='bg-slate-900 border border-slate-700
          rounded-2xl shadow-2xl w-full max-w-sm
          pointer-events-auto animate-fade-in-up'>

          {/* Header */}
          <div className='flex items-center justify-between
            p-5 border-b border-slate-800'>
            <div>
              <h3 className='font-bold text-white'>
                Grace Days
              </h3>
              <p className='text-xs text-slate-400 mt-0.5'>
                {habit.icon} {habit.name}
              </p>
            </div>
            <button
              onClick={onClose}
              className='text-slate-400 hover:text-white
                transition-colors text-xl'
            >
              ✕
            </button>
          </div>

          {/* Explanation */}
          <div className='px-5 pt-4'>
            <p className='text-xs text-slate-400 leading-relaxed'>
              Grace days protect your streak when life gets busy.
              If you miss a day your streak is preserved until
              the grace period expires.
            </p>
          </div>

          {/* Options */}
          <div className='p-5 space-y-2'>
            {OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => handleSelect(opt.value)}
                disabled={saving}
                className={`w-full flex items-center gap-4
                  p-4 rounded-xl text-left transition-all
                  ${current === opt.value
                    ? 'bg-indigo-600 border border-indigo-500'
                    : 'bg-slate-800 hover:bg-slate-700 border border-transparent'
                  }`}
              >
                <span className='text-xl w-12 flex-shrink-0'>
                  {opt.icon}
                </span>
                <div className='flex-1'>
                  <p className={`font-bold text-sm
                    ${current === opt.value
                      ? 'text-white'
                      : 'text-slate-200'
                    }`}>
                    {opt.label}
                  </p>
                  <p className={`text-xs mt-0.5
                    ${current === opt.value
                      ? 'text-indigo-200'
                      : 'text-slate-400'
                    }`}>
                    {opt.desc}
                  </p>
                </div>
                {current === opt.value && (
                  <span className='text-white text-sm
                    flex-shrink-0'>
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}