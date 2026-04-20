import { useState, useEffect, useRef } from 'react'
import { createHabit } from '../../db/habits.db'
import { useAppStore } from '../../store/index'
import { SECTION_LABELS, SECTION_COLORS } from '../../utils/constants'

const QUICK_ICONS = [
  '📌','💪','🧘','📚','💧','🏃','✍️','🎯',
  '😴','☕','🥗','🎨','💰','⚡','🌱','🔥',
]

const SECTIONS = [
  { value: 'have_to_do', label: 'Have To Do' },
  { value: 'need_to_do', label: 'Need To Do' },
  { value: 'would_do',   label: 'Would Do'   },
]

export default function QuickAddButton({ onAdd }) {
  const [isOpen, setIsOpen]       = useState(false)
  const [name, setName]           = useState('')
  const [section, setSection]     = useState('need_to_do')
  const [icon, setIcon]           = useState('📌')
  const [saving, setSaving]       = useState(false)
  const [showIcons, setShowIcons] = useState(false)

  const addToast  = useAppStore(s => s.addToast)
  const inputRef  = useRef(null)

  // Auto focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
    } else {
      // Reset form on close
      setName('')
      setSection('need_to_do')
      setIcon('📌')
      setShowIcons(false)
    }
  }, [isOpen])

  // Close on Escape
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  async function handleAdd() {
    if (!name.trim()) {
      inputRef.current?.focus()
      return
    }

    setSaving(true)
    try {
      await createHabit({
        name: name.trim(),
        section,
        icon,
        type: 'daily_habit',
        frequency_type: 'daily',
        frequency_config: {},
        evaluation_type: 'yes_no',
        evaluation_config: {},
        duration_minutes: 30,
        priority: 'medium',
        start_date: new Date().toISOString().split('T')[0],
        color: '#4F46E5',
      })

      addToast({
        type: 'success',
        message: `${icon} ${name.trim()} added!`,
        icon: '🎉',
      })

      setIsOpen(false)
      onAdd()
    } catch (err) {
      console.error('Quick add error:', err)
      addToast({
        type: 'error',
        message: 'Could not add habit. Try again.',
        icon: '❌',
      })
    } finally {
      setSaving(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleAdd()
  }

  const sectionColor = SECTION_COLORS[section]

  return (
    <>
      {/* Backdrop — closes popup when clicking outside */}
      {isOpen && (
        <div
          className='fixed inset-0 z-40'
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Floating container */}
      <div className='fixed bottom-24 right-6 z-50 flex
        flex-col items-end gap-3'>

        {/* Quick Add Popup */}
        {isOpen && (
          <div
            className='bg-slate-900 border border-slate-700
              rounded-2xl shadow-2xl p-4 w-72
              animate-fade-in-up'
            onClick={e => e.stopPropagation()}
          >
            <p className='text-white font-bold text-sm mb-3'>
              ⚡ Quick Add Habit
            </p>

            {/* Name Input */}
            <input
              ref={inputRef}
              type='text'
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Habit name...'
              maxLength={60}
              className='w-full bg-slate-800 border border-slate-700
                rounded-xl px-3 py-2 text-white text-sm
                placeholder-slate-500 focus:outline-none
                focus:border-indigo-500 mb-3'
            />

            {/* Icon picker toggle */}
            <div className='flex items-center gap-2 mb-3'>
              <button
                onClick={() => setShowIcons(v => !v)}
                className='flex items-center gap-2 bg-slate-800
                  hover:bg-slate-700 border border-slate-700
                  rounded-xl px-3 py-1.5 transition-colors'
              >
                <span className='text-xl'>{icon}</span>
                <span className='text-xs text-slate-400'>
                  {showIcons ? 'Hide' : 'Icon'}
                </span>
              </button>

              {/* Section selector */}
              <div className='flex gap-1 flex-1'>
                {SECTIONS.map(s => (
                  <button
                    key={s.value}
                    onClick={() => setSection(s.value)}
                    className='flex-1 py-1.5 rounded-lg text-xs
                      font-medium transition-all'
                    style={
                      section === s.value
                        ? {
                            backgroundColor:
                              SECTION_COLORS[s.value],
                            color: '#fff',
                          }
                        : {
                            backgroundColor: '#1e293b',
                            color: '#64748b',
                          }
                    }
                  >
                    {s.value === 'have_to_do' ? 'Must' :
                     s.value === 'need_to_do' ? 'Need' :
                     'Want'}
                  </button>
                ))}
              </div>
            </div>

            {/* Icon grid */}
            {showIcons && (
              <div className='flex flex-wrap gap-1 mb-3
                bg-slate-800 rounded-xl p-2'>
                {QUICK_ICONS.map(ic => (
                  <button
                    key={ic}
                    onClick={() => {
                      setIcon(ic)
                      setShowIcons(false)
                    }}
                    className={`text-xl p-1.5 rounded-lg
                      transition-all
                      ${icon === ic
                        ? 'bg-indigo-900 ring-2 ring-indigo-500'
                        : 'hover:bg-slate-700'
                      }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            )}

            {/* Section preview label */}
            <div
              className='text-xs font-medium px-2 py-1
                rounded-lg mb-3 inline-block'
              style={{
                backgroundColor: sectionColor + '20',
                color: sectionColor,
              }}
            >
              {SECTION_LABELS[section]}
            </div>

            {/* Add button */}
            <button
              onClick={handleAdd}
              disabled={saving || !name.trim()}
              className='w-full py-2 rounded-xl font-bold text-sm
                text-white transition-all
                disabled:opacity-40 disabled:cursor-not-allowed'
              style={{ backgroundColor: sectionColor }}
            >
              {saving ? '⏳ Adding...' : '➕ Add Habit'}
            </button>

            {/* Hint */}
            <p className='text-xs text-slate-600 text-center mt-2'>
              Press Enter to add · Esc to close
            </p>
          </div>
        )}

        {/* Floating Button */}
        <button
          onClick={() => setIsOpen(v => !v)}
          className={`w-14 h-14 rounded-full shadow-2xl
            flex items-center justify-center text-2xl
            transition-all duration-300 font-bold
            ${isOpen
              ? 'bg-slate-700 rotate-45 scale-110'
              : 'bg-indigo-600 hover:bg-indigo-500 hover:scale-110'
            }`}
          title='Quick add habit'
        >
          +
        </button>
      </div>
    </>
  )
}