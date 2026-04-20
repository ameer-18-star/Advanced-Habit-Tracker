import { useEffect } from 'react'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { useAppStore } from '../../store/index'

const SHORTCUTS = [
  {
    category: 'Navigation',
    items: [
      { keys: ['T'],          desc: 'Go to Tracker'       },
      { keys: ['N'],          desc: 'Add new habit'        },
      { keys: ['S'],          desc: 'Go to Statistics'     },
      { keys: ['M'],          desc: 'Go to Timer'          },
      { keys: ['G'],          desc: 'Go to Settings'       },
    ],
  },
  {
    category: 'Date',
    items: [
      { keys: ['←'],          desc: 'Previous day'         },
      { keys: ['→'],          desc: 'Next day'             },
      { keys: ['↑', 'Home'],  desc: 'Jump to today'        },
    ],
  },
  {
    category: 'General',
    items: [
      { keys: ['?'],          desc: 'Toggle this help'     },
      { keys: ['Esc'],        desc: 'Close / dismiss'      },
    ],
  },
]

function KeyBadge({ label }) {
  return (
    <kbd className='inline-flex items-center justify-center
      px-2 py-0.5 bg-slate-700 border border-slate-600
      rounded-lg text-xs font-mono text-white
      shadow-sm min-w-[28px]'>
      {label}
    </kbd>
  )
}

export default function KeyboardShortcutsHelp({ isOpen, onClose }) {
  const settings = useAppStore(s => s.settings)
  const accent   = getGlobalAccentColor(settings)

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    function handleKey(e) {
      if (e.key === 'Escape' || e.key === '?') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className='fixed inset-0 bg-black/60 z-50
          backdrop-blur-sm'
        onClick={onClose}
      />

      {/* Panel */}
      <div className='fixed inset-0 z-50 flex items-center
        justify-center p-4 pointer-events-none'>
        <div className='bg-slate-900 border border-slate-700
          rounded-2xl shadow-2xl w-full max-w-md
          pointer-events-auto overflow-hidden'>

          {/* Header */}
          <div className='flex items-center justify-between
            px-5 py-4 border-b border-slate-800'>
            <div className='flex items-center gap-3'>
              <div
                className='w-8 h-8 rounded-lg flex items-center
                  justify-center text-white font-bold text-sm'
                style={{ backgroundColor: accent }}
              >
                ⌨
              </div>
              <div>
                <p className='font-bold text-white text-sm'>
                  Keyboard Shortcuts
                </p>
                <p className='text-xs text-slate-400'>
                  Press ? to toggle this panel
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className='text-slate-500 hover:text-white
                transition-colors text-lg'
            >
              ✕
            </button>
          </div>

          {/* Shortcuts list */}
          <div className='p-5 space-y-5'>
            {SHORTCUTS.map(section => (
              <div key={section.category}>
                <p className='text-xs font-bold text-slate-500
                  uppercase tracking-wide mb-3'>
                  {section.category}
                </p>
                <div className='space-y-2'>
                  {section.items.map((item, i) => (
                    <div
                      key={i}
                      className='flex items-center
                        justify-between'
                    >
                      <span className='text-sm text-slate-300'>
                        {item.desc}
                      </span>
                      <div className='flex items-center gap-1'>
                        {item.keys.map((k, ki) => (
                          <span key={ki}
                            className='flex items-center gap-1'>
                            <KeyBadge label={k} />
                            {ki < item.keys.length - 1 && (
                              <span className='text-xs
                                text-slate-600'>
                                or
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className='px-5 py-3 border-t border-slate-800
            bg-slate-950/50'>
            <p className='text-xs text-slate-600 text-center'>
              Shortcuts are disabled when typing in input fields
            </p>
          </div>
        </div>
      </div>
    </>
  )
}