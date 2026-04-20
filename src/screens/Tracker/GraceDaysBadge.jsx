export default function GraceDaysBadge({ daysLeft }) {
  if (!daysLeft || daysLeft <= 0) return null

  return (
    <div className='flex items-center gap-1 px-2 py-0.5
      bg-amber-900/40 border border-amber-800/50
      rounded-full animate-pulse'>
      <span className='text-xs'>⚠️</span>
      <span className='text-xs font-bold text-amber-400'>
        {daysLeft}d grace
      </span>
    </div>
  )
}