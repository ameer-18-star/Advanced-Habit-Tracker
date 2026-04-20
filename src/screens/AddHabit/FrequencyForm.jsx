import Select from '../../components/ui/Select'
import Input from '../../components/ui/Input'
import { DAYS_OF_WEEK, DAY_LABELS } from '../../utils/constants'

const FREQ_OPTIONS = [
  { value: 'daily',                label: 'Every Day' },
  { value: 'weekly',               label: 'Specific Days of Week' },
  { value: 'monthly',              label: 'Specific Days of Month' },
  { value: 'every_n_days',         label: 'Every N Days' },
  { value: 'some_days_per_period', label: 'X Times Per Week/Month' },
  { value: 'specific_days',        label: 'Specific Dates' },
]

export default function FrequencyForm({ form, onChange }) {
  const fc = form.frequency_config || {}

  function updateFC(key, value) {
    onChange('frequency_config', { ...fc, [key]: value })
  }

  function toggleDay(day) {
    const days = fc.days || []
    updateFC(
      'days',
      days.includes(day)
        ? days.filter(d => d !== day)
        : [...days, day]
    )
  }

  function toggleMonthDay(day) {
    const days = fc.days_of_month || []
    updateFC(
      'days_of_month',
      days.includes(day)
        ? days.filter(d => d !== day)
        : [...days, day]
    )
  }

  return (
    <div className='card space-y-4'>
      <h2 className='font-bold text-white'>Frequency</h2>

      <Select
        label='Repeat Schedule'
        value={form.frequency_type}
        options={FREQ_OPTIONS}
        onChange={e => onChange('frequency_type', e.target.value)}
      />

      {/* Weekly — day picker */}
      {form.frequency_type === 'weekly' && (
        <div>
          <p className='label'>Days of Week</p>
          <div className='flex gap-2 flex-wrap'>
            {DAYS_OF_WEEK.map(d => (
              <button
                key={d}
                onClick={() => toggleDay(d)}
                className={`px-3 py-1.5 rounded-lg text-sm
                  font-medium transition-colors
                  ${(fc.days || []).includes(d)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                {DAY_LABELS[d]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Monthly — day of month picker */}
      {form.frequency_type === 'monthly' && (
        <div>
          <p className='label'>Days of Month</p>
          <div className='flex gap-1.5 flex-wrap'>
            {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
              <button
                key={day}
                onClick={() => toggleMonthDay(day)}
                className={`w-9 h-9 rounded-lg text-sm font-medium
                  transition-colors
                  ${(fc.days_of_month || []).includes(day)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Every N days */}
      {form.frequency_type === 'every_n_days' && (
        <Input
          label='Repeat every how many days?'
          type='number'
          min={2}
          max={365}
          value={fc.n || 2}
          onChange={e => updateFC('n', Number(e.target.value))}
          helper='Example: 7 = once per week, 14 = once every two weeks'
        />
      )}

      {/* Some days per period */}
      {form.frequency_type === 'some_days_per_period' && (
        <div className='grid grid-cols-2 gap-4'>
          <Input
            label='How many times'
            type='number'
            min={1}
            max={30}
            value={fc.count || 3}
            onChange={e => updateFC('count', Number(e.target.value))}
          />
          <Select
            label='Per period'
            value={fc.period || 'week'}
            options={[
              { value: 'week',  label: 'Per Week'  },
              { value: 'month', label: 'Per Month' },
            ]}
            onChange={e => updateFC('period', e.target.value)}
          />
        </div>
      )}

      {/* Daily — no extra config needed */}
      {form.frequency_type === 'daily' && (
        <p className='text-sm text-slate-400 bg-slate-800
          rounded-lg px-4 py-3'>
          ✓ This habit will appear every single day
        </p>
      )}
    </div>
  )
}