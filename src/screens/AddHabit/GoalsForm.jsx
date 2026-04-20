export default function GoalsForm({ form, onChange }) {
  return (
    <div className='card space-y-4'>
      <h2 className='font-bold text-white'>Goals & Notes</h2>

      <div>
        <label className='label'>Weekly Goal</label>
        <textarea
          value={form.weekly_goal || ''}
          onChange={e => onChange('weekly_goal', e.target.value)}
          placeholder='What does success look like this week?'
          className='input-field resize-none h-20 text-sm'
        />
      </div>

      <div>
        <label className='label'>Monthly Goal</label>
        <textarea
          value={form.monthly_goal || ''}
          onChange={e => onChange('monthly_goal', e.target.value)}
          placeholder='Your bigger monthly intention...'
          className='input-field resize-none h-20 text-sm'
        />
      </div>

      <div>
        <label className='label'>Notes & Motivation</label>
        <textarea
          value={form.notes || ''}
          onChange={e => onChange('notes', e.target.value)}
          placeholder='Why does this habit matter to you? Any strategies or reminders...'
          className='input-field resize-none h-28 text-sm'
        />
      </div>
    </div>
  )
}