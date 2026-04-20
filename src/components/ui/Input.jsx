export default function Input({
  label,
  error,
  helper,
  className = '',
  ...props
}) {
  return (
    <div className='w-full'>
      {label && (
        <label className='block text-sm font-medium text-slate-300 mb-1'>
          {label}
        </label>
      )}
      <input
        className={`w-full bg-slate-800 border rounded-lg px-3 py-2
          text-slate-100 placeholder-slate-500
          focus:outline-none focus:ring-1 transition-colors
          ${error
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
            : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500'
          }
          ${className}`}
        {...props}
      />
      {helper && !error && (
        <p className='mt-1 text-xs text-slate-500'>{helper}</p>
      )}
      {error && (
        <p className='mt-1 text-xs text-red-400'>{error}</p>
      )}
    </div>
  )
}