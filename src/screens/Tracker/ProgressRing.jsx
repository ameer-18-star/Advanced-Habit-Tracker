export default function ProgressRing({
  completed = 0,
  total = 0,
  skipped = 0,
  size = 80,
}) {
  const active = total - skipped
  const pct    = active > 0 ? completed / active : 0
  const percentage = Math.round(pct * 100)

  const radius       = (size - 10) / 2
  const circumference = 2 * Math.PI * radius
  const offset       = circumference - pct * circumference

  const color =
    percentage === 100 ? '#16A34A' :
    percentage >= 60   ? '#4F46E5' :
    percentage >= 30   ? '#D97706' :
    '#DC2626'

  return (
    <div
      className='relative inline-flex items-center justify-center'
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className='-rotate-90'>
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill='none'
          stroke='#1E293B'
          strokeWidth={6}
        />
        {/* Skipped arc — amber */}
        {skipped > 0 && total > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill='none'
            stroke='#92400e'
            strokeWidth={6}
            strokeDasharray={circumference}
            strokeDashoffset={
              circumference - (skipped / total) * circumference
            }
            strokeLinecap='round'
            opacity={0.4}
          />
        )}
        {/* Progress ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill='none'
          stroke={color}
          strokeWidth={6}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap='round'
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>

      {/* Center text */}
      <div className='absolute inset-0 flex flex-col
        items-center justify-center'>
        <span className='text-white font-bold text-sm leading-none'>
          {completed}
        </span>
        <span className='text-slate-500 text-xs leading-none mt-0.5'>
          /{active}
        </span>
      </div>
    </div>
  )
}