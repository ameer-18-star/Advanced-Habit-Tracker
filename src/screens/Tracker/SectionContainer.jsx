import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import DraggableHabitCard from './DraggableHabitCard'
import {
  SECTION_LABELS,
  SECTION_COLORS,
} from '../../utils/constants'
import { useAppStore } from '../../store/index'

export default function SectionContainer({
  section,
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
  const { setNodeRef, isOver } = useDroppable({ id: section })
  const settings = useAppStore(s => s.settings)
  const compact  = settings?.compactMode ?? false

  const color          = SECTION_COLORS[section]
  const label          = SECTION_LABELS[section]
  const completedCount = habits.filter(
    h => completions[h.id]?.status === 'completed'
  ).length

  return (
    <div
      className={`rounded-xl border transition-all duration-200
        ${compact ? 'p-3 space-y-2' : 'p-4 space-y-3'}`}
      style={{
        borderColor:     isOver ? color : color + '40',
        backgroundColor: isOver ? color + '15' : color + '08',
        boxShadow:       isOver ? `0 0 0 2px ${color}60` : 'none',
      }}
    >
      {/* Section Header */}
      <div className='flex items-center gap-3'>
        <div
          className='w-3 h-3 rounded-full flex-shrink-0'
          style={{ backgroundColor: color }}
        />
        <h2 className={`font-bold text-white flex-1
          ${compact ? 'text-sm' : 'text-base'}`}>
          {label}
        </h2>
        <div className='flex items-center gap-2'>
          {habits.length > 0 && (
            <span className='text-xs text-slate-400'>
              {completedCount}/{habits.length} done
            </span>
          )}
          <span
            className='text-xs font-medium px-2 py-0.5
              rounded-full'
            style={{
              backgroundColor: color + '20',
              color:           color,
            }}
          >
            {habits.length}
          </span>
        </div>

        {/* Drop here indicator */}
        {isOver && activeId && (
          <span
            className='text-xs font-bold px-2 py-0.5
              rounded-full animate-pulse'
            style={{
              backgroundColor: color + '30',
              color:           color,
            }}
          >
            Drop here
          </span>
        )}
      </div>

      {/* Droppable area */}
      <div
        ref={setNodeRef}
        className={`min-h-[60px]
          ${compact ? 'space-y-1' : 'space-y-2'}`}
      >
        {/* Empty state */}
        {habits.length === 0 && (
          <div
            className='text-center py-6 text-sm rounded-xl
              border-2 border-dashed transition-colors'
            style={{
              borderColor: isOver ? color : '#334155',
              color:       isOver ? color : '#64748B',
            }}
          >
            {isOver
              ? 'Move habit here'
              : 'No habits in this section'
            }
          </div>
        )}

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
      </div>
    </div>
  )
}