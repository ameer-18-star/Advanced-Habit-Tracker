import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const settings = useAppStore(s => s.settings)
  const accent   = getGlobalAccentColor(settings)

  const variants = {
    primary:   'text-white',
    secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700',
    danger:    'bg-red-600 hover:bg-red-500 text-white',
    ghost:     'hover:bg-slate-800 text-slate-400 hover:text-white',
    success:   'bg-green-600 hover:bg-green-500 text-white',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }

  return (
    <button
      className={`inline-flex items-center justify-center gap-2
        font-medium rounded-lg transition-colors
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${className}`}
      style={variant === 'primary'
        ? { backgroundColor: accent }
        : {}
      }
      {...props}
    >
      {children}
    </button>
  )
}