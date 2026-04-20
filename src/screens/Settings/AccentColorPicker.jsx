import { useAppStore } from '../../store/index'
import { ACCENT_COLOR_MAP } from '../../utils/habitColors'

const COLOR_LABELS = {
  indigo: 'Indigo',
  violet: 'Violet',
  pink:   'Pink',
  rose:   'Rose',
  red:    'Red',
  orange: 'Orange',
  amber:  'Amber',
  yellow: 'Yellow',
  lime:   'Lime',
  green:  'Green',
  teal:   'Teal',
  cyan:   'Cyan',
}

export default function AccentColorPicker() {
  const { settings, updateSettings } = useAppStore()
  const current = settings.globalAccentColor || 'indigo'

  return (
    <div className='space-y-3'>
      <div>
        <p className='font-bold text-white text-sm'>
          🎨 Global Accent Color
        </p>
        <p className='text-xs text-slate-400 mt-0.5'>
          Changes buttons, highlights, and active states
          across the whole app
        </p>
      </div>

      {/* Color grid */}
      <div className='grid grid-cols-6 gap-2'>
        {Object.entries(ACCENT_COLOR_MAP).map(([id, hex]) => {
          const isSelected = current === id
          return (
            <button
              key={id}
              onClick={() => updateSettings({
                globalAccentColor: id
              })}
              title={COLOR_LABELS[id]}
              className={`relative w-full aspect-square
                rounded-xl transition-all
                ${isSelected
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                  : 'hover:scale-105 opacity-80 hover:opacity-100'
                }`}
              style={{ backgroundColor: hex }}
            >
              {isSelected && (
                <span className='absolute inset-0 flex
                  items-center justify-center
                  text-white text-xs font-black'>
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Current color label */}
      <div className='flex items-center gap-2 px-3 py-2
        bg-slate-800 rounded-xl'>
        <div
          className='w-4 h-4 rounded-full flex-shrink-0'
          style={{
            backgroundColor: ACCENT_COLOR_MAP[current]
          }}
        />
        <span className='text-sm text-white font-medium'>
          {COLOR_LABELS[current]}
        </span>
        <span className='text-xs text-slate-500 ml-auto'>
          {ACCENT_COLOR_MAP[current]}
        </span>
      </div>

      {/* Live preview */}
      <div className='bg-slate-900 rounded-xl p-4 space-y-3'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide'>
          Preview
        </p>

        {/* Button preview */}
        <div className='flex gap-2 flex-wrap'>
          <button
            className='px-4 py-2 rounded-xl text-sm
              font-bold text-white transition-all'
            style={{
              backgroundColor: ACCENT_COLOR_MAP[current]
            }}
          >
            Primary Button
          </button>
          <button
            className='px-4 py-2 rounded-xl text-sm
              font-medium border transition-all'
            style={{
              borderColor: ACCENT_COLOR_MAP[current],
              color:       ACCENT_COLOR_MAP[current],
            }}
          >
            Outline Button
          </button>
        </div>

        {/* Progress bar preview */}
        <div>
          <div className='flex justify-between mb-1'>
            <span className='text-xs text-slate-400'>
              Progress
            </span>
            <span
              className='text-xs font-bold'
              style={{ color: ACCENT_COLOR_MAP[current] }}
            >
              72%
            </span>
          </div>
          <div className='h-2 bg-slate-700 rounded-full
            overflow-hidden'>
            <div
              className='h-2 rounded-full transition-all
                duration-500'
              style={{
                width:           '72%',
                backgroundColor: ACCENT_COLOR_MAP[current],
              }}
            />
          </div>
        </div>

        {/* Badge preview */}
        <div className='flex gap-2 flex-wrap'>
          <span
            className='text-xs font-bold px-2 py-1
              rounded-lg text-white'
            style={{
              backgroundColor: ACCENT_COLOR_MAP[current] + '33',
              color:           ACCENT_COLOR_MAP[current],
            }}
          >
            🔥 7 day streak
          </span>
          <span
            className='text-xs font-bold px-2 py-1
              rounded-lg text-white'
            style={{
              backgroundColor: ACCENT_COLOR_MAP[current],
            }}
          >
            ✓ Completed
          </span>
        </div>
      </div>
    </div>
  )
}