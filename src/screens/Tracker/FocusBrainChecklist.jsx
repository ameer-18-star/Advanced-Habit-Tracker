import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { db } from '../../db/database'
import { format } from 'date-fns'

const CHECKLIST_ITEMS = [
  {
    id:      'no_phone',
    emoji:   '📵',
    label:   'No phone first 10 min',
    desc:    'Start with a clear mind',
    color:   '#6366f1',
  },
  {
    id:      'rule_of_3',
    emoji:   '⚡',
    label:   'Set your Rule of 3',
    desc:    'Pick 3 intentions for today',
    color:   '#8b5cf6',
  },
  {
    id:      'move',
    emoji:   '🏃',
    label:   'Move for 5 minutes',
    desc:    'Wake up your body and brain',
    color:   '#10b981',
  },
  {
    id:      'focus_zone',
    emoji:   '🎯',
    label:   'Set your focus zone',
    desc:    'Silence notifications, clear tabs',
    color:   '#f59e0b',
  },
]

export default function FocusBrainChecklist() {
  const { settings } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [checked,   setChecked]   = useState({})
  const [dismissed, setDismissed] = useState(false)
  const [loading,   setLoading]   = useState(true)

  const today = format(new Date(), 'yyyy-MM-dd')
  const hour  = new Date().getHours()

  // Disappears after noon (12:00)
  const isPastNoon = hour >= 12

  useEffect(() => {
    async function load() {
      try {
        const record = await db.settings.get(
          `focus-brain:${today}`
        )
        if (record) {
          setChecked(record.checked || {})
          setDismissed(record.dismissed || false)
        }
      } catch {}
      setLoading(false)
    }
    load()
  }, [today])

  async function save(newChecked, newDismissed = dismissed) {
    await db.settings.put({
      id:        `focus-brain:${today}`,
      date:      today,
      checked:   newChecked,
      dismissed: newDismissed,
    })
  }

  async function handleCheck(id) {
    const next = { ...checked, [id]: !checked[id] }
    setChecked(next)
    await save(next)
  }

  async function handleDismiss() {
    setDismissed(true)
    await save(checked, true)
  }

  if (loading) return null

  // Hide after noon or if dismissed
  if (isPastNoon || dismissed) return null

  const doneCount = CHECKLIST_ITEMS.filter(
    i => checked[i.id]
  ).length
  const allDone   = doneCount === CHECKLIST_ITEMS.length
  const pct       = Math.round(
    (doneCount / CHECKLIST_ITEMS.length) * 100
  )

  return (
    <div
      className='rounded-xl border overflow-hidden'
      style={{
        backgroundColor: '#0f0c2908',
        borderColor:     '#4338ca30',
      }}
    >
      {/* Header */}
      <div
        className='px-4 py-3 flex items-center
          justify-between'
        style={{ backgroundColor: '#4338ca12' }}
      >
        <div className='flex items-center gap-2'>
          <span className='text-xl'>🧘</span>
          <div>
            <p className='text-sm font-bold text-indigo-300'>
              Focus Brain Morning Checklist
            </p>
            <p className='text-xs text-slate-500'>
              {allDone
                ? '✨ Brain primed for deep work!'
                : `${doneCount}/${CHECKLIST_ITEMS.length} done · Disappears at noon`
              }
            </p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className='text-slate-600 hover:text-slate-400
            text-sm transition-colors ml-2'
          title='Dismiss for today'
        >
          ✕
        </button>
      </div>

      {/* Progress bar */}
      <div className='h-1 bg-slate-800'>
        <div
          className='h-full transition-all duration-500'
          style={{
            width:           `${pct}%`,
            backgroundColor: allDone ? '#22c55e' : '#6366f1',
          }}
        />
      </div>

      {/* Checklist items */}
      <div className='p-3 space-y-2'>
        {CHECKLIST_ITEMS.map(item => {
          const done = checked[item.id] || false
          return (
            <button
              key={item.id}
              onClick={() => handleCheck(item.id)}
              className={`w-full flex items-center gap-3
                p-3 rounded-xl text-left transition-all
                border
                ${done
                  ? 'opacity-60'
                  : 'hover:border-slate-600'
                }`}
              style={{
                backgroundColor: done
                  ? item.color + '10'
                  : '#1e293b',
                borderColor: done
                  ? item.color + '40'
                  : '#334155',
              }}
            >
              {/* Checkbox */}
              <div
                className={`w-6 h-6 rounded-full border-2
                  flex items-center justify-center
                  flex-shrink-0 transition-all
                  ${done ? 'text-white' : ''}`}
                style={{
                  backgroundColor: done
                    ? item.color
                    : 'transparent',
                  borderColor: done
                    ? item.color
                    : '#475569',
                }}
              >
                {done && (
                  <span className='text-xs font-black'>
                    ✓
                  </span>
                )}
              </div>

              {/* Emoji */}
              <span className='text-xl flex-shrink-0'>
                {item.emoji}
              </span>

              {/* Text */}
              <div className='flex-1 min-w-0'>
                <p
                  className={`text-sm font-bold
                    ${done
                      ? 'line-through text-slate-500'
                      : 'text-white'
                    }`}
                >
                  {item.label}
                </p>
                <p className='text-xs text-slate-500 mt-0.5'>
                  {item.desc}
                </p>
              </div>

              {/* Color accent dot */}
              <div
                className='w-2 h-2 rounded-full
                  flex-shrink-0'
                style={{
                  backgroundColor: done
                    ? item.color
                    : '#334155',
                }}
              />
            </button>
          )
        })}
      </div>

      {/* All done message */}
      {allDone && (
        <div
          className='px-4 py-3 text-center'
          style={{ backgroundColor: '#16a34a10' }}
        >
          <p className='text-sm font-bold text-green-400'>
            🧠 Brain fully primed — go do deep work!
          </p>
        </div>
      )}
    </div>
  )
}