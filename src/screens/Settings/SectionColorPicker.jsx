import { useState } from 'react'
import { useAppStore } from '../../store/index'
import { SECTION_LABELS, SECTION_COLORS } from '../../utils/constants'

// Curated palette — 24 colors
const PALETTE = [
  '#DC2626','#ef4444','#f87171',  // reds
  '#D97706','#f59e0b','#fbbf24',  // ambers
  '#16A34A','#22c55e','#4ade80',  // greens
  '#2563eb','#3b82f6','#60a5fa',  // blues
  '#7c3aed','#8b5cf6','#a78bfa',  // purples
  '#db2777','#ec4899','#f472b6',  // pinks
  '#0891b2','#06b6d4','#22d3ee',  // cyans
  '#374151','#6b7280','#9ca3af',  // grays
]

const SECTION_ICONS = {
  have_to_do: '🔴',
  need_to_do: '🟡',
  would_do:   '🟢',
}

export default function SectionColorPicker() {
  const { settings, updateSettings } = useAppStore()

  // Read custom colors from settings, fall back to defaults
  const sectionColors = settings.sectionColors || {}

  // Which section's picker is open
  const [openSection, setOpenSection] = useState(null)

  function getColor(sectionKey) {
    return sectionColors[sectionKey] || SECTION_COLORS[sectionKey]
  }

  function setColor(sectionKey, color) {
    updateSettings({
      sectionColors: {
        ...sectionColors,
        [sectionKey]: color,
      },
    })
  }

  function resetAll() {
    updateSettings({ sectionColors: {} })
    setOpenSection(null)
  }

  const hasCustom = Object.keys(sectionColors).length > 0

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h2 className='font-bold text-white text-lg'>
          Section Colors
        </h2>
        {hasCustom && (
          <button
            onClick={resetAll}
            className='text-xs text-slate-500
              hover:text-slate-300 transition-colors'
          >
            Reset defaults
          </button>
        )}
      </div>

      <p className='text-slate-400 text-sm'>
        Customize the color of each habit section. Changes apply
        everywhere — cards, badges, charts, and the tracker.
      </p>

      <div className='space-y-3'>
        {Object.entries(SECTION_LABELS).map(([key, label]) => {
          const color    = getColor(key)
          const isOpen   = openSection === key
          const isCustom = !!sectionColors[key]

          return (
            <div key={key}>
              {/* Section row */}
              <button
                onClick={() =>
                  setOpenSection(isOpen ? null : key)
                }
                className='w-full flex items-center gap-3
                  p-3 bg-slate-800 hover:bg-slate-750
                  rounded-xl transition-colors text-left
                  border border-slate-700/50'
              >
                {/* Color swatch */}
                <div
                  className='w-8 h-8 rounded-lg flex-shrink-0
                    shadow-inner transition-all'
                  style={{ backgroundColor: color }}
                />

                <div className='flex-1'>
                  <p className='text-sm font-bold text-white'>
                    {SECTION_ICONS[key]} {label}
                  </p>
                  <p className='text-xs text-slate-500 font-mono'>
                    {color}
                    {isCustom && (
                      <span className='ml-2 text-indigo-400
                        non-mono font-medium'>
                        · custom
                      </span>
                    )}
                  </p>
                </div>

                {/* Preview badge */}
                <div
                  className='px-3 py-1 rounded-full text-xs
                    font-bold text-white flex-shrink-0'
                  style={{ backgroundColor: color }}
                >
                  {label.split(' ').pop()}
                </div>

                <span className='text-slate-500 text-sm
                  flex-shrink-0'>
                  {isOpen ? '▲' : '▼'}
                </span>
              </button>

              {/* Color palette dropdown */}
              {isOpen && (
                <div className='mt-1 p-4 bg-slate-800/80
                  border border-slate-700 rounded-xl space-y-4'>

                  {/* Palette grid */}
                  <div>
                    <p className='text-xs text-slate-500
                      font-medium mb-2'>
                      Choose a color
                    </p>
                    <div className='grid grid-cols-8 gap-2'>
                      {PALETTE.map(c => (
                        <button
                          key={c}
                          onClick={() => setColor(key, c)}
                          className='w-8 h-8 rounded-lg
                            transition-all hover:scale-110
                            flex-shrink-0'
                          style={{
                            backgroundColor: c,
                            outline: color === c
                              ? `3px solid white`
                              : 'none',
                            outlineOffset: '2px',
                          }}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Hex input */}
                  <div>
                    <p className='text-xs text-slate-500
                      font-medium mb-2'>
                      Custom hex
                    </p>
                    <div className='flex items-center gap-2'>
                      <div
                        className='w-8 h-8 rounded-lg
                          flex-shrink-0 border border-slate-600'
                        style={{ backgroundColor: color }}
                      />
                      <input
                        type='text'
                        value={color}
                        onChange={e => {
                          const val = e.target.value
                          // Only apply if valid hex
                          if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                            setColor(key, val)
                          }
                        }}
                        placeholder='#DC2626'
                        maxLength={7}
                        className='flex-1 bg-slate-700 border
                          border-slate-600 text-white text-sm
                          font-mono rounded-xl px-3 py-2
                          focus:outline-none focus:border-slate-400
                          transition-colors'
                      />
                      <input
                        type='color'
                        value={color}
                        onChange={e => setColor(key, e.target.value)}
                        className='w-10 h-9 rounded-lg cursor-pointer
                          border-0 bg-transparent p-0.5'
                        title='Pick with color wheel'
                      />
                    </div>
                  </div>

                  {/* Reset this section */}
                  {isCustom && (
                    <button
                      onClick={() => {
                        const updated = { ...sectionColors }
                        delete updated[key]
                        updateSettings({ sectionColors: updated })
                      }}
                      className='text-xs text-slate-500
                        hover:text-slate-300 transition-colors'
                    >
                      ↩ Reset to default ({SECTION_COLORS[key]})
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Live preview */}
      <div className='p-4 bg-slate-800/50 rounded-xl space-y-2'>
        <p className='text-xs text-slate-500 font-medium uppercase
          tracking-wider mb-3'>
          Live Preview
        </p>
        {Object.entries(SECTION_LABELS).map(([key, label]) => {
          const color = getColor(key)
          return (
            <div key={key}
              className='flex items-center gap-3 p-3 rounded-xl
                border transition-all'
              style={{
                backgroundColor: color + '15',
                borderColor:     color + '40',
              }}
            >
              <div
                className='w-1 h-8 rounded-full flex-shrink-0'
                style={{ backgroundColor: color }}
              />
              <div className='flex-1'>
                <p className='text-sm font-bold text-white'>
                  Sample Habit
                </p>
                <p className='text-xs font-medium'
                  style={{ color }}>
                  {label}
                </p>
              </div>
              <div
                className='w-8 h-8 rounded-xl flex items-center
                  justify-center text-white font-bold text-sm'
                style={{ backgroundColor: color }}
              >
                ✓
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}