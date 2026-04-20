import { useState } from 'react'
import Sidebar from './Sidebar'
import Toast from '../ui/Toast'
import BackgroundTimerBanner from '../ui/BackgroundTimerBanner'
import NotificationPermissionBanner from '../ui/NotificationPermissionBanner'
import KeyboardShortcutsHelp from '../ui/KeyboardShortcutsHelp'
import ShortcutHint from '../ui/ShortcutHint'
import { useAppStore } from '../../store/index'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import OfflineIndicator from '../ui/OfflineIndicator'

function LayoutInner({ children }) {
  const sidebarOpen = useAppStore(s => s.sidebarOpen)
  const bgTimer     = useAppStore(s => s.bgTimer)
  const [showHelp,  setShowHelp] = useState(false)

  useKeyboardShortcuts({
    onToggleHelp: () => setShowHelp(h => !h),
  })

  return (
    <div className='flex h-screen bg-slate-950 overflow-hidden'>

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className={`flex-1 overflow-y-auto transition-all
        duration-300
        ${sidebarOpen ? 'ml-56' : 'ml-16'}`}>

        {/* Background timer banner */}
        {bgTimer && bgTimer.remaining > 0 && (
          <BackgroundTimerBanner />
        )}

        {/* Notification permission banner */}
        <NotificationPermissionBanner />

        <div className={`min-h-screen px-6 py-6 max-w-[1600px]
          w-full mx-auto
          ${bgTimer && bgTimer.remaining > 0 ? 'pt-16' : ''}`}>
          {children}
        </div>
      </main>

      {/* Global Toast Notifications */}
      <Toast />

      {/* Keyboard shortcuts */}
      <ShortcutHint onClick={() => setShowHelp(h => !h)} />
      <KeyboardShortcutsHelp
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />
      <OfflineIndicator />
    </div>
  )
}

export default function Layout({ children }) {
  return <LayoutInner>{children}</LayoutInner>
}