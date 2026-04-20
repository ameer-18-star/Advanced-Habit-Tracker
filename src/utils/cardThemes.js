export const CARD_THEMES = [
  {
    id:    'default',
    label: 'Default',
    icon:  '🟦',
    desc:  'Clean dark card with subtle border',
  },
  {
    id:    'minimal',
    label: 'Minimal',
    icon:  '⬜',
    desc:  'Borderless flat style, maximum focus',
  },
  {
    id:    'glass',
    label: 'Glass',
    icon:  '🪟',
    desc:  'Frosted glass with blur effect',
  },
  {
    id:    'neon',
    label: 'Neon',
    icon:  '💜',
    desc:  'Glowing border with vivid accent',
  },
  {
    id:    'retro',
    label: 'Retro',
    icon:  '🟧',
    desc:  'Bold border with offset shadow',
  },
]

// Returns Tailwind classes for each theme
export function getCardThemeClasses(themeId, accentColor) {
  switch (themeId) {
    case 'minimal':
      return {
        card:   'bg-slate-900/50 border border-transparent',
        hover:  'hover:bg-slate-900',
        shadow: '',
        text:   'text-white',
      }

    case 'glass':
      return {
        card:   'bg-white/5 border border-white/10 backdrop-blur-sm',
        hover:  'hover:bg-white/8',
        shadow: 'shadow-lg shadow-black/20',
        text:   'text-white',
      }

    case 'neon':
      return {
        card:   'bg-slate-900 border border-indigo-500/40',
        hover:  'hover:border-indigo-400/70',
        shadow: 'shadow-lg shadow-indigo-900/30',
        text:   'text-white',
      }

    case 'retro':
      return {
        card:   'bg-slate-800 border-2 border-slate-600',
        hover:  'hover:border-slate-500',
        shadow: 'shadow-[3px_3px_0px_0px_rgba(99,102,241,0.4)]',
        text:   'text-white',
      }

    case 'default':
    default:
      return {
        card:   'bg-slate-800/80 border border-slate-700/50',
        hover:  'hover:border-slate-600',
        shadow: 'shadow-sm',
        text:   'text-white',
      }
  }
}