import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/database'
import {
  createCategory,
  deleteCategory,
  mergeCategories,
} from '../../db/categories.db'
import {
  getAllTemplates,
  incrementTemplateUsage,
} from '../../db/templates.db'
import { createHabit } from '../../db/habits.db'
import { useAppStore } from '../../store/index'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

const ICON_OPTIONS = [
  '💪','🧘','📚','💼','🏃','💧','🥗','😴','✍️','🎯',
  '🎨','🎵','💰','🏠','👥','⚡','🌱','🔥','⭐','🎮',
  '📝','🚴','🏋️','🧹','💊','☕','🍎','🌙','🎪','🏆',
]

const COLOR_OPTIONS = [
  '#EF4444','#F97316','#EAB308','#22C55E',
  '#10B981','#3B82F6','#6366F1','#8B5CF6',
  '#EC4899','#14B8A6','#F59E0B','#64748B',
]

export default function TagsScreen() {
  const [tab, setTab] = useState('categories')
  const [showAdd, setShowAdd] = useState(false)
  const [showDelete, setShowDelete] = useState(null)
  const [newCat, setNewCat] = useState({
    name: '', icon: '📌', color: '#4F46E5',
  })
  const [templates, setTemplates] = useState([])
  const [templatesLoaded, setTemplatesLoaded] = useState(false)
  const addToast = useAppStore(s => s.addToast)
  const navigate = useNavigate()

  const categories = useLiveQuery(
    () => db.categories.toArray(), []
  ) || []

  // Load templates when tab switches
  async function handleTabChange(t) {
    setTab(t)
    if (t === 'templates' && !templatesLoaded) {
      const all = await getAllTemplates()
      setTemplates(all)
      setTemplatesLoaded(true)
    }
  }

  async function handleAddCategory() {
    if (!newCat.name.trim()) return
    await createCategory(newCat)
    addToast({
      type: 'success',
      message: `Category "${newCat.name}" created!`,
      icon: '✅',
    })
    setNewCat({ name: '', icon: '📌', color: '#4F46E5' })
    setShowAdd(false)
  }

  async function handleDeleteCategory(id) {
    try {
      await deleteCategory(id)
      addToast({
        type: 'success',
        message: 'Category deleted',
        icon: '🗑️',
      })
    } catch (err) {
      addToast({
        type: 'error',
        message: err.message,
        icon: '❌',
      })
    }
  }

  async function handleUseTemplate(template) {
    await incrementTemplateUsage(template.id)
    await createHabit({
      ...template.default_config,
      name: template.name,
      description: template.description,
      category_id: template.category_id,
      section: template.section || 'need_to_do',
      duration_minutes: template.duration_minutes || 30,
      start_date: new Date().toISOString().split('T')[0],
    })
    addToast({
      type: 'success',
      message: `"${template.name}" added to your habits!`,
      icon: '🎉',
    })
    navigate('/')
  }

  // Group templates by category
  const templatesByCategory = templates.reduce((acc, t) => {
    const key = t.category_id || 'other'
    if (!acc[key]) acc[key] = []
    acc[key].push(t)
    return acc
  }, {})

  return (
    <div className='space-y-6 max-w-4xl mx-auto'>

      {/* Header */}
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold text-white'>
          Tags & Categories
        </h1>
        {tab === 'categories' && (
          <Button onClick={() => setShowAdd(true)}>
            ➕ Add Category
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className='flex gap-2 bg-slate-900 rounded-xl p-1'>
        {[
          { value: 'categories', label: '🏷️ Categories' },
          { value: 'templates',  label: '📋 Templates'  },
        ].map(t => (
          <button
            key={t.value}
            onClick={() => handleTabChange(t.value)}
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

      {/* Categories Tab */}
      {tab === 'categories' && (
        <div>
          {categories.length === 0 ? (
            <div className='card text-center py-12'>
              <p className='text-slate-400'>
                No categories yet. Add one to get started.
              </p>
            </div>
          ) : (
            <div className='grid grid-cols-2 md:grid-cols-3
              lg:grid-cols-4 gap-4'>
              {categories.map(cat => (
                <div
                  key={cat.id}
                  className='card flex items-center gap-3
                    hover:border-slate-600 transition-colors'
                  style={{
                    borderLeft: `4px solid ${cat.color}`,
                  }}
                >
                  <span className='text-2xl flex-shrink-0'>
                    {cat.icon}
                  </span>
                  <div className='flex-1 min-w-0'>
                    <p className='font-medium text-white text-sm
                      truncate'>
                      {cat.name}
                    </p>
                    {cat.is_system && (
                      <p className='text-xs text-slate-500'>
                        System
                      </p>
                    )}
                  </div>
                  {!cat.is_system && (
                    <button
                      onClick={() => setShowDelete(cat)}
                      className='text-slate-600 hover:text-red-400
                        transition-colors text-sm flex-shrink-0'
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Templates Tab */}
      {tab === 'templates' && (
        <div className='space-y-6'>
          {templates.length === 0 ? (
            <div className='card text-center py-12'>
              <p className='text-slate-400'>
                Loading templates...
              </p>
            </div>
          ) : (
            Object.entries(templatesByCategory).map(
              ([catId, tmpls]) => {
                const cat = categories.find(c => c.id === catId)
                return (
                  <div key={catId}>
                    <h3 className='font-bold text-slate-300 mb-3
                      flex items-center gap-2'>
                      <span>{cat?.icon || '📋'}</span>
                      <span>{cat?.name || 'Other'}</span>
                    </h3>
                    <div className='grid grid-cols-1 md:grid-cols-2
                      gap-3'>
                      {tmpls.map(tmpl => (
                        <div
                          key={tmpl.id}
                          className='card hover:border-slate-600
                            transition-colors'
                        >
                          <div className='flex items-start
                            justify-between gap-3'>
                            <div className='flex items-center
                              gap-3 flex-1 min-w-0'>
                              <span className='text-2xl flex-shrink-0'>
                                {tmpl.default_config?.icon || '📌'}
                              </span>
                              <div className='min-w-0'>
                                <p className='font-medium text-white
                                  text-sm truncate'>
                                  {tmpl.name}
                                </p>
                                <p className='text-xs text-slate-400
                                  mt-0.5'>
                                  {tmpl.description}
                                </p>
                                <div className='flex items-center
                                  gap-2 mt-1'>
                                  {tmpl.duration_minutes && (
                                    <span className='text-xs
                                      text-slate-500'>
                                      ⏱ {tmpl.duration_minutes}m
                                    </span>
                                  )}
                                  <span className='text-xs
                                    text-slate-500 capitalize'>
                                    {tmpl.default_config
                                      ?.evaluation_type
                                      ?.replace('_', ' ')}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <Button
                              size='sm'
                              onClick={() => handleUseTemplate(tmpl)}
                              className='flex-shrink-0'
                            >
                              Use
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              }
            )
          )}
        </div>
      )}

      {/* Add Category Modal */}
      <Modal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        title='Add Category'
        size='sm'
      >
        <div className='space-y-4'>
          <Input
            label='Category Name'
            value={newCat.name}
            onChange={e =>
              setNewCat(p => ({ ...p, name: e.target.value }))
            }
            placeholder='e.g. Self Care, Side Projects...'
          />

          <div>
            <p className='label'>Icon</p>
            <div className='flex flex-wrap gap-1.5'>
              {ICON_OPTIONS.map(icon => (
                <button
                  key={icon}
                  onClick={() =>
                    setNewCat(p => ({ ...p, icon }))
                  }
                  className={`text-2xl p-1.5 rounded-lg
                    transition-all
                    ${newCat.icon === icon
                      ? 'bg-indigo-900 ring-2 ring-indigo-500'
                      : 'hover:bg-slate-800'
                    }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className='label'>Color</p>
            <div className='flex gap-2 flex-wrap'>
              {COLOR_OPTIONS.map(c => (
                <button
                  key={c}
                  onClick={() =>
                    setNewCat(p => ({ ...p, color: c }))
                  }
                  className={`w-8 h-8 rounded-full transition-all
                    ${newCat.color === c
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                      : 'hover:scale-105'
                    }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className='flex items-center gap-3 p-3
            bg-slate-800 rounded-xl'>
            <span className='text-2xl'>{newCat.icon}</span>
            <span
              className='font-medium text-sm'
              style={{ color: newCat.color }}
            >
              {newCat.name || 'Category Preview'}
            </span>
          </div>

          <Button
            onClick={handleAddCategory}
            className='w-full'
            disabled={!newCat.name.trim()}
          >
            Create Category
          </Button>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={Boolean(showDelete)}
        onClose={() => setShowDelete(null)}
        onConfirm={() =>
          showDelete && handleDeleteCategory(showDelete.id)
        }
        title='Delete Category'
        message={`Delete "${showDelete?.name}"? Habits in this category will become uncategorized.`}
        confirmLabel='Delete'
        danger={true}
      />
    </div>
  )
}