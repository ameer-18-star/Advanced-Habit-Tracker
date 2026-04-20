import { useAppStore } from '../../store/index'

/**
 * ThemeToggle — compact icon button for the Sidebar.
 * Shows 🌙 in dark mode, ☀️ in light mode.
 * Collapsed sidebar: icon only. Expanded: icon + label.
 */
export default function ThemeToggle({ collapsed }) {
  const { settings, updateSettings, setTheme } = useAppStore()
  const isDark = settings.theme !== 'light'

  function toggle() {
    const next = isDark ? 'light' : 'dark'
    setTheme(next)
    updateSettings({ theme: next })
  }

  return (
    <button
      onClick={toggle}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`flex items-center gap-3 w-full
        px-3 py-2.5 rounded-lg transition-colors
        text-slate-400 hover:bg-slate-800 hover:text-white
        ${collapsed ? 'justify-center' : ''}`}
    >
      <span className='text-xl flex-shrink-0'>
        {isDark ? '☀️' : '🌙'}
      </span>
      {!collapsed && (
        <span className='font-medium text-sm'>
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </span>
      )}
    </button>
  )
}