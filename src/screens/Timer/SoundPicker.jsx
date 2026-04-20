import { useState } from 'react'
import { TIMER_SOUNDS, playTimerSound } from '../../utils/timerSounds'
import { useAppStore } from '../../store/index'

export default function SoundPicker() {
  const { settings, updateSettings } = useAppStore()
  const currentSound = settings.timerSound || 'bell'
  const [previewing, setPreviewing] = useState(null)

  function handlePreview(soundId) {
    if (soundId === 'silent') return
    setPreviewing(soundId)
    playTimerSound(soundId)
    setTimeout(() => setPreviewing(null), 2000)
  }

  function handleSelect(soundId) {
    updateSettings({ timerSound: soundId })
  }

  return (
    <div className='card space-y-4'>
      <div>
        <p className='font-bold text-white text-sm'>
          🔔 Completion Sound
        </p>
        <p className='text-xs text-slate-400 mt-0.5'>
          Plays when your timer finishes
        </p>
      </div>

      <div className='space-y-2'>
        {TIMER_SOUNDS.map(sound => {
          const isSelected  = currentSound === sound.id
          const isPreviewing = previewing === sound.id

          return (
            <div
              key={sound.id}
              onClick={() => handleSelect(sound.id)}
              className={`flex items-center gap-3 p-3
                rounded-xl cursor-pointer transition-all
                ${isSelected
                  ? 'bg-indigo-900/40 border border-indigo-700/50'
                  : 'bg-slate-800 border border-transparent hover:border-slate-600'
                }`}
            >
              {/* Icon */}
              <span className='text-xl w-8 flex-shrink-0
                text-center'>
                {sound.icon}
              </span>

              {/* Label and desc */}
              <div className='flex-1 min-w-0'>
                <p className={`text-sm font-medium
                  ${isSelected
                    ? 'text-indigo-300'
                    : 'text-slate-200'
                  }`}>
                  {sound.label}
                </p>
                <p className='text-xs text-slate-500 mt-0.5'>
                  {sound.desc}
                </p>
              </div>

              {/* Selected indicator */}
              {isSelected && (
                <span className='text-indigo-400 text-sm
                  flex-shrink-0'>
                  ✓
                </span>
              )}

              {/* Preview button */}
              {sound.id !== 'silent' && (
                <button
                  onClick={e => {
                    e.stopPropagation()
                    handlePreview(sound.id)
                  }}
                  disabled={isPreviewing}
                  className={`text-xs px-2.5 py-1.5
                    rounded-lg transition-colors flex-shrink-0
                    ${isPreviewing
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                    }`}
                >
                  {isPreviewing ? '🎵 Playing...' : '▶ Preview'}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}