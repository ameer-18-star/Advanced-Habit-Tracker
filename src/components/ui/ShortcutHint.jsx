import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'

export default function ShortcutHint({ onClick }) {
  const settings = useAppStore(s => s.settings)
  const accent   = getGlobalAccentColor(settings)

  return (
    <button
      onClick={onClick}
      title='Keyboard shortcuts (?)'
      className='fixed bottom-6 right-6 z-40
        w-9 h-9 rounded-full flex items-center
        justify-center text-white text-sm font-bold
        shadow-lg transition-all hover:scale-110
        hover:shadow-xl'
      style={{ backgroundColor: accent }}
    >
      ?
    </button>
  )
}