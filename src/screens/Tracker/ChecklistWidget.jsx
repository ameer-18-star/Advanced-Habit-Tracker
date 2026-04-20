import { useState, useEffect } from 'react'
import { logCompletion } from '../../db/completions.db'
import { useAppStore } from '../../store/index'
import { useCompletionAnimation } from '../../components/ui/CompletionAnimation'

export default function ChecklistWidget({
  habit,
  completion,
  onUpdate,
}) {
  const addToast = useAppStore(s => s.addToast)
  const selectedDate = useAppStore(s => s.selectedDate)
  const { fireConfetti } = useCompletionAnimation()

  // Load saved checklist state from completion record
  // or fall back to habit's default config
  const defaultItems = (habit.evaluation_config?.items || []).map(
    item => ({ ...item, done: false })
  )

  const [items, setItems] = useState(() => {
    if (completion?.value_checklist?.length) {
      return completion.value_checklist
    }
    return defaultItems
  })

  // Sync if completion changes from outside
  useEffect(() => {
    if (completion?.value_checklist?.length) {
      setItems(completion.value_checklist)
    } else {
      setItems(defaultItems)
    }
  }, [completion])

  const totalItems = items.length
  const doneItems  = items.filter(i => i.done).length
  const allDone    = totalItems > 0 && doneItems === totalItems
  const progress   = totalItems > 0
    ? Math.round((doneItems / totalItems) * 100)
    : 0

  async function toggleItem(index) {
    const updated = items.map((item, i) =>
      i === index ? { ...item, done: !item.done } : item
    )
    setItems(updated)

    const nowAllDone = updated.every(i => i.done)
    const wasAllDone = items.every(i => i.done)

    // Save to DB
    await logCompletion(habit.id, selectedDate, {
      status: nowAllDone ? 'completed' : 'pending',
      completed_at: nowAllDone ? new Date().toISOString() : null,
      value_checklist: updated,
    })

    // Fire confetti only when ALL items just got ticked
    if (nowAllDone && !wasAllDone) {
      fireConfetti(null)
      addToast({
        type: 'success',
        message: `🎉 ${habit.name} — all done!`,
        icon: '✅',
      })
    }

    onUpdate()
  }

  async function resetAll() {
    const reset = items.map(i => ({ ...i, done: false }))
    setItems(reset)
    await logCompletion(habit.id, selectedDate, {
      status: 'pending',
      completed_at: null,
      value_checklist: reset,
    })
    onUpdate()
  }

  if (totalItems === 0) {
    return (
      <p className='text-xs text-slate-500 mt-2'>
        No checklist items configured
      </p>
    )
  }

  return (
    <div className='mt-2 space-y-1.5'>

      {/* Progress bar */}
      <div className='flex items-center gap-2'>
        <div className='flex-1 h-1.5 bg-slate-700 rounded-full
          overflow-hidden'>
          <div
            className='h-1.5 rounded-full transition-all duration-500'
            style={{
              width: `${progress}%`,
              backgroundColor: allDone ? '#16a34a' : '#4f46e5',
            }}
          />
        </div>
        <span className='text-xs text-slate-400 flex-shrink-0'>
          {doneItems}/{totalItems}
        </span>
        {allDone && (
          <button
            onClick={resetAll}
            className='text-xs text-slate-500 hover:text-slate-300
              transition-colors flex-shrink-0'
            title='Reset checklist'
          >
            ↺
          </button>
        )}
      </div>

      {/* Checklist items */}
      {items.map((item, i) => (
        <button
          key={i}
          onClick={() => toggleItem(i)}
          className={`w-full flex items-center gap-2.5 px-2 py-1.5
            rounded-lg text-left transition-all group
            ${item.done
              ? 'bg-green-900/20 hover:bg-green-900/30'
              : 'bg-slate-700/50 hover:bg-slate-700'
            }`}
        >
          {/* Checkbox */}
          <div
            className={`w-4 h-4 rounded flex items-center justify-center
              flex-shrink-0 border transition-all
              ${item.done
                ? 'bg-green-600 border-green-600'
                : 'border-slate-500 group-hover:border-indigo-400'
              }`}
          >
            {item.done && (
              <span className='text-white text-xs leading-none'>
                ✓
              </span>
            )}
          </div>

          {/* Label */}
          <span
            className={`text-xs flex-1 transition-colors
              ${item.done
                ? 'line-through text-slate-500'
                : 'text-slate-300'
              }`}
          >
            {item.label || `Item ${i + 1}`}
          </span>
        </button>
      ))}
    </div>
  )
}