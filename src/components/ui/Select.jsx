export default function Select({
  label,
  error,
  options = [],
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
      <select
        className={`w-full bg-slate-800 border border-slate-700
          rounded-lg px-3 py-2 text-slate-100
          focus:outline-none focus:border-indigo-500
          focus:ring-1 focus:ring-indigo-500 transition-colors
          ${className}`}
        {...props}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p className='mt-1 text-xs text-red-400'>{error}</p>
      )}
    </div>
  )
}