const TYPES = [
  {
    value: 'daily_habit',
    label: 'Daily Habit',
    icon: '🔄',
    desc: 'Repeats on a schedule',
  },
  {
    value: 'periodic_task',
    label: 'Periodic Task',
    icon: '📅',
    desc: 'Custom interval repeat',
  },
  {
    value: 'one_time_task',
    label: 'One-Time Task',
    icon: '✅',
    desc: 'Single occurrence',
  },
]

export default function TaskTypeSelector({ value, onChange }) {
  return (
    <div className='card space-y-3'>
      <h2 className='font-bold text-white'>Task Type</h2>
      <div className='grid grid-cols-3 gap-3'>
        {TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={`p-4 rounded-xl border-2 text-left
              transition-all
              ${value === t.value
                ? 'border-indigo-500 bg-indigo-900/30'
                : 'border-slate-700 hover:border-slate-600 bg-slate-800/50'
              }`}
          >
            <div className='text-2xl mb-2'>{t.icon}</div>
            <div className='font-medium text-white text-sm'>
              {t.label}
            </div>
            <div className='text-xs text-slate-400 mt-1'>
              {t.desc}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}