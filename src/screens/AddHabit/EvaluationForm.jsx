import Input from '../../components/ui/Input'

const EVAL_OPTIONS = [
  {
    value: 'yes_no',
    label: '✅ Yes / No',
    desc: 'Simple checkbox — done or not done',
  },
  {
    value: 'numeric',
    label: '🔢 Numeric Value',
    desc: 'Track a number like glasses of water or pages read',
  },
  {
    value: 'checklist',
    label: '📋 Checklist',
    desc: 'Multiple sub-tasks to tick off one by one',
  },
  {
    value: 'timer',
    label: '⏱️ Timer',
    desc: 'Track duration — linked to the Timer screen',
  },
  {
    value: 'stopwatch',
    label: '⏲️ Stopwatch',
    desc: 'Open-ended time tracking session',
  },
]

export default function EvaluationForm({ form, onChange }) {
  const ec = form.evaluation_config || {}

  function updateEC(key, value) {
    onChange('evaluation_config', { ...ec, [key]: value })
  }

  function addChecklistItem() {
    const items = ec.items || []
    updateEC('items', [...items, { label: '', done: false }])
  }

  function updateChecklistItem(index, label) {
    const items = [...(ec.items || [])]
    items[index] = { ...items[index], label }
    updateEC('items', items)
  }

  function removeChecklistItem(index) {
    const items = [...(ec.items || [])]
    items.splice(index, 1)
    updateEC('items', items)
  }

  return (
    <div className='card space-y-4'>
      <h2 className='font-bold text-white'>
        How to Track Completion
      </h2>

      {/* Evaluation type selector */}
      <div className='space-y-2'>
        {EVAL_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => onChange('evaluation_type', opt.value)}
            className={`w-full flex items-start gap-3 p-3
              rounded-xl border-2 text-left transition-all
              ${form.evaluation_type === opt.value
                ? 'border-indigo-500 bg-indigo-900/20'
                : 'border-slate-700 hover:border-slate-600 bg-slate-800/30'
              }`}
          >
            <div className='flex-1'>
              <p className='font-medium text-white text-sm'>
                {opt.label}
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                {opt.desc}
              </p>
            </div>
            {form.evaluation_type === opt.value && (
              <span className='text-indigo-400 text-lg mt-0.5'>●</span>
            )}
          </button>
        ))}
      </div>

      {/* Numeric config */}
      {form.evaluation_type === 'numeric' && (
        <div className='grid grid-cols-2 gap-3 pt-2'>
          <Input
            label='Target Value'
            type='number'
            min={1}
            value={ec.target || ''}
            onChange={e => updateEC('target', Number(e.target.value))}
            placeholder='e.g. 8'
          />
          <Input
            label='Unit'
            value={ec.unit || ''}
            onChange={e => updateEC('unit', e.target.value)}
            placeholder='e.g. glasses, km, pages'
          />
        </div>
      )}

      {/* Checklist config */}
      {form.evaluation_type === 'checklist' && (
        <div className='space-y-2 pt-2'>
          <p className='label'>Checklist Items</p>
          {(ec.items || []).map((item, i) => (
            <div key={i} className='flex items-center gap-2'>
              <Input
                value={item.label}
                onChange={e => updateChecklistItem(i, e.target.value)}
                placeholder={`Item ${i + 1}`}
                className='flex-1'
              />
              <button
                onClick={() => removeChecklistItem(i)}
                className='text-slate-500 hover:text-red-400
                  transition-colors px-2 py-2 text-lg'
              >
                ✕
              </button>
            </div>
          ))}
          <button
            onClick={addChecklistItem}
            className='text-sm text-indigo-400 hover:text-indigo-300
              transition-colors font-medium'
          >
            + Add Item
          </button>
        </div>
      )}

      {/* Timer / Stopwatch config */}
      {(form.evaluation_type === 'timer' ||
        form.evaluation_type === 'stopwatch') && (
        <div className='pt-2'>
          <Input
            label='Goal Duration (minutes, optional)'
            type='number'
            min={1}
            value={ec.goal_minutes || ''}
            onChange={e =>
              updateEC('goal_minutes', Number(e.target.value))
            }
            placeholder='e.g. 30'
            helper='Leave empty for no time goal'
          />
        </div>
      )}
    </div>
  )
}