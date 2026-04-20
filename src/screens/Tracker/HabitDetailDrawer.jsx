import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, subDays, eachDayOfInterval, isToday } from 'date-fns'
import Drawer from '../../components/ui/Drawer'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { getCompletionsForHabit } from '../../db/completions.db'
import { archiveHabit, deleteHabit } from '../../db/habits.db'
import { useAppStore } from '../../store/index'
import { SECTION_COLORS, SECTION_LABELS } from '../../utils/constants'
import { getSectionColor } from '../../utils/getSectionColors'
import { getHabitColor } from '../../utils/habitColors'
import { saveTemplate } from '../../db/templates.db'
import NotesTimeline from './NotesTimeline'

// Mini calendar showing last 35 days
function MiniCalendar({ completions, habitId }) {
  const today = new Date()
  const days = eachDayOfInterval({
    start: subDays(today, 34),
    end: today,
  })

  const completedDates = new Set(
    completions
      .filter(c => c.status === 'completed')
      .map(c => c.scheduled_date)
  )

  const skippedDates = new Set(
    completions
      .filter(c => c.status === 'skipped')
      .map(c => c.scheduled_date)
  )

  return (
    <div>
      <p className='text-xs text-slate-400 font-medium mb-2 uppercase
        tracking-wider'>
        Last 35 Days
      </p>
      <div className='grid grid-cols-7 gap-1'>
        {['M','T','W','T','F','S','S'].map((d, i) => (
          <div key={i}
            className='text-center text-xs text-slate-600 pb-1'>
            {d}
          </div>
        ))}
        {days.map(day => {
          const dateStr = format(day, 'yyyy-MM-dd')
          const done = completedDates.has(dateStr)
          const skipped = skippedDates.has(dateStr)
          const today_ = isToday(day)

          return (
            <div
              key={dateStr}
              title={`${format(day, 'MMM d')} — ${
                done ? 'Completed' :
                skipped ? 'Skipped' : 'Not done'
              }`}
              className={`aspect-square rounded-md flex items-center
                justify-center text-xs font-medium transition-all
                ${done
                  ? 'bg-green-600 text-white'
                  : skipped
                    ? 'bg-amber-800/50 text-amber-400'
                    : today_
                      ? 'bg-slate-700 text-white ring-1 ring-indigo-500'
                      : 'bg-slate-800 text-slate-600'
                }`}
            >
              {format(day, 'd')}
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className='flex items-center gap-4 mt-3'>
        <div className='flex items-center gap-1.5'>
          <div className='w-3 h-3 rounded bg-green-600' />
          <span className='text-xs text-slate-400'>Done</span>
        </div>
        <div className='flex items-center gap-1.5'>
          <div className='w-3 h-3 rounded bg-slate-800
            ring-1 ring-indigo-500' />
          <span className='text-xs text-slate-400'>Today</span>
        </div>
        <div className='flex items-center gap-1.5'>
          <div className='w-3 h-3 rounded bg-slate-800' />
          <span className='text-xs text-slate-400'>Missed</span>
        </div>
      </div>
    </div>
  )
}

// Stat card
function StatCard({ label, value, icon, color = 'text-white' }) {
  return (
    <div className='bg-slate-800 rounded-xl p-3 text-center'>
      <div className='text-xl mb-1'>{icon}</div>
      <div className={`text-xl font-bold ${color}`}>{value}</div>
      <div className='text-xs text-slate-400 mt-0.5'>{label}</div>
    </div>
  )
}

export default function HabitDetailDrawer({
  habit,
  isOpen,
  onClose,
  onUpdate,
}) {
  const navigate = useNavigate()
  const addToast   = useAppStore(s => s.addToast)
  const settings   = useAppStore(s => s.settings)

  const [completions, setCompletions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)

  useEffect(() => {
    if (!habit || !isOpen) return
    setLoading(true)

    getCompletionsForHabit(
      habit.id,
      '2000-01-01',
      format(new Date(), 'yyyy-MM-dd')
    ).then(data => {
      setCompletions(data)
      setLoading(false)
    })
  }, [habit, isOpen])

  if (!habit) return null

  const sectionColor = getSectionColor(settings, habit.section)
  const accentColor  = getHabitColor(habit, sectionColor)
  const sectionLabel = SECTION_LABELS[habit.section]

  // Calculate stats
  const completed = completions.filter(c => c.status === 'completed')
  const total = completions.length

  const rate = total > 0
    ? Math.round((completed.length / total) * 100)
    : 0

  // Last 7 days rate
  const weekAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd')
  const weekCompletions = completions.filter(
    c => c.scheduled_date >= weekAgo
  )
  const weekDone = weekCompletions.filter(
    c => c.status === 'completed'
  ).length
  const weekRate = weekCompletions.length > 0
    ? Math.round((weekDone / weekCompletions.length) * 100)
    : 0

  // Last 30 days rate
  const monthAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd')
  const monthCompletions = completions.filter(
    c => c.scheduled_date >= monthAgo
  )
  const monthDone = monthCompletions.filter(
    c => c.status === 'completed'
  ).length
  const monthRate = monthCompletions.length > 0
    ? Math.round((monthDone / monthCompletions.length) * 100)
    : 0

  // Format duration
  function formatDuration(mins) {
    if (!mins) return null
    if (mins < 60) return `${mins}m`
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }

  async function handleDelete() {
    await deleteHabit(habit.id)
    addToast({
      type: 'success',
      message: `${habit.name} deleted`,
      icon: '🗑️',
    })
    onClose()
    onUpdate()
  }

  async function handleArchive() {
    await archiveHabit(habit.id)
    addToast({
      type: 'success',
      message: `${habit.name} archived`,
      icon: '📦',
    })
    onClose()
    onUpdate()
  }

  // Recent history — last 10 completions
  const recentHistory = [...completions]
    .sort((a, b) =>
      new Date(b.scheduled_date) - new Date(a.scheduled_date)
    )
    .slice(0, 10)

  return (
    <>
      <Drawer
        isOpen={isOpen}
        onClose={onClose}
        title={`${habit.icon || '📌'} ${habit.name}`}
        width='w-[420px]'
      >
        {loading ? (
          <div className='flex items-center justify-center py-12'>
            <p className='text-slate-400'>Loading history...</p>
          </div>
        ) : (
          <>
            {/* Habit Meta */}
            <div className='flex items-center gap-3 flex-wrap'>
              <span
                className='text-xs font-bold px-3 py-1 rounded-full'
                style={{
                  backgroundColor: accentColor + '20',
                  color:           accentColor,
                }}
              >
                {sectionLabel}
              </span>

              {habit.duration_minutes && (
                <span className='text-xs text-slate-400
                  bg-slate-800 px-3 py-1 rounded-full'>
                  ⏱ {formatDuration(habit.duration_minutes)}
                </span>
              )}

              <span className='text-xs text-slate-400
                bg-slate-800 px-3 py-1 rounded-full capitalize'>
                {habit.frequency_type?.replace(/_/g, ' ')}
              </span>

              <span className='text-xs text-slate-400
                bg-slate-800 px-3 py-1 rounded-full capitalize'>
                {habit.evaluation_type?.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Streak Cards */}
            <div className='grid grid-cols-2 gap-3'>
              <div
                className='rounded-xl p-4 text-center'
                style={{ backgroundColor: accentColor + '15' }}
              >
                <div className='text-3xl font-bold text-orange-400'>
                  🔥 {habit.streak_current || 0}
                </div>
                <div className='text-xs text-slate-400 mt-1'>
                  Current Streak
                </div>
              </div>
              <div className='bg-slate-800 rounded-xl p-4 text-center'>
                <div className='text-3xl font-bold text-yellow-400'>
                  ⭐ {habit.streak_best || 0}
                </div>
                <div className='text-xs text-slate-400 mt-1'>
                  Best Streak
                </div>
              </div>
            </div>

            {/* Completion Rate Stats */}
            <div className='grid grid-cols-3 gap-2'>
              <StatCard
                label='This Week'
                value={`${weekRate}%`}
                icon='📅'
                color={
                  weekRate >= 80 ? 'text-green-400' :
                  weekRate >= 50 ? 'text-amber-400' :
                  'text-red-400'
                }
              />
              <StatCard
                label='This Month'
                value={`${monthRate}%`}
                icon='📆'
                color={
                  monthRate >= 80 ? 'text-green-400' :
                  monthRate >= 50 ? 'text-amber-400' :
                  'text-red-400'
                }
              />
              <StatCard
                label='All Time'
                value={`${rate}%`}
                icon='🏆'
                color={
                  rate >= 80 ? 'text-green-400' :
                  rate >= 50 ? 'text-amber-400' :
                  'text-red-400'
                }
              />
            </div>

            {/* Total completions */}
            <div className='bg-slate-800 rounded-xl p-4
              flex items-center justify-between'>
              <div>
                <p className='text-2xl font-bold text-white'>
                  {completed.length}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Total completions
                </p>
              </div>
              <div className='text-right'>
                <p className='text-2xl font-bold text-slate-300'>
                  {total}
                </p>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Times scheduled
                </p>
              </div>
              <div className='text-4xl'>
                {rate === 100 ? '🌟' :
                 rate >= 80  ? '😊' :
                 rate >= 50  ? '😐' : '😔'}
              </div>
            </div>

            {/* Mini Calendar */}
            <MiniCalendar
              completions={completions}
              habitId={habit.id}
            />

            {/* Notes Timeline */}
            <NotesTimeline
              completions={completions}
              accentColor={accentColor}
            />

            {/* Notes */}
            {habit.notes && (
              <div className='bg-slate-800 rounded-xl p-4'>
                <p className='text-xs text-slate-400 font-medium
                  uppercase tracking-wider mb-2'>
                  Notes
                </p>
                <p className='text-sm text-slate-300 leading-relaxed'>
                  {habit.notes}
                </p>
              </div>
            )}

            {/* Goals */}
            {(habit.weekly_goal || habit.monthly_goal) && (
              <div className='space-y-2'>
                {habit.weekly_goal && (
                  <div className='bg-slate-800 rounded-xl p-4'>
                    <p className='text-xs text-slate-400 uppercase
                      tracking-wider mb-1'>
                      Weekly Goal
                    </p>
                    <p className='text-sm text-slate-300'>
                      {habit.weekly_goal}
                    </p>
                  </div>
                )}
                {habit.monthly_goal && (
                  <div className='bg-slate-800 rounded-xl p-4'>
                    <p className='text-xs text-slate-400 uppercase
                      tracking-wider mb-1'>
                      Monthly Goal
                    </p>
                    <p className='text-sm text-slate-300'>
                      {habit.monthly_goal}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Recent History */}
            {recentHistory.length > 0 && (
              <div>
                <p className='text-xs text-slate-400 font-medium
                  uppercase tracking-wider mb-3'>
                  Recent History
                </p>
                <div className='space-y-2'>
                {recentHistory.map(c => (
                    <div
                      key={c.id}
                      className='py-2 px-3 bg-slate-800 rounded-lg
                        space-y-1'
                    >
                      <div className='flex items-center justify-between'>
                        <span className='text-sm text-slate-300'>
                          {format(
                            new Date(c.scheduled_date + 'T00:00:00'),
                            'EEE, MMM d'
                          )}
                        </span>
                        <div className='flex items-center gap-2'>
                          {c.value_numeric !== undefined &&
                            c.value_numeric !== null && (
                            <span className='text-xs text-slate-400'>
                              {c.value_numeric} {
                                habit.evaluation_config?.unit || ''
                              }
                            </span>
                          )}
                          <span className={`text-xs font-bold
                            px-2 py-0.5 rounded-full
                            ${c.status === 'completed'
                              ? 'bg-green-900 text-green-400'
                              : c.status === 'skipped'
                                ? 'bg-amber-900/50 text-amber-400'
                                : 'bg-slate-700 text-slate-400'
                            }`}>
                            {c.status === 'completed' ? '✓ Done' :
                             c.status === 'skipped'   ? '⟳ Skip' :
                             '✗ Missed'}
                          </span>
                        </div>
                      </div>

                      {/* Completion note */}
                      {c.notes && (
                        <p className='text-xs text-slate-400 italic
                          flex items-start gap-1'>
                          <span className='flex-shrink-0'>📝</span>
                          <span>{c.notes}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

{/* Action Buttons */}
            <div className='space-y-2 pt-2 border-t border-slate-800'>
              <Button
                className='w-full'
                onClick={() => {
                  onClose()
                  navigate(`/edit-habit/${habit.id}`)
                }}
              >
                ✏️ Edit Habit
              </Button>
              <Button
                variant='secondary'
                className='w-full'
                onClick={async () => {
                  try {
                    await saveTemplate({
                      name:              habit.name,
                      icon:              habit.icon,
                      section:           habit.section,
                      priority:          habit.priority,
                      evaluation_type:   habit.evaluation_type,
                      evaluation_config: habit.evaluation_config,
                      frequency_type:    habit.frequency_type,
                      frequency_config:  habit.frequency_config,
                      duration_minutes:  habit.duration_minutes,
                      notes:             habit.notes,
                      category:          'Custom',
                      is_custom:         true,
                    })
                    addToast({
                      type:    'success',
                      message: `⭐ ${habit.name} saved as template!`,
                      icon:    '⭐',
                    })
                  } catch (err) {
                    console.error('Save template error:', err)
                    addToast({
                      type:    'error',
                      message: 'Failed to save template.',
                      icon:    '❌',
                    })
                  }
                }}
              >
                ⭐ Save as Template
              </Button>
              <Button
                variant='secondary'
                className='w-full'
                onClick={() => setShowArchiveConfirm(true)}
              >
                📦 Archive Habit
              </Button>
              <Button
                variant='danger'
                className='w-full'
                onClick={() => setShowDeleteConfirm(true)}
              >
                🗑️ Delete Habit
              </Button>
            </div>
          </>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title='Delete Habit'
        message={`Permanently delete "${habit.name}"? All completion history will be lost.`}
        confirmLabel='Delete Forever'
        danger={true}
      />

      <ConfirmDialog
        isOpen={showArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        onConfirm={handleArchive}
        title='Archive Habit'
        message={`Archive "${habit.name}"? It will be hidden from the tracker but all history is kept.`}
        confirmLabel='Archive'
        danger={false}
      />
    </>
  )
}