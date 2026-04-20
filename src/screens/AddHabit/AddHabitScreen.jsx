import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createHabit, updateHabit } from '../../db/habits.db'
import { db } from '../../db/database'
import { useAppStore } from '../../store/index'
import Button from '../../components/ui/Button'
import TaskTypeSelector from './TaskTypeSelector'
import GeneralInfoForm from './GeneralInfoForm'
import FrequencyForm from './FrequencyForm'
import EvaluationForm from './EvaluationForm'
import GoalsForm from './GoalsForm'
import ColorPicker from '../../components/ui/ColorPicker'
import IkigaiPicker from '../../components/ui/IkigaiPicker'
import { SECTION_COLORS, SECTION_LABELS } from '../../utils/constants'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { IKIGAI_TAGS } from '../../components/ui/IkigaiPicker'

const DEFAULT_FORM = {
  name:              '',
  description:       '',
  type:              'daily_habit',
  section:           'need_to_do',
  duration_minutes:  30,
  category_id:       null,
  icon:              '📌',
  color:             '#4F46E5',
  priority:          'medium',
  start_date:        new Date().toISOString().split('T')[0],
  end_date:          '',
  reminder_time:     '',
  scheduled_time:    '',
  tags:              [],
  frequency_type:    'daily',
  frequency_config:  {},
  evaluation_type:   'yes_no',
  evaluation_config: {},
  weekly_goal:       '',
  monthly_goal:      '',
  notes:             '',
  accent_color:      null,
  ikigai_tag:        null,
}

const PRIORITY_COLORS = {
  high:   '#ef4444',
  medium: '#f59e0b',
  low:    '#22c55e',
}

const EVAL_LABELS = {
  yes_no:    '✅ Yes / No',
  numeric:   '🔢 Numeric',
  checklist: '📋 Checklist',
  timer:     '⏱️ Timer',
  stopwatch: '⏲️ Stopwatch',
}

function formatDuration(mins) {
  if (!mins) return null
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

// ── Live Preview Card ─────────────────────────────────────
function HabitPreviewCard({ form }) {
  const accentColor =
    form.accent_color ||
    SECTION_COLORS[form.section] ||
    '#6366f1'

  const ikigaiTag = IKIGAI_TAGS.find(t => t.value === form.ikigai_tag)

  return (
    <div className='space-y-4'>
      <p className='text-xs font-bold text-slate-500
        uppercase tracking-widest'>
        Live Preview
      </p>

      {/* Habit card preview */}
      <div
        className='rounded-2xl border p-4 space-y-3
          transition-all duration-300'
        style={{
          backgroundColor: accentColor + '08',
          borderColor:     accentColor + '40',
        }}
      >
        {/* Top row */}
        <div className='flex items-center gap-3'>
          {/* Color bar */}
          <div
            className='w-1 self-stretch rounded-full flex-shrink-0'
            style={{ backgroundColor: accentColor }}
          />
          {/* Icon */}
          <span className='text-3xl flex-shrink-0'>
            {form.icon || '📌'}
          </span>
          {/* Name + meta */}
          <div className='flex-1 min-w-0'>
            <p className='font-bold text-white text-sm truncate'>
              {form.name || (
                <span className='text-slate-600 italic'>
                  Habit name...
                </span>
              )}
            </p>
            <div className='flex items-center gap-2
              flex-wrap mt-0.5'>
              {form.duration_minutes > 0 && (
                <span className='text-xs text-slate-400'>
                  ⏱ {formatDuration(form.duration_minutes)}
                </span>
              )}
              <span
                className='text-xs font-medium capitalize'
                style={{
                  color: PRIORITY_COLORS[form.priority]
                    || '#94a3b8',
                }}
              >
                {form.priority}
              </span>
              {form.scheduled_time && (
                <span className='text-xs text-slate-400'>
                  🕐 {form.scheduled_time}
                </span>
              )}
            </div>
          </div>
          {/* Completion button */}
          <div
            className='w-9 h-9 rounded-full border-2
              flex-shrink-0 flex items-center
              justify-center'
            style={{ borderColor: accentColor }}
          >
            <span
              className='text-sm font-bold'
              style={{ color: accentColor }}
            >
              ✓
            </span>
          </div>
        </div>

        {/* Section badge */}
        <div className='flex items-center gap-2 flex-wrap'>
          <span
            className='text-xs px-2.5 py-1 rounded-full
              font-medium'
            style={{
              backgroundColor: SECTION_COLORS[form.section] + '20',
              color:           SECTION_COLORS[form.section],
            }}
          >
            {SECTION_LABELS[form.section] || form.section}
          </span>
          <span className='text-xs px-2.5 py-1 rounded-full
            bg-slate-800 text-slate-400 font-medium'>
            {EVAL_LABELS[form.evaluation_type] || '✅ Yes / No'}
          </span>
          {form.frequency_type && (
            <span className='text-xs px-2.5 py-1 rounded-full
              bg-slate-800 text-slate-400 font-medium
              capitalize'>
              🔁 {form.frequency_type.replace('_', ' ')}
            </span>
          )}
        </div>

        {/* Description */}
        {form.description && (
          <p className='text-xs text-slate-400 leading-relaxed
            border-t border-slate-800 pt-2'>
            {form.description}
          </p>
        )}

        {/* Ikigai tag */}
        {ikigaiTag && (
          <div
            className='flex items-center gap-2 text-xs
              px-3 py-1.5 rounded-xl w-fit'
            style={{
              backgroundColor: ikigaiTag.color + '15',
              color:           ikigaiTag.color,
            }}
          >
            <span>{ikigaiTag.emoji}</span>
            <span className='font-bold'>{ikigaiTag.label}</span>
          </div>
        )}

        {/* Tags */}
        {form.tags?.length > 0 && (
          <div className='flex flex-wrap gap-1.5 pt-1'>
            {form.tags.map(tag => (
              <span
                key={tag}
                className='text-xs bg-slate-800
                  text-slate-400 px-2 py-0.5 rounded-lg'
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Quick stats */}
      <div className='grid grid-cols-2 gap-2'>
        {[
          {
            label: 'Section',
            value: SECTION_LABELS[form.section] || '—',
            icon:  '📋',
          },
          {
            label: 'Duration',
            value: formatDuration(form.duration_minutes) || '—',
            icon:  '⏱',
          },
          {
            label: 'Tracking',
            value: EVAL_LABELS[form.evaluation_type] || '—',
            icon:  '📊',
          },
          {
            label: 'Priority',
            value: form.priority
              ? form.priority.charAt(0).toUpperCase() +
                form.priority.slice(1)
              : '—',
            icon: '🎯',
          },
        ].map(stat => (
          <div
            key={stat.label}
            className='bg-slate-800/60 rounded-xl p-3
              border border-slate-700/50'
          >
            <p className='text-xs text-slate-500 mb-0.5'>
              {stat.icon} {stat.label}
            </p>
            <p className='text-sm font-bold text-white
              truncate'>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tips */}
      <div
        className='rounded-xl p-4 space-y-2'
        style={{
          backgroundColor: '#1e1b4b20',
          borderLeft:      '3px solid #6366f1',
        }}
      >
        <p className='text-xs font-bold text-indigo-400
          uppercase tracking-wide'>
          💡 Tips
        </p>
        <ul className='space-y-1.5'>
          {[
            'Give your habit a clear, action-focused name',
            'Start with short durations — you can always increase',
            'Link it to an existing habit for best results',
            'Set a scheduled time to build a consistent routine',
            'Tag the Ikigai "why" to stay motivated long-term',
          ].map((tip, i) => (
            <li
              key={i}
              className='text-xs text-slate-400
                flex items-start gap-2'
            >
              <span className='text-indigo-500 mt-0.5
                flex-shrink-0'>
                ›
              </span>
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// ── Main Screen ───────────────────────────────────────────
export default function AddHabitScreen() {
  const navigate  = useNavigate()
  const { id }    = useParams()
  const { addToast, settings } = useAppStore()
  const accent    = getGlobalAccentColor(settings)
  const isEdit    = Boolean(id)

  const [form,   setForm]   = useState(DEFAULT_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isEdit) {
      db.habits.get(id).then(habit => {
        if (habit) setForm(habit)
      })
    }
  }, [id])

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }))
    if (errors[field]) {
      setErrors(e => ({ ...e, [field]: null }))
    }
  }

  function validate() {
    const e = {}
    if (!form.name.trim())  e.name       = 'Habit name is required'
    if (!form.section)      e.section    = 'Please select a section'
    if (!form.start_date)   e.start_date = 'Start date is required'
    if (form.type === 'weekly' &&
      (!form.frequency_config?.days?.length)) {
      e.frequency = 'Please select at least one day'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!validate()) {
      addToast({
        type:    'error',
        message: 'Please fix the errors before saving',
        icon:    '❌',
      })
      return
    }
    setSaving(true)
    try {
      if (isEdit) {
        await updateHabit(id, form)
        addToast({
          type:    'success',
          message: `${form.name} updated successfully!`,
          icon:    '✅',
        })
      } else {
        await createHabit(form)
        addToast({
          type:    'success',
          message: `${form.name} created successfully!`,
          icon:    '🎉',
        })
      }
      navigate('/')
    } catch (err) {
      console.error('Save error:', err)
      addToast({
        type:    'error',
        message: 'Something went wrong. Please try again.',
        icon:    '❌',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='w-full pb-10'>

      {/* Header */}
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-2xl font-bold text-white'>
            {isEdit ? 'Edit Habit' : 'Add New Habit'}
          </h1>
          <p className='text-slate-400 text-sm mt-1'>
            {isEdit
              ? 'Update your habit details below'
              : 'Fill in the details to create a new habit'
            }
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className='text-slate-400 hover:text-white
            transition-colors text-sm flex items-center gap-1'
        >
          ✕ Cancel
        </button>
      </div>

      {/* 2-column layout */}
      <div className='grid grid-cols-1 xl:grid-cols-[1fr_360px]
        gap-6 items-start'>

        {/* ── Left column — form ── */}
        <div className='space-y-5 min-w-0'>

          {/* Task Type */}
          <TaskTypeSelector
            value={form.type}
            onChange={v => update('type', v)}
          />

          {/* General Info */}
          <GeneralInfoForm
            form={form}
            errors={errors}
            onChange={update}
          />

          {/* Frequency */}
          {form.type !== 'one_time_task' && (
            <FrequencyForm form={form} onChange={update} />
          )}

          {/* Evaluation */}
          <EvaluationForm form={form} onChange={update} />

          {/* Goals */}
          <GoalsForm form={form} onChange={update} />

          {/* Accent Color */}
          <ColorPicker
            value={form.accent_color}
            onChange={val =>
              setForm(f => ({ ...f, accent_color: val }))
            }
          />

          {/* Ikigai */}
          <div className='card space-y-3'>
            <IkigaiPicker
              value={form.ikigai_tag}
              onChange={val => update('ikigai_tag', val)}
            />
          </div>

          {/* Save — mobile (shown below xl) */}
          <div className='flex gap-3 pt-2 xl:hidden'>
            <Button
              onClick={handleSave}
              disabled={saving}
              className='flex-1 py-3 text-base'
            >
              {saving
                ? '⏳ Saving...'
                : isEdit
                  ? '💾 Save Changes'
                  : '🎉 Create Habit'
              }
            </Button>
            <Button
              variant='secondary'
              onClick={() => navigate(-1)}
              className='py-3'
            >
              Cancel
            </Button>
          </div>
        </div>

        {/* ── Right column — preview + save ── */}
        <div className='space-y-5 hidden xl:block'>

          {/* Save button — sticky at top of right col */}
          <div
            className='sticky top-6 space-y-3 p-4
              rounded-2xl border border-slate-800
              bg-slate-900/80 backdrop-blur-sm'
          >
            <Button
              onClick={handleSave}
              disabled={saving}
              className='w-full py-3 text-base'
            >
              {saving
                ? '⏳ Saving...'
                : isEdit
                  ? '💾 Save Changes'
                  : '🎉 Create Habit'
              }
            </Button>
            <Button
              variant='secondary'
              onClick={() => navigate(-1)}
              className='w-full py-2.5'
            >
              Cancel
            </Button>

            {/* Completion checklist */}
            <div className='pt-2 border-t border-slate-800
              space-y-1.5'>
              {[
                { label: 'Habit name',      done: !!form.name.trim()          },
                { label: 'Section chosen',  done: !!form.section               },
                { label: 'Duration set',    done: form.duration_minutes > 0    },
                { label: 'Tracking method', done: !!form.evaluation_type       },
                { label: 'Ikigai tagged',   done: !!form.ikigai_tag            },
              ].map(item => (
                <div
                  key={item.label}
                  className='flex items-center gap-2'
                >
                  <div
                    className={`w-4 h-4 rounded-full border
                      flex items-center justify-center
                      text-xs flex-shrink-0 transition-all
                      ${item.done
                        ? 'bg-green-500 border-green-500 text-white'
                        : 'border-slate-600'
                      }`}
                  >
                    {item.done && '✓'}
                  </div>
                  <span
                    className={`text-xs transition-colors
                      ${item.done
                        ? 'text-slate-300'
                        : 'text-slate-600'
                      }`}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Live preview */}
          <HabitPreviewCard form={form} />
        </div>
      </div>
    </div>
  )
}