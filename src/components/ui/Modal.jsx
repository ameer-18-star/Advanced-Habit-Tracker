import { useEffect } from 'react'

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
}) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  if (!isOpen) return null

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4'>
      {/* Backdrop */}
      <div
        className='absolute inset-0 bg-black/70 backdrop-blur-sm'
        onClick={onClose}
      />

      {/* Modal Box */}
      <div className={`relative bg-slate-900 border border-slate-700
        rounded-2xl w-full shadow-2xl
        ${sizes[size]} max-h-[90vh] overflow-y-auto`}>

        {title && (
          <div className='flex items-center justify-between
            p-6 border-b border-slate-800'>
            <h2 className='text-xl font-bold text-white'>{title}</h2>
            <button
              onClick={onClose}
              className='text-slate-400 hover:text-white
                text-2xl leading-none transition-colors'>
              ✕
            </button>
          </div>
        )}

        <div className='p-6'>
          {children}
        </div>
      </div>
    </div>
  )
}