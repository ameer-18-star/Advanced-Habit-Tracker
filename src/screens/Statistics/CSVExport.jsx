import { useState } from 'react'
import { format, subDays } from 'date-fns'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import {
  exportCompletionsCSV,
  exportHabitsCSV,
} from '../../utils/csvExport'
import DateRangePicker from '../../components/ui/DateRangePicker'

const EXPORT_PRESETS = [
  {
    value: 'week',
    label: 'Last 7 days',
    from: () => format(subDays(new Date(), 6),  'yyyy-MM-dd'),
    to:   () => format(new Date(),              'yyyy-MM-dd'),
  },
  {
    value: 'month',
    label: 'Last 30 days',
    from: () => format(subDays(new Date(), 29), 'yyyy-MM-dd'),
    to:   () => format(new Date(),              'yyyy-MM-dd'),
  },
  {
    value: 'quarter',
    label: 'Last 90 days',
    from: () => format(subDays(new Date(), 89), 'yyyy-MM-dd'),
    to:   () => format(new Date(),              'yyyy-MM-dd'),
  },
  {
    value: 'year',
    label: 'This year',
    from: () => format(
      new Date(new Date().getFullYear(), 0, 1), 'yyyy-MM-dd'
    ),
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
  {
    value: 'all',
    label: 'All time',
    from: () => '2000-01-01',
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
]

function ExportCard({
  icon,
  title,
  description,
  columns,
  onExport,
  loading,
  lastExport,
}) {
  return (
    <div className='card space-y-4'>
      {/* Header */}
      <div className='flex items-start gap-4'>
        <div className='w-12 h-12 rounded-2xl bg-indigo-900/30
          flex items-center justify-center flex-shrink-0
          text-2xl'>
          {icon}
        </div>
        <div className='flex-1 min-w-0'>
          <h3 className='font-bold text-white'>{title}</h3>
          <p className='text-sm text-slate-400 mt-0.5'>
            {description}
          </p>
        </div>
      </div>

      {/* Columns preview */}
      <div>
        <p className='text-xs text-slate-500 font-bold mb-2
          uppercase tracking-wide'>
          Columns included
        </p>
        <div className='flex flex-wrap gap-1.5'>
          {columns.map(col => (
            <span
              key={col}
              className='text-xs bg-slate-800 text-slate-300
                px-2 py-1 rounded-lg'
            >
              {col}
            </span>
          ))}
        </div>
      </div>

      {/* Export button */}
      <div className='flex items-center justify-between
        pt-2 border-t border-slate-800'>
        {lastExport ? (
          <p className='text-xs text-slate-500'>
            Last exported: {lastExport}
          </p>
        ) : (
          <p className='text-xs text-slate-600'>
            Never exported
          </p>
        )}
        <button
          onClick={onExport}
          disabled={loading}
          className='flex items-center gap-2 px-4 py-2
            bg-indigo-600 hover:bg-indigo-500 text-white
            text-sm font-bold rounded-xl transition-colors
            disabled:opacity-50 disabled:cursor-not-allowed'
        >
          {loading ? (
            <>
              <span className='animate-spin'>⏳</span>
              Exporting...
            </>
          ) : (
            <>
              ⬇️ Export CSV
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default function CSVExport() {
  const [fromDate, setFromDate] = useState(
    format(subDays(new Date(), 29), 'yyyy-MM-dd')
  )
  const [toDate, setToDate]     = useState(
    format(new Date(), 'yyyy-MM-dd')
  )
  const [preset, setPreset]     = useState('month')
  const [loadingComp, setLoadingComp] = useState(false)
  const [loadingHabits, setLoadingHabits] = useState(false)
  const [lastCompExport, setLastCompExport]   = useState(null)
  const [lastHabitsExport, setLastHabitsExport] = useState(null)
  const [exportedCount, setExportedCount]     = useState(null)
  const [toast, setToast]       = useState(null)

  function showToast(message, type = 'success') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  function handlePreset(p) {
    setPreset(p.value)
    setFromDate(p.from())
    setToDate(p.to())
  }

  async function handleExportCompletions() {
    setLoadingComp(true)
    try {
      const [habits, completions] = await Promise.all([
        getAllHabits(),
        getCompletionsInRange(fromDate, toDate),
      ])

      if (completions.length === 0) {
        showToast('No completions found in this date range', 'warning')
        return
      }

      const count = exportCompletionsCSV(completions, habits)
      setExportedCount(count)
      setLastCompExport(
        format(new Date(), 'MMM d, yyyy HH:mm')
      )
      showToast(
        `✅ Exported ${count} records successfully!`
      )
    } catch (err) {
      console.error('Export error:', err)
      showToast('Export failed. Please try again.', 'error')
    } finally {
      setLoadingComp(false)
    }
  }

  async function handleExportHabits() {
    setLoadingHabits(true)
    try {
      const habits = await getAllHabits()

      if (habits.length === 0) {
        showToast('No habits found to export', 'warning')
        return
      }

      const count = exportHabitsCSV(habits)
      setLastHabitsExport(
        format(new Date(), 'MMM d, yyyy HH:mm')
      )
      showToast(
        `✅ Exported ${count} habits successfully!`
      )
    } catch (err) {
      console.error('Export error:', err)
      showToast('Export failed. Please try again.', 'error')
    } finally {
      setLoadingHabits(false)
    }
  }

  return (
    <div className='space-y-5'>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50
          px-4 py-3 rounded-xl text-sm font-medium
          shadow-2xl animate-fade-in-up
          ${toast.type === 'error'
            ? 'bg-red-900 text-red-200 border border-red-700'
            : toast.type === 'warning'
              ? 'bg-amber-900 text-amber-200 border border-amber-700'
              : 'bg-green-900 text-green-200 border border-green-700'
          }`}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div>
        <h2 className='font-bold text-white'>CSV Export</h2>
        <p className='text-sm text-slate-400 mt-1'>
          Export your habit data to use in Excel, Google Sheets,
          or any data analysis tool.
        </p>
      </div>

      {/* Date range section */}
      <div className='card space-y-4'>
        <div>
          <p className='text-sm font-bold text-white mb-1'>
            📅 Date Range for Completions Export
          </p>
          <p className='text-xs text-slate-400'>
            Only completions within this range will be exported.
            The habits export always includes all habits.
          </p>
        </div>

        {/* Preset buttons */}
        <div className='flex flex-wrap gap-2'>
          {EXPORT_PRESETS.map(p => (
            <button
              key={p.value}
              onClick={() => handlePreset(p)}
              className={`px-3 py-1.5 rounded-lg text-xs
                font-medium transition-colors
                ${preset === p.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom date range picker */}
        <div className='flex items-center gap-3 flex-wrap'>
          <span className='text-xs text-slate-400'>
            Or pick custom range:
          </span>
          <DateRangePicker
            from={fromDate}
            to={toDate}
            onChange={(f, t) => {
              setFromDate(f)
              setToDate(t)
              setPreset(null)
            }}
          />
        </div>

        {/* Selected range display */}
        <div className='flex items-center gap-3
          bg-slate-800 rounded-xl px-4 py-3'>
          <span className='text-xs text-slate-400'>
            Exporting from
          </span>
          <span className='text-sm font-bold text-white'>
            {format(
              new Date(fromDate + 'T00:00:00'),
              'MMMM d, yyyy'
            )}
          </span>
          <span className='text-slate-600'>→</span>
          <span className='text-sm font-bold text-white'>
            {format(
              new Date(toDate + 'T00:00:00'),
              'MMMM d, yyyy'
            )}
          </span>
        </div>
      </div>

      {/* Export cards */}
      <ExportCard
        icon='📋'
        title='Completion Records'
        description={`One row per habit completion. Includes all tracked days within the selected date range.`}
        columns={[
          'Date', 'Day of Week', 'Habit', 'Icon',
          'Section', 'Priority', 'Status',
          'Numeric Value', 'Notes', 'Completed At',
          'Current Streak',
        ]}
        onExport={handleExportCompletions}
        loading={loadingComp}
        lastExport={lastCompExport}
      />

      <ExportCard
        icon='🎯'
        title='Habits List'
        description='One row per habit. Includes all habit settings, streaks, and metadata. Date range does not apply.'
        columns={[
          'Habit Name', 'Icon', 'Section', 'Priority',
          'Frequency', 'Evaluation Type', 'Duration',
          'Current Streak', 'Best Streak', 'Paused',
          'Created On',
        ]}
        onExport={handleExportHabits}
        loading={loadingHabits}
        lastExport={lastHabitsExport}
      />

      {/* How to use */}
      <div className='card bg-slate-900/50 space-y-3'>
        <p className='text-xs font-bold text-slate-400'>
          📖 How to use your exported data
        </p>
        <div className='space-y-2 text-xs text-slate-500'>
          <p>
            <span className='text-slate-300'>Excel / Google Sheets</span>
            {' '}— Open the CSV file directly. Use the Date column
            to filter by period and pivot tables to analyze trends.
          </p>
          <p>
            <span className='text-slate-300'>Data Analysis</span>
            {' '}— The Status column contains "completed", "skipped",
            or "pending". Filter by "completed" to count your wins.
          </p>
          <p>
            <span className='text-slate-300'>Backup</span>
            {' '}— Export "All time" completions regularly to keep
            a backup of your progress data.
          </p>
        </div>
      </div>

    </div>
  )
}