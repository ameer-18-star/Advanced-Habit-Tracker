import { useState } from 'react'
import Drawer from '../../components/ui/Drawer'
import Button from '../../components/ui/Button'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'

const TABLE_LABELS = {
  habits:         '📋 Habits',
  completions:    '✅ Completions',
  categories:     '🏷️ Categories',
  timer_sessions: '⏱️ Timer Sessions',
}

function ResolutionToggle({ value, onChange, accent }) {
  return (
    <div className='flex rounded-lg overflow-hidden border
      border-slate-700 flex-shrink-0'>
      <button
        onClick={() => onChange('current')}
        className={`px-3 py-1.5 text-xs font-bold
          transition-colors
          ${value === 'current'
            ? 'text-white'
            : 'bg-slate-800 text-slate-500 hover:text-slate-300'
          }`}
        style={value === 'current'
          ? { backgroundColor: accent }
          : {}
        }
      >
        Keep Mine
      </button>
      <button
        onClick={() => onChange('incoming')}
        className={`px-3 py-1.5 text-xs font-bold
          transition-colors
          ${value === 'incoming'
            ? 'bg-indigo-500 text-white'
            : 'bg-slate-800 text-slate-500 hover:text-slate-300'
          }`}
      >
        Use Backup
      </button>
    </div>
  )
}

function ToggleSwitch({ value, onChange, labelOn, labelOff }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`px-3 py-1.5 text-xs font-bold rounded-lg
        transition-colors flex-shrink-0
        ${value
          ? 'bg-green-700 text-white'
          : 'bg-slate-700 text-slate-400'
        }`}
    >
      {value ? labelOn : labelOff}
    </button>
  )
}

function ConflictRow({ conflict, onChange, accent }) {
  const curr = conflict.current
  const inc  = conflict.incoming

  // Show a human-readable diff of changed fields
  const changedFields = Object.keys(inc).filter(k => {
    return JSON.stringify(curr[k]) !== JSON.stringify(inc[k])
  })

  return (
    <div className='bg-slate-800 rounded-xl p-4 space-y-3'>
      <div className='flex items-start justify-between gap-3'>
        <div className='flex-1 min-w-0'>
          <p className='text-sm font-bold text-white truncate'>
            {conflict.label}
          </p>
          <p className='text-xs text-slate-500 mt-0.5'>
            {changedFields.length} field
            {changedFields.length !== 1 ? 's' : ''} differ
          </p>
        </div>
        <ResolutionToggle
          value={conflict.resolution}
          onChange={onChange}
          accent={accent}
        />
      </div>

      {/* Changed fields preview */}
      {changedFields.slice(0, 4).map(field => (
        <div key={field}
          className='grid grid-cols-2 gap-2 text-xs'>
          <div className='space-y-1'>
            <p className='text-slate-500 uppercase tracking-wide
              text-[10px] font-bold'>
              Mine — {field}
            </p>
            <p className={`px-2 py-1.5 rounded-lg truncate
              font-mono
              ${conflict.resolution === 'current'
                ? 'bg-indigo-900/40 text-indigo-200 ring-1 ring-indigo-700/50'
                : 'bg-slate-700 text-slate-400'
              }`}>
              {String(curr[field] ?? '—').slice(0, 40)}
            </p>
          </div>
          <div className='space-y-1'>
            <p className='text-slate-500 uppercase tracking-wide
              text-[10px] font-bold'>
              Backup — {field}
            </p>
            <p className={`px-2 py-1.5 rounded-lg truncate
              font-mono
              ${conflict.resolution === 'incoming'
                ? 'bg-indigo-900/40 text-indigo-200 ring-1 ring-indigo-700/50'
                : 'bg-slate-700 text-slate-400'
              }`}>
              {String(inc[field] ?? '—').slice(0, 40)}
            </p>
          </div>
        </div>
      ))}

      {changedFields.length > 4 && (
        <p className='text-xs text-slate-600'>
          +{changedFields.length - 4} more fields...
        </p>
      )}
    </div>
  )
}

function TableSection({ table, data, onUpdateConflict,
  onUpdateIncoming, onUpdateCurrentOnly, accent }) {

  const [expanded, setExpanded] = useState(true)

  const total = data.conflicts.length
    + data.incomingOnly.length
    + data.currentOnly.length

  if (total === 0) return null

  return (
    <div className='space-y-3'>
      {/* Section header */}
      <button
        onClick={() => setExpanded(p => !p)}
        className='w-full flex items-center justify-between
          py-2 border-b border-slate-800'
      >
        <div className='flex items-center gap-2'>
          <span className='text-sm font-bold text-white'>
            {TABLE_LABELS[table]}
          </span>
          <span className='text-xs px-2 py-0.5 rounded-full
            bg-amber-900/30 text-amber-400 font-bold'>
            {total} item{total !== 1 ? 's' : ''}
          </span>
        </div>
        <span className='text-slate-500 text-xs'>
          {expanded ? '▲' : '▼'}
        </span>
      </button>

      {expanded && (
        <div className='space-y-3'>

          {/* Conflicts */}
          {data.conflicts.length > 0 && (
            <div className='space-y-2'>
              <p className='text-xs text-amber-400 font-bold
                uppercase tracking-wide'>
                ⚠️ {data.conflicts.length} Conflict
                {data.conflicts.length !== 1 ? 's' : ''}
              </p>
              {data.conflicts.map((conflict, i) => (
                <ConflictRow
                  key={conflict.id}
                  conflict={conflict}
                  accent={accent}
                  onChange={resolution =>
                    onUpdateConflict(table, i, resolution)
                  }
                />
              ))}
            </div>
          )}

          {/* Incoming only — new records from backup */}
          {data.incomingOnly.length > 0 && (
            <div className='space-y-2'>
              <p className='text-xs text-blue-400 font-bold
                uppercase tracking-wide'>
                📥 {data.incomingOnly.length} New from backup
              </p>
              {data.incomingOnly.map((item, i) => (
                <div key={item.id}
                  className='flex items-center justify-between
                    bg-slate-800 rounded-xl px-4 py-3 gap-3'>
                  <p className='text-sm text-slate-300 truncate
                    flex-1'>
                    {item.label}
                  </p>
                  <ToggleSwitch
                    value={item.include}
                    onChange={val =>
                      onUpdateIncoming(table, i, val)
                    }
                    labelOn='✓ Include'
                    labelOff='✕ Skip'
                  />
                </div>
              ))}
            </div>
          )}

          {/* Current only — exists locally but not in backup */}
          {data.currentOnly.length > 0 && (
            <div className='space-y-2'>
              <p className='text-xs text-slate-400 font-bold
                uppercase tracking-wide'>
                💾 {data.currentOnly.length} Only on this device
              </p>
              {data.currentOnly.map((item, i) => (
                <div key={item.id}
                  className='flex items-center justify-between
                    bg-slate-800 rounded-xl px-4 py-3 gap-3'>
                  <p className='text-sm text-slate-300 truncate
                    flex-1'>
                    {item.label}
                  </p>
                  <ToggleSwitch
                    value={item.keep}
                    onChange={val =>
                      onUpdateCurrentOnly(table, i, val)
                    }
                    labelOn='✓ Keep'
                    labelOff='✕ Remove'
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function ConflictDrawer({
  isOpen,
  onClose,
  report: initialReport,
  onConfirm,
}) {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)

  const [report,    setReport]    = useState(initialReport)
  const [applying,  setApplying]  = useState(false)

  // Keep report in sync when it changes from outside
  // (e.g. when drawer is reopened with new data)
  useState(() => { setReport(initialReport) }, [initialReport])

  const TABLES = [
    'habits',
    'completions',
    'categories',
    'timer_sessions',
  ]

  const totalConflicts = TABLES.reduce(
    (sum, t) => sum + (report?.[t]?.conflicts?.length || 0), 0
  )

  // ── Bulk actions ──────────────────────────────────────
  function handleBulkResolution(resolution) {
    setReport(prev => {
      const next = { ...prev }
      for (const table of TABLES) {
        next[table] = {
          ...prev[table],
          conflicts: prev[table].conflicts.map(c => ({
            ...c, resolution,
          })),
        }
      }
      return next
    })
  }

  // ── Per-record updaters ───────────────────────────────
  function updateConflict(table, index, resolution) {
    setReport(prev => {
      const conflicts = [...prev[table].conflicts]
      conflicts[index] = { ...conflicts[index], resolution }
      return { ...prev, [table]: { ...prev[table], conflicts } }
    })
  }

  function updateIncoming(table, index, include) {
    setReport(prev => {
      const incomingOnly = [...prev[table].incomingOnly]
      incomingOnly[index] = { ...incomingOnly[index], include }
      return {
        ...prev,
        [table]: { ...prev[table], incomingOnly },
      }
    })
  }

  function updateCurrentOnly(table, index, keep) {
    setReport(prev => {
      const currentOnly = [...prev[table].currentOnly]
      currentOnly[index] = { ...currentOnly[index], keep }
      return {
        ...prev,
        [table]: { ...prev[table], currentOnly },
      }
    })
  }

  function updateSettingsResolution(resolution) {
    setReport(prev => ({
      ...prev,
      settings: { ...prev.settings, resolution },
    }))
  }

  async function handleApply() {
    setApplying(true)
    await onConfirm(report)
    setApplying(false)
    onClose()
  }

  if (!report) return null

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title='🔀 Resolve Conflicts'
      width='w-full max-w-xl'
    >

      {/* Summary banner */}
      <div className='bg-amber-900/20 border border-amber-900/40
        rounded-xl p-4 space-y-1'>
        <p className='text-sm font-bold text-amber-300'>
          ⚠️ Conflicts detected
        </p>
        <p className='text-xs text-amber-500/80 leading-relaxed'>
          The backup contains data that differs from what is
          on this device. Review each conflict below and choose
          which version to keep. Records with no conflict are
          merged automatically.
        </p>
      </div>

      {/* Bulk action bar */}
      {totalConflicts > 1 && (
        <div className='flex items-center justify-between
          bg-slate-800 rounded-xl px-4 py-3'>
          <p className='text-xs text-slate-400 font-medium'>
            Resolve all {totalConflicts} conflicts at once
          </p>
          <div className='flex gap-2'>
            <button
              onClick={() => handleBulkResolution('current')}
              className='text-xs px-3 py-1.5 rounded-lg
                font-bold text-white transition-colors'
              style={{ backgroundColor: accent }}
            >
              Keep All Mine
            </button>
            <button
              onClick={() => handleBulkResolution('incoming')}
              className='text-xs px-3 py-1.5 rounded-lg
                bg-slate-700 hover:bg-slate-600 font-bold
                text-slate-300 transition-colors'
            >
              Use All Backup
            </button>
          </div>
        </div>
      )}

      {/* Per-table conflict sections */}
      {TABLES.map(table => (
        <TableSection
          key={table}
          table={table}
          data={report[table]}
          accent={accent}
          onUpdateConflict={updateConflict}
          onUpdateIncoming={updateIncoming}
          onUpdateCurrentOnly={updateCurrentOnly}
        />
      ))}

      {/* Settings resolution */}
      <div className='bg-slate-800 rounded-xl p-4 space-y-3'>
        <div className='flex items-center justify-between gap-3'>
          <div>
            <p className='text-sm font-bold text-white'>
              ⚙️ App Settings
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Theme, timeline, notifications config
            </p>
          </div>
          <ResolutionToggle
            value={report.settings.resolution}
            onChange={updateSettingsResolution}
            accent={accent}
          />
        </div>
      </div>

      {/* Apply button */}
      <div className='sticky bottom-0 pt-4 pb-2
        bg-slate-900 border-t border-slate-800 -mx-5 px-5'>
        <Button
          onClick={handleApply}
          disabled={applying}
          className='w-full py-3 text-base'
        >
          {applying
            ? '⏳ Applying...'
            : `✅ Apply Merge`
          }
        </Button>
        <button
          onClick={onClose}
          className='w-full mt-2 py-2 text-sm
            text-slate-500 hover:text-slate-300
            transition-colors'
        >
          Cancel — keep current data
        </button>
      </div>
    </Drawer>
  )
}