import { useAppStore } from '../../store/index'
import { format, addDays, subDays, isToday } from 'date-fns'

export default function DateNavigator() {
  const { selectedDate, setSelectedDate } = useAppStore()

  const date = new Date(selectedDate + 'T00:00:00')
  const isTodaySelected = isToday(date)

  function goBack()    { setSelectedDate(format(subDays(date, 1), 'yyyy-MM-dd')) }
  function goForward() { setSelectedDate(format(addDays(date, 1), 'yyyy-MM-dd')) }
  function goToday()   { setSelectedDate(format(new Date(), 'yyyy-MM-dd')) }

  return (
    <div className='flex items-center gap-2'>
      <button
        onClick={goBack}
        className='w-8 h-8 flex items-center justify-center
          bg-slate-800 hover:bg-slate-700 text-slate-300
          rounded-lg transition-colors'>
        ◀
      </button>

      <div className='text-center min-w-[140px]'>
        <p className='text-white font-semibold text-sm'>
          {isTodaySelected
            ? 'Today'
            : format(date, 'EEEE')}
        </p>
        <p className='text-slate-400 text-xs'>
          {format(date, 'MMM d, yyyy')}
        </p>
      </div>

      <button
        onClick={goForward}
        className='w-8 h-8 flex items-center justify-center
          bg-slate-800 hover:bg-slate-700 text-slate-300
          rounded-lg transition-colors'>
        ▶
      </button>

      {!isTodaySelected && (
        <button
          onClick={goToday}
          className='px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500
            text-white text-xs font-medium rounded-lg transition-colors'>
          Today
        </button>
      )}
    </div>
  )
}