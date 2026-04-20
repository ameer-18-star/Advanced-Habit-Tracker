import { useState } from 'react'
import {
  setHabitDependency,
  removeHabitDependency,
} from '../../db/habits.db'
import { useAppStore } from '../../store/index'
import { SECTION_LABELS, SECTION_COLORS } from '../../utils/constants'

/**
 * DependencyPicker
 * Modal that lets users set/remove a habit dependency.
 * "This habit is locked until [prerequisite] is completed."
 *
 * Props:
 *   habit     — the habit whose dependency we're editing
 *   allHabits — array of all active habits
 *   onClose   — close callback
 *   onUpdate  — refresh callback
 */
export default function DependencyPicker({
  habit,
  allHabits,
  onClose,
  onUpdate,
}) {
  const { addToast } = useAppStore()
  const [saving,  setSaving]  = useState(false)
  const [search,  setSearch]  = useState('')
  const [selected, setSelected] = useState(habit.depends_on || null)

  // Can't depend on itself, or create circular dependency
  const eligible = allHabits.filter(h =>
    h.id !== habit.id &&
    h.depends_on !== habit.id   // prevent A→B→A
  )

  const filtered = eligible.filter(h =>
    !search ||
    h.name.toLowerCase().includes(search.toLowerCase())
  )

  // Group by section
  const grouped = filtered.reduce((acc, h) => {
    const s = h.section || 'would_do'
    if (!acc[s]) acc[s] = []
    acc[s].push(h)
    return acc
  }, {})

  async function handleSave() {
    setSaving(true)
    try {
      if (selected) {
        await setHabitDependency(habit.id, selected)
        const prereq = allHabits.find(h => h.id === selected)
        addToast({
          type:    'success',
          message: `🔗 "${habit.name}" now depends on "${prereq?.name}"`,
          icon:    '🔗',
        })
      } else {
        await removeHabitDependency(habit.id)
        addToast({
          type:    'success',
          message: `🔓 Dependency removed from "${habit.name}"`,
          icon:    '🔓',
        })
      }
      onUpdate?.()
      onClose()
    } catch (err) {
      console.error('Dependency save error:', err)
      addToast({
        type:    'error',
        message: 'Failed to save dependency.',
        icon:    '❌',
      })
    } finally {
      setSaving(false)
    }
  }

  const currentPrereq = allHabits.find(h => h.id === habit.depends_on)
  const selectedPrereq = allHabits.find(h => h.id === selected)

  return (
    <div
      className='fixed inset-0 z-[9999] flex items-center
        justify-center px-4'
      style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className='w-full max-w-md bg-slate-900
        border border-slate-700 rounded-2xl overflow-hidden
        shadow-2xl'>

        {/* Header */}
        <div className='px-5 py-4 border-b border-slate-800
          flex items-center justify-between'>
          <div>
            <h2 className='font-black text-white text-base'>
              🔗 Set Dependency
            </h2>
            <p className='text-xs text-slate-400 mt-0.5'>
              Lock{' '}
              <span className='text-indigo-400 font-bold'>
                {habit.icon} {habit.name}
              </span>{' '}
              until another habit is completed
            </p>
          </div>
          <button
            onClick={onClose}
            className='text-slate-500 hover:text-white
              transition-colors text-lg'
          >
            ✕
          </button>
        </div>

        {/* How it works */}
        <div
          className='mx-5 mt-4 px-4 py-3 rounded-xl text-xs
            text-slate-400 leading-relaxed'
          style={{
            backgroundColor: '#1e1b4b20',
            borderLeft: '3px solid #6366f1',
          }}
        >
          💡 When a dependency is set, this habit will show a{' '}
          <span className='text-slate-300'>🔒 locked overlay</span>{' '}
          until the prerequisite habit is marked complete for the day.
        </div>

        {/* Current dependency status */}
        {currentPrereq && (
          <div className='mx-5 mt-3 flex items-center gap-3
            p-3 bg-indigo-900/20 border border-indigo-800/40
            rounded-xl'>
            <span className='text-indigo-400 text-sm'>🔗</span>
            <div className='flex-1 min-w-0'>
              <p className='text-xs text-slate-400'>
                Currently depends on:
              </p>
              <p className='text-sm font-bold text-white truncate'>
                {currentPrereq.icon} {currentPrereq.name}
              </p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className='px-5 mt-4'>
          <div className='relative'>
            <span className='absolute left-3 top-1/2
              -translate-y-1/2 text-slate-400 text-sm'>
              🔍
            </span>
            <input
              type='text'
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder='Search habits...'
              className='w-full bg-slate-800 border
                border-slate-700 rounded-xl pl-9 pr-4 py-2.5
                text-white text-sm placeholder-slate-500
                focus:outline-none focus:border-indigo-500
                transition-colors'
              autoFocus
            />
          </div>
        </div>

        {/* Habit list */}
        <div className='px-5 py-3 max-h-64 overflow-y-auto
          space-y-4'>

          {/* No dependency option */}
          <button
            onClick={() => setSelected(null)}
            className={`w-full flex items-center gap-3 p-3
              rounded-xl border-2 text-left transition-all
              ${selected === null
                ? 'border-green-500 bg-green-900/20'
                : 'border-slate-700 hover:border-slate-600 bg-slate-800/30'
              }`}
          >
            <div
              className='w-9 h-9 rounded-full bg-slate-700
                flex items-center justify-center text-lg
                flex-shrink-0'
            >
              🔓
            </div>
            <div>
              <p className='text-sm font-bold text-white'>
                No dependency
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Habit is always available
              </p>
            </div>
            {selected === null && (
              <span className='ml-auto text-green-400
                text-lg flex-shrink-0'>
                ●
              </span>
            )}
          </button>

          {/* Grouped habits */}
          {Object.entries(grouped).map(([section, sectionHabits]) => (
            <div key={section}>
              <p
                className='text-xs font-bold uppercase
                  tracking-widest mb-2 px-1'
                style={{ color: SECTION_COLORS[section] || '#64748b' }}
              >
                {SECTION_LABELS[section] || section}
              </p>
              <div className='space-y-1.5'>
                {sectionHabits.map(h => (
                  <button
                    key={h.id}
                    onClick={() => setSelected(h.id)}
                    className={`w-full flex items-center gap-3
                      p-3 rounded-xl border-2 text-left
                      transition-all
                      ${selected === h.id
                        ? 'border-indigo-500 bg-indigo-900/20'
                        : 'border-slate-700/50 hover:border-slate-600 bg-slate-800/30'
                      }`}
                  >
                    <span className='text-2xl flex-shrink-0'>
                      {h.icon || '📌'}
                    </span>
                    <div className='flex-1 min-w-0'>
                      <p className='text-sm font-medium
                        text-white truncate'>
                        {h.name}
                      </p>
                      <div className='flex items-center
                        gap-2 mt-0.5'>
                        {h.streak_current > 0 && (
                          <span className='text-xs
                            text-orange-400'>
                            🔥 {h.streak_current}
                          </span>
                        )}
                        <span className='text-xs
                          text-slate-500 capitalize'>
                          {h.evaluation_type?.replace('_', '/')}
                        </span>
                      </div>
                    </div>
                    {selected === h.id && (
                      <span className='text-indigo-400
                        text-lg flex-shrink-0'>
                        ●
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && eligible.length > 0 && (
            <p className='text-center text-slate-500
              text-sm py-4'>
              No habits match your search
            </p>
          )}

          {eligible.length === 0 && (
            <p className='text-center text-slate-500
              text-sm py-4'>
              No other habits to depend on yet
            </p>
          )}
        </div>

        {/* Selected preview */}
        {selected && selectedPrereq && (
          <div className='mx-5 mb-3 p-3 bg-slate-800/60
            border border-slate-700/50 rounded-xl'>
            <p className='text-xs text-slate-400 mb-1'>
              Result:
            </p>
            <p className='text-sm text-white font-medium
              leading-relaxed'>
              <span className='text-slate-400'>
                {habit.icon} {habit.name}
              </span>
              <span className='text-slate-600 mx-2'>→</span>
              <span className='text-indigo-400'>
                unlocks after
              </span>
              <span className='text-slate-600 mx-2'>→</span>
              <span className='text-green-400'>
                {selectedPrereq.icon} {selectedPrereq.name}
              </span>
              <span className='text-slate-500'>
                {' '}is completed
              </span>
            </p>
          </div>
        )}

        {/* Footer */}
        <div className='px-5 pb-5 flex gap-3
          border-t border-slate-800 pt-4'>
          <button
            onClick={onClose}
            className='flex-1 py-3 bg-slate-800
              hover:bg-slate-700 text-slate-300
              rounded-xl font-bold text-sm
              transition-colors'
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || selected === habit.depends_on}
            className='flex-1 py-3 bg-indigo-600
              hover:bg-indigo-500 text-white rounded-xl
              font-bold text-sm transition-colors
              disabled:opacity-40'
          >
            {saving ? '⏳ Saving...' : '💾 Save'}
          </button>
        </div>
      </div>
    </div>
  )
}