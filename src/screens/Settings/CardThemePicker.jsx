import { useAppStore } from '../../store/index'
import { CARD_THEMES, getCardThemeClasses } from '../../utils/cardThemes'

export default function CardThemePicker() {
  const { settings, updateSettings } = useAppStore()
  const currentTheme = settings.cardTheme || 'default'

  return (
    <div className='space-y-3'>
      <div>
        <p className='font-bold text-white text-sm'>
          🎨 Card Theme
        </p>
        <p className='text-xs text-slate-400 mt-0.5'>
          Choose the visual style for habit cards
        </p>
      </div>

      <div className='space-y-2'>
        {CARD_THEMES.map(theme => {
          const isSelected = currentTheme === theme.id
          const classes    = getCardThemeClasses(theme.id)

          return (
            <button
              key={theme.id}
              onClick={() => updateSettings({ cardTheme: theme.id })}
              className={`w-full flex items-center gap-4
                p-3 rounded-xl transition-all text-left
                ${isSelected
                  ? 'ring-2 ring-indigo-500'
                  : 'hover:bg-slate-800/50'
                }`}
            >
              {/* Mini card preview */}
              <div className={`w-24 h-12 rounded-lg flex-shrink-0
                flex items-center justify-center
                ${classes.card} ${classes.shadow}`}>
                <div className='flex items-center gap-1.5'>
                  <div className='w-3 h-3 rounded-sm
                    bg-indigo-500 flex-shrink-0' />
                  <div className='space-y-1'>
                    <div className='w-10 h-1.5 bg-white/40
                      rounded-full' />
                    <div className='w-7 h-1 bg-white/20
                      rounded-full' />
                  </div>
                </div>
              </div>

              {/* Info */}
              <div className='flex-1 min-w-0'>
                <div className='flex items-center gap-2'>
                  <span className='text-base'>{theme.icon}</span>
                  <p className={`text-sm font-bold
                    ${isSelected
                      ? 'text-indigo-300'
                      : 'text-white'
                    }`}>
                    {theme.label}
                  </p>
                </div>
                <p className='text-xs text-slate-500 mt-0.5'>
                  {theme.desc}
                </p>
              </div>

              {/* Selected check */}
              {isSelected && (
                <span className='text-indigo-400 flex-shrink-0'>
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}