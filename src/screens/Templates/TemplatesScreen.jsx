import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { db } from '../../db/database'
import {
  getAllTemplates,
  deleteTemplate,
  saveTemplate,
} from '../../db/templates.db'
import {
  BUILTIN_TEMPLATES,
  TEMPLATE_CATEGORIES,
} from '../../data/builtinTemplates'
import { useAppStore } from '../../store/index'
import { SECTION_LABELS } from '../../utils/constants'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

const CATEGORY_ICONS = {
  Health:  '❤️',
  Fitness: '💪',
  Mind:    '🧠',
  Work:    '💼',
  Social:  '👥',
  Finance: '💰',
  Custom:  '⭐',
}

function TemplateCard({
  template,
  onAdd,
  onDelete,
  adding,
  added,
}) {
  const isCustom = template.is_custom

  return (
    <div className='card hover:border-slate-600
      transition-all group'>

      {/* Header */}
      <div className='flex items-start gap-3'>
        <span className='text-3xl flex-shrink-0'>
          {template.icon || '📌'}
        </span>
        <div className='flex-1 min-w-0'>
          <div className='flex items-center gap-2'>
            <p className='font-bold text-white text-sm
              truncate'>
              {template.name}
            </p>
            {isCustom && (
              <span className='text-xs bg-indigo-900/40
                text-indigo-400 px-2 py-0.5 rounded-full
                flex-shrink-0'>
                Custom
              </span>
            )}
          </div>
          <div className='flex items-center gap-2 mt-1
            flex-wrap'>
            <span className='text-xs text-slate-400'>
              {SECTION_LABELS[template.section]}
            </span>
            <span className='text-slate-700'>·</span>
            <span className='text-xs text-slate-400 capitalize'>
              {template.priority} priority
            </span>
            <span className='text-slate-700'>·</span>
            <span className='text-xs text-slate-400 capitalize'>
              {template.evaluation_type?.replace('_', '/')}
            </span>
            {template.duration_minutes > 0 && (
              <>
                <span className='text-slate-700'>·</span>
                <span className='text-xs text-slate-400'>
                  ⏱ {template.duration_minutes}m
                </span>
              </>
            )}
          </div>
          {template.notes && (
            <p className='text-xs text-slate-500 mt-1.5
              line-clamp-2'>
              {template.notes}
            </p>
          )}

          {/* Checklist preview */}
          {template.evaluation_type === 'checklist' &&
           template.evaluation_config?.items?.length > 0 && (
            <div className='mt-2 space-y-1'>
              {template.evaluation_config.items
                .slice(0, 3)
                .map((item, i) => (
                  <div
                    key={i}
                    className='flex items-center gap-1.5'
                  >
                    <div className='w-3 h-3 rounded border
                      border-slate-600 flex-shrink-0' />
                    <span className='text-xs text-slate-400'>
                      {item}
                    </span>
                  </div>
                ))}
            </div>
          )}

          {/* Numeric target preview */}
          {template.evaluation_type === 'numeric' &&
           template.evaluation_config?.target && (
            <p className='text-xs text-indigo-400 mt-1.5'>
              🎯 Target: {template.evaluation_config.target}{' '}
              {template.evaluation_config.unit || ''}
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className='flex items-center justify-between
        mt-4 pt-3 border-t border-slate-800'>
        {isCustom && onDelete && (
          <button
            onClick={() => onDelete(template)}
            className='text-xs text-slate-600
              hover:text-red-400 transition-colors'
          >
            🗑️ Delete
          </button>
        )}
        {!isCustom && (
          <div />
        )}

        <button
          onClick={() => onAdd(template)}
          disabled={adding || added}
          className={`flex items-center gap-2 px-4 py-2
            text-sm font-bold rounded-xl transition-all
            ${added
              ? 'bg-green-700 text-white cursor-default'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50'
            }`}
        >
          {adding ? (
            <>⏳ Adding...</>
          ) : added ? (
            <>✅ Added!</>
          ) : (
            <>➕ Add Habit</>
          )}
        </button>
      </div>
    </div>
  )
}

export default function TemplatesScreen() {
  const navigate    = useNavigate()
  const { addToast } = useAppStore()

  const [customTemplates, setCustomTemplates] = useState([])
  const [loading, setLoading]   = useState(true)
  const [category, setCategory] = useState('All')
  const [search, setSearch]     = useState('')
  const [tab, setTab]           = useState('builtin')
  const [addingId, setAddingId] = useState(null)
  const [addedIds, setAddedIds] = useState(new Set())
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    loadCustom()
  }, [])

  async function loadCustom() {
    setLoading(true)
    try {
      const list = await getAllTemplates()
      setCustomTemplates(list)
    } catch (err) {
      console.error('Templates load error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleAdd(template) {
    setAddingId(template.id)
    try {
      const now = new Date().toISOString()
      await db.habits.add({
        id:               uuidv4(),
        name:             template.name,
        icon:             template.icon || '📌',
        section:          template.section || 'would_do',
        priority:         template.priority || 'medium',
        evaluation_type:  template.evaluation_type || 'yes_no',
        evaluation_config: template.evaluation_config || {},
        frequency_type:   template.frequency_type || 'daily',
        frequency_config: template.frequency_config || {},
        duration_minutes: template.duration_minutes || 0,
        notes:            template.notes || '',
        is_active:        true,
        is_archived:      false,
        is_paused:        false,
        paused_until:     null,
        streak_current:   0,
        streak_best:      0,
        display_order:    999,
        created_at:       now,
        updated_at:       now,
      })

      setAddedIds(prev => new Set([...prev, template.id]))

      addToast({
        type:    'success',
        message: `✅ ${template.name} added to your habits!`,
        icon:    '➕',
      })
    } catch (err) {
      console.error('Add template error:', err)
      addToast({
        type:    'error',
        message: 'Failed to add habit. Please try again.',
        icon:    '❌',
      })
    } finally {
      setAddingId(null)
    }
  }

  async function handleDeleteTemplate(template) {
    setDeleteTarget(template)
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      await deleteTemplate(deleteTarget.id)
      setCustomTemplates(prev =>
        prev.filter(t => t.id !== deleteTarget.id)
      )
      addToast({
        type:    'success',
        message: `Template deleted`,
        icon:    '🗑️',
      })
    } catch (err) {
      console.error('Delete template error:', err)
    } finally {
      setDeleteTarget(null)
    }
  }

  // Filter builtin templates
  const filteredBuiltin = BUILTIN_TEMPLATES.filter(t => {
    const matchCat    = category === 'All' ||
      t.category === category
    const matchSearch = !search ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.notes?.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  // Filter custom templates
  const filteredCustom = customTemplates.filter(t => {
    return !search ||
      t.name.toLowerCase().includes(search.toLowerCase())
  })

  const categories = ['All', ...TEMPLATE_CATEGORIES]

  return (
    <div className='space-y-5 max-w-3xl mx-auto'>

      {/* Header */}
      <div className='flex items-center justify-between
        flex-wrap gap-3'>
        <div>
          <h1 className='text-2xl font-bold text-white'>
            Habit Templates
          </h1>
          <p className='text-slate-400 text-sm mt-1'>
            {BUILTIN_TEMPLATES.length} built-in templates
            + {customTemplates.length} custom
          </p>
        </div>
        <button
          onClick={() => navigate('/add-habit')}
          className='btn-primary text-sm px-4 py-2'
        >
          ➕ Create Custom
        </button>
      </div>

      {/* Search */}
      <div className='relative'>
        <span className='absolute left-3 top-1/2
          -translate-y-1/2 text-slate-400'>
          🔍
        </span>
        <input
          type='text'
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder='Search templates...'
          className='input-field pl-9 w-full'
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className='absolute right-3 top-1/2
              -translate-y-1/2 text-slate-400
              hover:text-white transition-colors'
          >
            ✕
          </button>
        )}
      </div>

      {/* Tab switcher */}
      <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
        {[
          {
            value: 'builtin',
            label: `📦 Built-in (${BUILTIN_TEMPLATES.length})`,
          },
          {
            value: 'custom',
            label: `⭐ My Templates (${customTemplates.length})`,
          },
        ].map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors
              ${tab === t.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Category filter — builtin only */}
      {tab === 'builtin' && (
        <div className='flex gap-2 flex-wrap'>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`flex items-center gap-1.5
                px-3 py-1.5 rounded-xl text-xs font-medium
                transition-colors
                ${category === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
            >
              {CATEGORY_ICONS[cat] || '📦'} {cat}
            </button>
          ))}
        </div>
      )}

      {/* Builtin templates */}
      {tab === 'builtin' && (
        <>
          {filteredBuiltin.length === 0 ? (
            <div className='card text-center py-12'>
              <p className='text-slate-400'>
                No templates match your search
              </p>
            </div>
          ) : (
            <div className='grid grid-cols-1 md:grid-cols-2
              gap-4'>
              {filteredBuiltin.map(template => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onAdd={handleAdd}
                  adding={addingId === template.id}
                  added={addedIds.has(template.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Custom templates */}
      {tab === 'custom' && (
        <>
          {loading ? (
            <div className='card text-center py-12'>
              <p className='text-slate-400'>
                Loading your templates...
              </p>
            </div>
          ) : filteredCustom.length === 0 ? (
            <div className='card text-center py-12 space-y-3'>
              <div className='text-5xl'>⭐</div>
              <p className='text-white font-bold'>
                No custom templates yet
              </p>
              <p className='text-slate-400 text-sm'>
                Go to any habit on the Tracker screen,
                open its Detail Drawer and click
                "Save as Template"
              </p>
              <button
                onClick={() => navigate('/')}
                className='btn-primary text-sm px-4 py-2
                  mx-auto block'
              >
                Go to Tracker
              </button>
            </div>
          ) : (
            <div className='grid grid-cols-1 md:grid-cols-2
              xl:grid-cols-3 2xl:grid-cols-4 gap-4'>
              {filteredCustom.map(template => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onAdd={handleAdd}
                  onDelete={handleDeleteTemplate}
                  adding={addingId === template.id}
                  added={addedIds.has(template.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Delete confirm dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title='Delete Template'
        message={`Delete the "${deleteTarget?.name}" template? This cannot be undone.`}
        confirmLabel='Delete'
        danger={true}
      />

    </div>
  )
}