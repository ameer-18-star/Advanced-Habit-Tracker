import { useEffect } from 'react'
import { useAppStore } from '../../store/index'

function ToastItem({ toast }) {
  const removeToast = useAppStore(s => s.removeToast)

  useEffect(() => {
    const timer = setTimeout(
      () => removeToast(toast.id),
      toast.duration || 3000
    )
    return () => clearTimeout(timer)
  }, [toast.id])

  const colors = {
    success: 'bg-green-900 border-green-700 text-green-100',
    error:   'bg-red-900 border-red-700 text-red-100',
    info:    'bg-indigo-900 border-indigo-700 text-indigo-100',
    warning: 'bg-amber-900 border-amber-700 text-amber-100',
  }

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl
      border shadow-lg animate-pulse-once
      ${colors[toast.type || 'info']}`}>
      <span className='text-lg'>{toast.icon || '💬'}</span>
      <p className='text-sm font-medium flex-1'>{toast.message}</p>
      <button
        onClick={() => removeToast(toast.id)}
        className='opacity-60 hover:opacity-100 text-lg leading-none'>
        ✕
      </button>
    </div>
  )
}

export default function Toast() {
  const toasts = useAppStore(s => s.toasts)

  return (
    <div className='fixed bottom-6 right-6 z-[100] flex flex-col gap-2 w-80'>
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}