import { getGlobalAccentColor } from '../../utils/habitColors'
import { useAppStore } from '../../store/index'

export const IKIGAI_TAGS = [
  {
    value: 'love',
    label: 'Love It',
    emoji: '❤️',
    desc: 'Something you genuinely enjoy doing',
    color: '#ec4899',
  },
  {
    value: 'good_at',
    label: 'Good At It',
    emoji: '⭐',
    desc: 'A skill or strength you have',
    color: '#f59e0b',
  },
  {
    value: 'world_needs',
    label: 'World Needs',
    emoji: '🌍',
    desc: 'Beneficial to others or society',
    color: '#10b981',
  },
  {
    value: 'paid_for',
    label: 'Paid For',
    emoji: '💰',
    desc: 'Supports your livelihood or goals',
    color: '#6366f1',
  },
]

export default function IkigaiPicker({ value, onChange }) {
  const { settings } = useAppStore()

  function toggle(tagValue) {
    if (value === tagValue) {
      onChange(null)
    } else {
      onChange(tagValue)
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-bold text-white">
          🌸 Ikigai — Why does this habit matter?
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          Tag your habit with its deeper purpose
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {IKIGAI_TAGS.map((tag) => (
          <button
            key={tag.value}
            onClick={() => toggle(tag.value)}
            className={`
              flex items-center gap-3 p-3 rounded-xl text-left transition-all border
              ${
                value === tag.value
                  ? 'scale-[1.02]'
                  : 'bg-slate-800 border-slate-700 hover:border-slate-500'
              }
            `}
            style={
              value === tag.value
                ? {
                    backgroundColor: tag.color + '15',
                    borderColor: tag.color + '60',
                  }
                : {}
            }
          >
            <span className="text-2xl flex-shrink-0">{tag.emoji}</span>

            <div className="min-w-0">
              <p
                className="text-sm font-bold truncate"
                style={{
                  color: value === tag.value ? tag.color : '#f1f5f9',
                }}
              >
                {tag.label}
              </p>
              <p className="text-xs text-slate-500 leading-tight mt-0.5">
                {tag.desc}
              </p>
            </div>

            {value === tag.value && (
              <span
                className="ml-auto text-sm flex-shrink-0"
                style={{ color: tag.color }}
              >
                ✓
              </span>
            )}
          </button>
        ))}
      </div>

      {value && (
        <button
          onClick={() => onChange(null)}
          className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          ✕ Clear purpose tag
        </button>
      )}
    </div>
  )
}