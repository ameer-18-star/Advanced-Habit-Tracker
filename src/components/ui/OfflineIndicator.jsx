import { useState, useEffect } from 'react'

/**
 * OfflineIndicator
 * Shows a subtle banner when the browser/Electron app
 * loses network connectivity. In Electron this is always
 * offline so we detect the Electron environment and show
 * a persistent "local-only" badge instead.
 */
export default function OfflineIndicator() {
  const [isOnline,  setIsOnline]  = useState(navigator.onLine)
  const [showBanner, setShowBanner] = useState(false)
  const [justCameBack, setJustCameBack] = useState(false)

  // Detect Electron
  const isElectron = typeof window !== 'undefined' &&
    window.navigator.userAgent.toLowerCase().includes('electron')

  useEffect(() => {
    if (isElectron) return // handled separately below

    function handleOnline() {
      setIsOnline(true)
      setJustCameBack(true)
      setShowBanner(true)
      // Hide "back online" message after 3s
      setTimeout(() => {
        setShowBanner(false)
        setJustCameBack(false)
      }, 3000)
    }

    function handleOffline() {
      setIsOnline(false)
      setShowBanner(true)
    }

    window.addEventListener('online',  handleOnline)
    window.addEventListener('offline', handleOffline)

    // Show banner immediately if already offline
    if (!navigator.onLine) setShowBanner(true)

    return () => {
      window.removeEventListener('online',  handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [isElectron])

  // ── Electron: always show local badge in sidebar ──────
  if (isElectron) {
    return (
      <div
        className='flex items-center gap-1.5 px-2 py-1
          rounded-lg text-xs text-slate-500
          bg-slate-800/60 border border-slate-700/40'
        title='All data is stored locally on your device'
      >
        <div className='w-1.5 h-1.5 rounded-full
          bg-green-500 flex-shrink-0' />
        Local
      </div>
    )
  }

  // ── Web: show banner only when offline or just reconnected ──
  if (!showBanner) return null

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2
        z-[9998] flex items-center gap-3 px-5 py-3
        rounded-2xl shadow-2xl border text-sm font-medium
        transition-all duration-500 animate-fade-in-up
        ${justCameBack
          ? 'bg-green-900/90 border-green-700/60 text-green-300'
          : 'bg-red-900/90 border-red-700/60 text-red-300'
        }`}
    >
      {justCameBack ? (
        <>
          <div className='w-2.5 h-2.5 rounded-full
            bg-green-400 flex-shrink-0' />
          ✅ Back online
        </>
      ) : (
        <>
          <div
            className='w-2.5 h-2.5 rounded-full
              bg-red-400 flex-shrink-0 animate-pulse'
          />
          📡 You are offline — all changes saved locally
          <button
            onClick={() => setShowBanner(false)}
            className='ml-2 text-red-400 hover:text-red-200
              transition-colors text-xs'
          >
            ✕
          </button>
        </>
      )}
    </div>
  )
}