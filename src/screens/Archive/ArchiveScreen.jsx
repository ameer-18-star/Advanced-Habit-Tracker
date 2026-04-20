import { useState, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import { useAppStore } from '../../store/index'
import {
  getArchivedHabits,
  restoreHabit,
  permanentlyDeleteHabit,
} from '../../db/habits.db'
import { getCompletionsForHabit } from '../../db/completions.db'
import { SECTION_LABELS, SECTION_COLORS } from '../../utils/constants'
import { getSectionColor } from '../../utils/getSectionColors'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

function calcStats(completions) {
  const total     = completions.length
  const completed = completions.filter(
    c => c.status === 'completed'
  ).length
  const skipped   = completions.filter(
    c => c.status === 'skipped'
  ).length
  const rate      = total > 0
    ? Math.round((completed / total) * 100)
    : 0

  // Best streak calculation
  const sortedDates = completions
    .filter(c => c.status === 'completed')
    .map(c => c.scheduled_date)
    .sort()

  let bestStreak    = 0
  let currentStreak = 0
  let prevDate      = null

  sortedDates.forEach(dateStr => {
    if (!prevDate) {
      currentStreak = 1
    } else {
      const prev = new Date(prevDate + 'T00:00:00')
      const curr = new Date(dateStr + 'T00:00:00')
      const diff = Math.round(
        (curr - prev) / (1000 * 60 * 60 * 24)
      )
      if (diff === 1) {
        currentStreak++
      } else {
        currentStreak = 1
      }
    }
    if (currentStreak > bestStreak) bestStreak = currentStreak
    prevDate = dateStr
  })

  // First and last completion
  const firstDate = sortedDates[0] || null
  const lastDate  = sortedDates[sortedDates.length - 1] || null

  return {
    total,
    completed,
    skipped,
    rate,
    bestStreak,
    firstDate,
    lastDate,
  }
}

function StatPill({ label, value, color = 'text-white' }) {
  return (
    <div className='bg-slate-800 rounded-xl p-3 text-center'>
      <p className={`text-xl font-black ${color}`}>{value}</p>
      <p className='text-xs text-slate-400 mt-0.5'>{label}</p>
    </div>
  )
}

function ArchiveCard({ habit, stats, onRestore, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const settings     = useAppStore(s => s.settings)
  const sectionColor = getSectionColor(settings, habit.section)

  const archivedAt = habit.updated_at
    ? format(new Date(habit.updated_at), 'MMM d, yyyy')
    : 'Unknown date'

  const createdAt = habit.created_at
    ? format(new Date(habit.created_at), 'MMM d, yyyy')
    : null

  return (
    <div className='card space-y-0'>

      {/* Header row */}
      <div
        className='flex items-center gap-3 cursor-pointer'
        onClick={() => setExpanded(e => !e)}
      >
        {/* Icon */}
        <div
          className='w-11 h-11 rounded-xl flex items-center
            justify-center text-xl flex-shrink-0'
          style={{ backgroundColor: sectionColor + '20' }}
        >
          {habit.icon || '📌'}
        </div>

        {/* Name and meta */}
        <div className='flex-1 min-w-0'>
          <p className='font-bold text-white text-sm truncate'>
            {habit.name}
          </p>
          <div className='flex items-center gap-2 mt-0.5'>
            <span
              className='text-xs font-medium'
              style={{ color: sectionColor }}
            >
              {SECTION_LABELS[habit.section]}
            </span>
            <span className='text-slate-700'>·</span>
            <span className='text-xs text-slate-400'>
              Archived {archivedAt}
            </span>
          </div>
        </div>

        {/* Quick stats */}
        <div className='text-right flex-shrink-0 hidden sm:block'>
          <p className='text-sm font-bold text-white'>
            {stats.rate}%
          </p>
          <p className='text-xs text-slate-400'>
            completion
          </p>
        </div>

        {/* Expand arrow */}
        <span className='text-slate-600 text-sm flex-shrink-0'>
          {expanded ? '▲' : '▼'}
        </span>
      </div>

      {/* Expanded stats */}
      {expanded && (
        <div className='mt-4 pt-4 border-t border-slate-800
          space-y-4 animate-fade-in-up'>

          {/* Stat grid */}
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
            <StatPill
              label='Completed'
              value={stats.completed}
              color='text-green-400'
            />
            <StatPill
              label='Skipped'
              value={stats.skipped}
              color='text-amber-400'
            />
            <StatPill
              label='Best Streak'
              value={`🔥 ${stats.bestStreak}`}
              color='text-orange-400'
            />
            <StatPill
              label='Rate'
              value={`${stats.rate}%`}
              color={
                stats.rate >= 80 ? 'text-green-400' :
                stats.rate >= 50 ? 'text-amber-400' :
                'text-red-400'
              }
            />
          </div>

          {/* Timeline */}
          <div className='bg-slate-800 rounded-xl p-4
            space-y-2'>
            <p className='text-xs text-slate-400 font-bold
              uppercase tracking-wide'>
              Timeline
            </p>
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <p className='text-xs text-slate-500'>
                  Created
                </p>
                <p className='text-sm text-white font-medium
                  mt-0.5'>
                  {createdAt || '—'}
                </p>
              </div>
              <div>
                <p className='text-xs text-slate-500'>
                  First completion
                </p>
                <p className='text-sm text-white font-medium
                  mt-0.5'>
                  {stats.firstDate
                    ? format(
                        new Date(stats.firstDate + 'T00:00:00'),
                        'MMM d, yyyy'
                      )
                    : 'Never completed'
                  }
                </p>
              </div>
              <div>
                <p className='text-xs text-slate-500'>
                  Last completion
                </p>
                <p className='text-sm text-white font-medium
                  mt-0.5'>
                  {stats.lastDate
                    ? format(
                        new Date(stats.lastDate + 'T00:00:00'),
                        'MMM d, yyyy'
                      )
                    : 'Never completed'
                  }
                </p>
              </div>
              <div>
                <p className='text-xs text-slate-500'>
                  Total scheduled
                </p>
                <p className='text-sm text-white font-medium
                  mt-0.5'>
                  {stats.total} days
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          {habit.notes && (
            <div className='bg-slate-800 rounded-xl p-4'>
              <p className='text-xs text-slate-400 font-bold
                uppercase tracking-wide mb-1'>
                Notes
              </p>
              <p className='text-sm text-slate-300'>
                {habit.notes}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className='flex items-center gap-3 pt-1'>
            <button
              onClick={() => onRestore(habit)}
              className='flex-1 py-2.5 bg-indigo-600
                hover:bg-indigo-500 text-white text-sm
                font-bold rounded-xl transition-colors'
            >
              ♻️ Restore Habit
            </button>
            <button
              onClick={() => onDelete(habit)}
              className='flex-1 py-2.5 bg-red-900/30
                hover:bg-red-900/50 text-red-400 text-sm
                font-bold rounded-xl transition-colors'
            >
              🗑️ Delete Forever
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const SORT_OPTIONS = [
  { value: 'archived', label: 'Recently Archived' },
  { value: 'name',     label: 'Name'              },
  { value: 'rate',     label: 'Completion Rate'   },
  { value: 'streak',   label: 'Best Streak'       },
]

export default function ArchiveScreen() {
  const { addToast } = useAppStore()

  const [habits,      setHabits]      = useState([])
  const [statsMap,    setStatsMap]    = useState({})
  const [loading,     setLoading]     = useState(true)
  const [sortBy,      setSortBy]      = useState('archived')
  const [search,      setSearch]      = useState('')
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [deleteTarget,  setDeleteTarget]  = useState(null)

  useEffect(() => {
    loadArchive()
  }, [])

  async function loadArchive() {
    setLoading(true)
    try {
      const archived = await getArchivedHabits()

      const map = {}
      await Promise.all(
        archived.map(async h => {
          const completions = await getCompletionsForHabit(h.id)
          map[h.id] = calcStats(completions)
        })
      )

      setHabits(archived)
      setStatsMap(map)
    } catch (err) {
      console.error('Archive load error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function confirmRestore() {
    if (!restoreTarget) return
    try {
      await restoreHabit(restoreTarget.id)
      addToast({
        type:    'success',
        message: `♻️ ${restoreTarget.name} restored!`,
        icon:    '♻️',
      })
      setRestoreTarget(null)
      loadArchive()
    } catch (err) {
      console.error('Restore error:', err)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      await permanentlyDeleteHabit(deleteTarget.id)
      addToast({
        type:    'success',
        message: `🗑️ ${deleteTarget.name} permanently deleted`,
        icon:    '🗑️',
      })
      setDeleteTarget(null)
      loadArchive()
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  // Filter
  const filtered = habits.filter(h =>
    !search ||
    h.name.toLowerCase().includes(search.toLowerCase())
  )

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    const sa = statsMap[a.id] || {}
    const sb = statsMap[b.id] || {}
    if (sortBy === 'archived') {
      return new Date(b.updated_at) - new Date(a.updated_at)
    }
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name)
    }
    if (sortBy === 'rate') {
      return (sb.rate || 0) - (sa.rate || 0)
    }
    if (sortBy === 'streak') {
      return (sb.bestStreak || 0) - (sa.bestStreak || 0)
    }
    return 0
  })

  // Overall archive stats
  const totalCompleted = Object.values(statsMap).reduce(
    (sum, s) => sum + (s.completed || 0), 0
  )
  const avgRate = habits.length > 0
    ? Math.round(
        Object.values(statsMap).reduce(
          (sum, s) => sum + (s.rate || 0), 0
        ) / habits.length
      )
    : 0

  return (
    <div className='space-y-5 max-w-3xl mx-auto'>

      {/* Header */}
      <div>
        <h1 className='text-2xl font-bold text-white'>
          Archive
        </h1>
        <p className='text-slate-400 text-sm mt-1'>
          Retired habits and their lifetime stats
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className='card text-center py-16'>
          <p className='text-slate-400'>
            Loading archive...
          </p>
        </div>
      )}

      {/* Empty state */}
      {!loading && habits.length === 0 && (
        <div className='card text-center py-16 space-y-3'>
          <div className='text-5xl'>📦</div>
          <p className='text-white font-bold'>
            No archived habits yet
          </p>
          <p className='text-slate-400 text-sm'>
            When you archive a habit from the Tracker screen
            it will appear here with all its history
          </p>
        </div>
      )}

      {/* Summary cards */}
      {!loading && habits.length > 0 && (
        <>
          <div className='grid grid-cols-3 gap-4'>
            <div className='card text-center'>
              <p className='text-3xl font-black text-slate-300'>
                {habits.length}
              </p>
              <p className='text-xs text-slate-400 mt-1'>
                Archived Habits
              </p>
            </div>
            <div className='card text-center'>
              <p className='text-3xl font-black text-green-400'>
                {totalCompleted}
              </p>
              <p className='text-xs text-slate-400 mt-1'>
                Total Completions
              </p>
            </div>
            <div className='card text-center'>
              <p className='text-3xl font-black text-indigo-400'>
                {avgRate}%
              </p>
              <p className='text-xs text-slate-400 mt-1'>
                Avg Rate
              </p>
            </div>
          </div>

          {/* Search and sort */}
          <div className='flex items-center gap-3 flex-wrap'>
            <div className='relative flex-1 min-w-[200px]'>
              <span className='absolute left-3 top-1/2
                -translate-y-1/2 text-slate-400'>
                🔍
              </span>
              <input
                type='text'
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder='Search archived habits...'
                className='input-field pl-9 w-full'
              />
            </div>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className='input-field'
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Archive list */}
          <div className='space-y-3'>
            {sorted.length === 0 ? (
              <div className='card text-center py-8'>
                <p className='text-slate-400 text-sm'>
                  No habits match your search
                </p>
              </div>
            ) : (
              sorted.map(habit => (
                <ArchiveCard
                  key={habit.id}
                  habit={habit}
                  stats={statsMap[habit.id] || {}}
                  onRestore={setRestoreTarget}
                  onDelete={setDeleteTarget}
                />
              ))
            )}
          </div>
        </>
      )}

      {/* Restore confirm */}
      <ConfirmDialog
        isOpen={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        onConfirm={confirmRestore}
        title='Restore Habit'
        message={`Restore "${restoreTarget?.name}"? It will reappear on your Tracker screen with all its history intact.`}
        confirmLabel='Restore'
        danger={false}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title='Delete Forever'
        message={`Permanently delete "${deleteTarget?.name}"? All completion history will be lost and cannot be recovered.`}
        confirmLabel='Delete Forever'
        danger={true}
      />

    </div>
  )
}