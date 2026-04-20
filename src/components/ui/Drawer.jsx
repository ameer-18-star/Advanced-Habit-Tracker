import { useEffect } from 'react'

export default function Drawer({
  isOpen,
  onClose,
  title,
  children,
  width = 'w-96',
}) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40
          transition-opacity duration-300
          ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div
        className={`fixed top-0 right-0 h-full ${width}
          bg-slate-900 border-l border-slate-700
          z-50 flex flex-col shadow-2xl
          transition-transform duration-300 ease-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className='flex items-center justify-between
          p-5 border-b border-slate-800 flex-shrink-0'>
          <h2 className='text-lg font-bold text-white truncate pr-4'>
            {title}
          </h2>
          <button
            onClick={onClose}
            className='text-slate-400 hover:text-white
              transition-colors text-2xl leading-none flex-shrink-0'
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className='flex-1 overflow-y-auto p-5 space-y-5'>
          {children}
        </div>
      </div>
    </>
  )
}