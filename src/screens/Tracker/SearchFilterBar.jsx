import { useState } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { SECTIONS, SECTION_LABELS } from '../../utils/constants'

const PRIORITY_OPTIONS = [
  { value: '',       label: 'Any Priority' },
  { value: 'high',   label: '🔴 High'      },
  { value: 'medium', label: '🟡 Medium'    },
  { value: 'low',    label: '🟢 Low'       },
]

const STATUS_OPTIONS = [
  { value: '',          label: 'Any Status'   },
  { value: 'completed', label: '✅ Completed'  },
  { value: 'pending',   label: '⏳ Pending'    },
  { value: 'skipped',   label: '⟳ Skipped'    },
]

const SECTION_OPTIONS = [
  { value: '',                    label: 'Any Section'    },
  { value: SECTIONS.HAVE_TO_DO,   label: '🔴 Have To Do'  },
  { value: SECTIONS.NEED_TO_DO,   label: '🟡 Need To Do'  },
  { value: SECTIONS.WOULD_DO,     label: '🟢 Would Do'    },
]

export default function SearchFilterBar({
  filters,
  onChange,
  resultCount,
  totalCount,
}) {
  const settings    = useAppStore(s => s.settings)
  const accent      = getGlobalAccentColor(settings)
  const [expanded,  setExpanded] = useState(false)

  const hasActiveFilters =
    filters.search   !== '' ||
    filters.section  !== '' ||
    filters.priority !== '' ||
    filters.status   !== ''

  function update(key, value) {
    onChange({ ...filters, [key]: value })
  }

  function clearAll() {
    onChange({
      search:   '',
      section:  '',
      priority: '',
      status:   '',
    })
  }

  return (
    <div className='space-y-2'>

      {/* Search row */}
      <div className='flex items-center gap-2'>

        {/* Search input */}
        <div className='flex-1 relative'>
          <span className='absolute left-3 top-1/2
            -translate-y-1/2 text-slate-400 text-sm
            pointer-events-none'>
            🔍
          </span>
          <input
            type='text'
            value={filters.search}
            onChange={e => update('search', e.target.value)}
            placeholder='Search habits...'
            className='w-full bg-slate-800 border
              border-slate-700 rounded-xl pl-9 pr-9
              py-2.5 text-sm text-white placeholder-slate-500
              focus:outline-none focus:border-indigo-500
              transition-colors'
          />
          {filters.search && (
            <button
              onClick={() => update('search', '')}
              className='absolute right-3 top-1/2
                -translate-y-1/2 text-slate-500
                hover:text-white transition-colors text-sm'
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter toggle button */}
        <button
          onClick={() => setExpanded(e => !e)}
          style={expanded || hasActiveFilters
            ? { backgroundColor: accent }
            : {}
          }
          className={`flex items-center gap-1.5
            px-3 py-2.5 rounded-xl text-sm font-medium
            transition-all flex-shrink-0
            ${expanded || hasActiveFilters
              ? 'text-white'
              : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
        >
          <span>⚙️</span>
          <span>Filter</span>
          {hasActiveFilters && (
            <span className='w-4 h-4 bg-white/20
              rounded-full text-xs flex items-center
              justify-center font-bold'>
              !
            </span>
          )}
        </button>

        {/* Clear button — only when filters active */}
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className='px-3 py-2.5 rounded-xl text-sm
              text-slate-400 hover:text-white
              bg-slate-800 hover:bg-slate-700
              transition-colors flex-shrink-0'
          >
            Clear
          </button>
        )}
      </div>

      {/* Expanded filters */}
      {expanded && (
        <div className='grid grid-cols-3 gap-2
          p-3 bg-slate-800/50 rounded-xl
          border border-slate-700/50'>

          {/* Section filter */}
          <div>
            <p className='text-xs text-slate-500 mb-1.5
              font-medium'>
              Section
            </p>
            <div className='space-y-1'>
              {SECTION_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => update('section', opt.value)}
                  style={filters.section === opt.value
                    ? { backgroundColor: accent + '30',
                        borderColor:      accent + '60',
                        color:            accent }
                    : {}
                  }
                  className={`w-full text-left px-2 py-1.5
                    rounded-lg text-xs transition-all border
                    ${filters.section === opt.value
                      ? 'border font-medium'
                      : 'border-transparent text-slate-400'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Priority filter */}
          <div>
            <p className='text-xs text-slate-500 mb-1.5
              font-medium'>
              Priority
            </p>
            <div className='space-y-1'>
              {PRIORITY_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => update('priority', opt.value)}
                  style={filters.priority === opt.value
                    ? { backgroundColor: accent + '30',
                        borderColor:      accent + '60',
                        color:            accent }
                    : {}
                  }
                  className={`w-full text-left px-2 py-1.5
                    rounded-lg text-xs transition-all border
                    ${filters.priority === opt.value
                      ? 'border font-medium'
                      : 'border-transparent text-slate-400'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status filter */}
          <div>
            <p className='text-xs text-slate-500 mb-1.5
              font-medium'>
              Status
            </p>
            <div className='space-y-1'>
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => update('status', opt.value)}
                  style={filters.status === opt.value
                    ? { backgroundColor: accent + '30',
                        borderColor:      accent + '60',
                        color:            accent }
                    : {}
                  }
                  className={`w-full text-left px-2 py-1.5
                    rounded-lg text-xs transition-all border
                    ${filters.status === opt.value
                      ? 'border font-medium'
                      : 'border-transparent text-slate-400'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results count — only when filtering */}
      {hasActiveFilters && (
        <div className='flex items-center gap-2 px-1'>
          <span className='text-xs text-slate-400'>
            Showing
          </span>
          <span
            className='text-xs font-bold'
            style={{ color: accent }}
          >
            {resultCount}
          </span>
          <span className='text-xs text-slate-400'>
            of {totalCount} habits
          </span>
          {resultCount === 0 && (
            <span className='text-xs text-slate-500 ml-1'>
              — no matches found
            </span>
          )}
        </div>
      )}
    </div>
  )
}