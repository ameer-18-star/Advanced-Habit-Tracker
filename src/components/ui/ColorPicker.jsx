import { HABIT_COLORS } from '../../utils/habitColors'

export default function ColorPicker({ value, onChange }) {
  return (
    <div className='space-y-2'>
      <div className='flex items-center justify-between'>
        <label className='label'>Accent Color</label>
        {value && (
          <button
            onClick={() => onChange(null)}
            className='text-xs text-slate-400
              hover:text-white transition-colors'
          >
            ✕ Use section color
          </button>
        )}
      </div>

      <div className='flex flex-wrap gap-2'>
        {/* Default / section color option */}
        <button
          onClick={() => onChange(null)}
          className={`w-8 h-8 rounded-full border-2
            transition-all flex items-center justify-center
            bg-slate-700
            ${!value
              ? 'border-white scale-110'
              : 'border-slate-600 hover:border-slate-400'
            }`}
          title='Use section color'
        >
          {!value && (
            <span className='text-white text-xs font-bold'>
              ✓
            </span>
          )}
        </button>

        {/* Color swatches */}
        {HABIT_COLORS.map(color => (
          <button
            key={color.id}
            onClick={() => onChange(color.id)}
            className={`w-8 h-8 rounded-full border-2
              transition-all flex items-center justify-center
              ${value === color.id
                ? 'border-white scale-110'
                : 'border-transparent hover:border-white/50 hover:scale-105'
              }`}
            style={{ backgroundColor: color.hex }}
            title={color.label}
          >
            {value === color.id && (
              <span className='text-white text-xs font-bold
                drop-shadow'>
                ✓
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Selected color label */}
      {value && (
        <p className='text-xs text-slate-400'>
          Selected:{' '}
          <span
            className='font-bold'
            style={{
              color: HABIT_COLORS.find(
                c => c.id === value
              )?.hex,
            }}
          >
            {HABIT_COLORS.find(c => c.id === value)?.label}
          </span>
        </p>
      )}
    </div>
  )
}