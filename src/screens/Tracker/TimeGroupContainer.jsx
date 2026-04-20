import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  TIME_GROUP_LABELS,
  TIME_GROUP_COLORS,
} from '../../utils/constants'
import DraggableHabitCard from './DraggableHabitCard'

export default function TimeGroupContainer({
  group,
  habits,
  completions,
  onUpdate,
  activeId,
  bulkMode       = false,
  selectedIds    = new Set(),
  onToggleSelect,
  completedToday = {},
  allHabits      = [],
}) {
  const { setNodeRef, isOver } = useDroppable({ id: group })

  const label = TIME_GROUP_LABELS[group]
  const color = TIME_GROUP_COLORS[group]

  const completedCount = habits.filter(
    h => completions[h.id]?.status === 'completed'
  ).length
  const skippedCount = habits.filter(
    h => completions[h.id]?.status === 'skipped'
  ).length

  if (habits.length === 0) return null

  return (
    <div
      className={`rounded-2xl border transition-all duration-200
        ${isOver
          ? 'border-indigo-500/60 bg-indigo-950/20'
          : 'border-slate-800 bg-slate-900/30'
        }`}
    >
      {/* Group header */}
      <div className='flex items-center justify-between
        px-4 py-3 border-b border-slate-800'>
        <div className='flex items-center gap-3'>
          <div
            className='w-2 h-6 rounded-full flex-shrink-0'
            style={{ backgroundColor: color }}
          />
          <div>
            <h3 className='font-bold text-white text-sm'>
              {label}
            </h3>
            <p className='text-xs text-slate-500 mt-0.5'>
              {completedCount} of {habits.length - skippedCount} done
              {skippedCount > 0 && (
                <span className='text-amber-600 ml-1'>
                  · {skippedCount} skipped
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Mini progress bar */}
        <div className='flex items-center gap-2'>
          <div className='w-20 h-1.5 bg-slate-800 rounded-full
            overflow-hidden'>
            <div
              className='h-1.5 rounded-full transition-all duration-500'
              style={{
                backgroundColor: color,
                width: habits.length > 0
                  ? `${(completedCount / (habits.length - skippedCount || 1)) * 100}%`
                  : '0%',
              }}
            />
          </div>
          <span className='text-xs text-slate-500'>
            {habits.length - skippedCount > 0
              ? `${Math.round((completedCount / (habits.length - skippedCount)) * 100)}%`
              : '—'
            }
          </span>
        </div>
      </div>

      {/* Habit list */}
      <div ref={setNodeRef} className='p-3 space-y-2 min-h-[60px]'>
        <SortableContext
          items={habits.map(h => h.id)}
          strategy={verticalListSortingStrategy}
        >
{habits.map(habit => (
            <DraggableHabitCard
              key={habit.id}
              habit={habit}
              completion={completions[habit.id]}
              allCompletions={completions[habit.id]
                ? [completions[habit.id]]
                : []
              }
              onUpdate={onUpdate}
              bulkMode={bulkMode}
              isSelected={selectedIds.has(habit.id)}
              onToggleSelect={onToggleSelect}
              completedToday={completedToday}
              allHabits={allHabits}
            />
          ))}
        </SortableContext>

        {isOver && (
          <div className='text-center py-3 text-xs
            text-indigo-400 animate-pulse'>
            Drop here
          </div>
        )}
      </div>
    </div>
  )
}