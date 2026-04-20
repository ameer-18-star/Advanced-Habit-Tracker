import { useState } from 'react'
import { SECTIONS, SECTION_LABELS } from '../../utils/constants'

const SECTION_OPTIONS = [
  { value: SECTIONS.HAVE_TO_DO, label: '🔴 Must Do'  },
  { value: SECTIONS.NEED_TO_DO, label: '🟡 Need To'  },
  { value: SECTIONS.WOULD_DO,   label: '🟢 Would Do' },
]

const PRIORITY_OPTIONS = [
  { value: 'high',   label: '🔴 High'   },
  { value: 'medium', label: '🟡 Medium' },
  { value: 'low',    label: '🟢 Low'    },
]

export default function BulkEditBar({
  selectedCount,
  totalCount,
  onSelectAll,
  onDeselectAll,
  onChangeSection,
  onChangePriority,
  onArchive,
  onDelete,
  onExit,
}) {
  const [showSectionMenu,   setShowSectionMenu]   = useState(false)
  const [showPriorityMenu,  setShowPriorityMenu]  = useState(false)
  const [confirmAction,     setConfirmAction]     = useState(null)

  const allSelected = selectedCount === totalCount &&
    totalCount > 0

  function handleArchive() {
    setConfirmAction({
      type:    'archive',
      label:   `Archive ${selectedCount} habit${selectedCount > 1 ? 's' : ''}?`,
      confirm: () => {
        onArchive()
        setConfirmAction(null)
      },
    })
  }

  function handleDelete() {
    setConfirmAction({
      type:    'delete',
      label:   `Permanently delete ${selectedCount} habit${selectedCount > 1 ? 's' : ''}? This cannot be undone.`,
      confirm: () => {
        onDelete()
        setConfirmAction(null)
      },
    })
  }

  return (
    <>
      {/* Bulk edit bar */}
      <div className='fixed bottom-0 left-0 right-0 z-40
        bg-slate-900 border-t border-slate-700
        shadow-2xl animate-slide-in-right'>
        <div className='max-w-3xl mx-auto px-4 py-3'>

          {/* Top row — selection info */}
          <div className='flex items-center justify-between mb-3'>
            <div className='flex items-center gap-3'>
              <span className='text-sm font-bold text-white'>
                {selectedCount} selected
              </span>
              <button
                onClick={allSelected ? onDeselectAll : onSelectAll}
                className='text-xs text-indigo-400
                  hover:text-indigo-300 transition-colors'
              >
                {allSelected ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <button
              onClick={onExit}
              className='text-sm text-slate-400
                hover:text-white transition-colors
                flex items-center gap-1'
            >
              ✕ Exit bulk edit
            </button>
          </div>

          {/* Action buttons */}
          <div className='flex items-center gap-2 flex-wrap'>

            {/* Move to section */}
            <div className='relative'>
              <button
                onClick={() => {
                  setShowSectionMenu(s => !s)
                  setShowPriorityMenu(false)
                }}
                disabled={selectedCount === 0}
                className='flex items-center gap-1.5 px-3 py-2
                  bg-slate-800 hover:bg-slate-700 text-slate-300
                  text-xs font-medium rounded-xl transition-colors
                  disabled:opacity-40 disabled:cursor-not-allowed'
              >
                📋 Move to Section ▾
              </button>

              {showSectionMenu && (
                <div className='absolute bottom-full mb-2 left-0
                  bg-slate-800 border border-slate-700 rounded-xl
                  shadow-2xl overflow-hidden z-50 min-w-[150px]'>
                  {SECTION_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        onChangeSection(opt.value)
                        setShowSectionMenu(false)
                      }}
                      className='w-full text-left px-4 py-2.5
                        text-sm text-slate-300 hover:bg-slate-700
                        hover:text-white transition-colors'
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Change priority */}
            <div className='relative'>
              <button
                onClick={() => {
                  setShowPriorityMenu(s => !s)
                  setShowSectionMenu(false)
                }}
                disabled={selectedCount === 0}
                className='flex items-center gap-1.5 px-3 py-2
                  bg-slate-800 hover:bg-slate-700 text-slate-300
                  text-xs font-medium rounded-xl transition-colors
                  disabled:opacity-40 disabled:cursor-not-allowed'
              >
                🎯 Set Priority ▾
              </button>

              {showPriorityMenu && (
                <div className='absolute bottom-full mb-2 left-0
                  bg-slate-800 border border-slate-700 rounded-xl
                  shadow-2xl overflow-hidden z-50 min-w-[140px]'>
                  {PRIORITY_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        onChangePriority(opt.value)
                        setShowPriorityMenu(false)
                      }}
                      className='w-full text-left px-4 py-2.5
                        text-sm text-slate-300 hover:bg-slate-700
                        hover:text-white transition-colors'
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Spacer */}
            <div className='flex-1' />

            {/* Archive */}
            <button
              onClick={handleArchive}
              disabled={selectedCount === 0}
              className='flex items-center gap-1.5 px-3 py-2
                bg-amber-900/30 hover:bg-amber-900/50
                text-amber-400 text-xs font-medium rounded-xl
                transition-colors
                disabled:opacity-40 disabled:cursor-not-allowed'
            >
              📦 Archive
            </button>

            {/* Delete */}
            <button
              onClick={handleDelete}
              disabled={selectedCount === 0}
              className='flex items-center gap-1.5 px-3 py-2
                bg-red-900/30 hover:bg-red-900/50
                text-red-400 text-xs font-medium rounded-xl
                transition-colors
                disabled:opacity-40 disabled:cursor-not-allowed'
            >
              🗑️ Delete
            </button>
          </div>
        </div>
      </div>

      {/* Confirm dialog */}
      {confirmAction && (
        <>
          <div
            className='fixed inset-0 bg-black/60 z-50'
            onClick={() => setConfirmAction(null)}
          />
          <div className='fixed inset-0 z-50 flex items-center
            justify-center p-4 pointer-events-none'>
            <div className='bg-slate-900 border border-slate-700
              rounded-2xl shadow-2xl p-6 max-w-sm w-full
              pointer-events-auto animate-fade-in-up'>
              <p className='text-white font-bold text-center mb-2'>
                {confirmAction.type === 'delete'
                  ? '🗑️ Delete Habits'
                  : '📦 Archive Habits'
                }
              </p>
              <p className='text-slate-400 text-sm text-center mb-6'>
                {confirmAction.label}
              </p>
              <div className='flex gap-3'>
                <button
                  onClick={() => setConfirmAction(null)}
                  className='flex-1 py-2.5 bg-slate-800
                    hover:bg-slate-700 text-slate-300
                    rounded-xl text-sm font-medium
                    transition-colors'
                >
                  Cancel
                </button>
                <button
                  onClick={confirmAction.confirm}
                  className={`flex-1 py-2.5 text-white
                    rounded-xl text-sm font-bold transition-colors
                    ${confirmAction.type === 'delete'
                      ? 'bg-red-600 hover:bg-red-500'
                      : 'bg-amber-600 hover:bg-amber-500'
                    }`}
                >
                  {confirmAction.type === 'delete'
                    ? 'Delete All'
                    : 'Archive All'
                  }
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}