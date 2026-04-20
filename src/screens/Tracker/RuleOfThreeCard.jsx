import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getRuleOfThree,
  saveRuleOfThree,
} from '../../db/ruleOfThree.db'
import { format } from 'date-fns'

const PLACEHOLDERS = [
  'Most important thing to do today...',
  'Second priority for today...',
  'Third thing to accomplish...',
]

export default function RuleOfThreeCard({ selectedDate }) {
  const { settings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [intentions, setIntentions] = useState(['', '', ''])
  const [saved,      setSaved]      = useState(false)
  const [expanded,   setExpanded]   = useState(false)
  const [loading,    setLoading]    = useState(true)

  const today   = format(new Date(), 'yyyy-MM-dd')
  const isToday = selectedDate === today

  useEffect(() => {
    async function load() {
      const record = await getRuleOfThree(selectedDate)
      if (record?.intentions) {
        setIntentions(record.intentions)
        setSaved(true)
        setExpanded(false)
      } else {
        setIntentions(['', '', ''])
        setSaved(false)
        // Auto-expand if today and not yet set
        setExpanded(isToday)
      }
      setLoading(false)
    }
    load()
  }, [selectedDate])

  function handleChange(index, value) {
    setIntentions(prev => {
      const next = [...prev]
      next[index] = value
      return next
    })
    setSaved(false)
  }

  async function handleSave() {
    const filled = intentions.filter(i => i.trim())
    if (filled.length === 0) return

    await saveRuleOfThree(selectedDate, intentions)
    setSaved(true)
    setExpanded(false)
    addToast({
      type:    'success',
      message: '⚡ Rule of 3 set for today!',
      icon:    '⚡',
    })
  }

  if (loading) return null

  const filledCount = intentions.filter(i => i.trim()).length

  // Collapsed view
  if (saved && !expanded) {
    return (
      <div
        className='rounded-xl border px-4 py-3
          cursor-pointer transition-all
          hover:border-indigo-500/40 group'
        style={{
          backgroundColor: '#1e1b4b10',
          borderColor:     '#4338ca30',
        }}
        onClick={() => setExpanded(true)}
      >
        <div className='flex items-center
          justify-between mb-2'>
          <p className='text-xs font-bold text-indigo-400
            uppercase tracking-wide'>
            ⚡ Rule of 3
          </p>
          {isToday && (
            <span className='text-xs text-slate-600
              group-hover:text-indigo-400 transition-colors'>
              ✏️
            </span>
          )}
        </div>
        <div className='space-y-1'>
          {intentions.map((intention, i) => (
            intention.trim() ? (
              <div key={i}
                className='flex items-center gap-2'>
                <span
                  className='w-4 h-4 rounded-full
                    flex items-center justify-center
                    text-xs font-black text-white
                    flex-shrink-0'
                  style={{ backgroundColor: accent }}
                >
                  {i + 1}
                </span>
                <p className='text-xs text-slate-300 truncate'>
                  {intention}
                </p>
              </div>
            ) : null
          ))}
        </div>
      </div>
    )
  }

  // Expanded / input view
  return (
    <div
      className='card space-y-3'
      style={{
        borderColor: '#4338ca30',
        backgroundColor: '#1e1b4b08',
      }}
    >
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <p className='text-sm font-bold text-indigo-400'>
            ⚡ Rule of 3
          </p>
          <p className='text-xs text-slate-500 mt-0.5'>
            Set your 3 intentions before starting
          </p>
        </div>
        {saved && (
          <button
            onClick={() => setExpanded(false)}
            className='text-slate-500 hover:text-slate-300
              text-sm transition-colors'
          >
            ✕
          </button>
        )}
      </div>

      {/* Three intention inputs */}
      <div className='space-y-2'>
        {intentions.map((intention, i) => (
          <div key={i} className='flex items-center gap-3'>
            <span
              className='w-6 h-6 rounded-full flex items-center
                justify-center text-xs font-black text-white
                flex-shrink-0'
              style={{
                backgroundColor: intention.trim()
                  ? accent
                  : '#334155',
              }}
            >
              {i + 1}
            </span>
            <input
              type='text'
              value={intention}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && i < 2) {
                  document.getElementById(
                    `rot-input-${i + 1}`
                  )?.focus()
                }
                if (e.key === 'Enter' && i === 2) handleSave()
              }}
              id={`rot-input-${i}`}
              placeholder={PLACEHOLDERS[i]}
              disabled={!isToday}
              className='flex-1 bg-slate-800 border
                border-slate-700 rounded-xl px-3 py-2
                text-sm text-white placeholder-slate-600
                focus:outline-none focus:border-indigo-500
                transition-colors disabled:opacity-50
                disabled:cursor-default'
            />
          </div>
        ))}
      </div>

      {/* Save button */}
      {isToday && (
        <button
          onClick={handleSave}
          disabled={filledCount === 0}
          className='w-full py-2.5 rounded-xl font-bold
            text-white text-sm transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed'
          style={{ backgroundColor: accent }}
        >
          {saved
            ? '💾 Update Intentions'
            : `⚡ Set My ${filledCount > 0
                ? filledCount
                : ''
              } Intention${filledCount !== 1 ? 's' : ''}`
          }
        </button>
      )}
    </div>
  )
}