import { useState, useRef, useEffect } from 'react'
import {
  format,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
  getDay,
  isBefore,
  isAfter,
  isWithinInterval,
  isToday,
} from 'date-fns'

const PRESETS = [
  {
    label: 'Last 7 days',
    from: () => format(subDays(new Date(), 6), 'yyyy-MM-dd'),
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
  {
    label: 'Last 30 days',
    from: () => format(subDays(new Date(), 29), 'yyyy-MM-dd'),
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
  {
    label: 'Last 90 days',
    from: () => format(subDays(new Date(), 89), 'yyyy-MM-dd'),
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
  {
    label: 'This month',
    from: () => format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
  {
    label: 'This year',
    from: () => format(startOfYear(new Date()), 'yyyy-MM-dd'),
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
  {
    label: 'All time',
    from: () => '2000-01-01',
    to:   () => format(new Date(), 'yyyy-MM-dd'),
  },
]

const DAY_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function MiniCalendar({
  viewMonth,
  fromDate,
  toDate,
  hoverDate,
  onDayClick,
  onDayHover,
  selecting,
}) {
  const monthStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1)
  const monthEnd   = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0)
  const days       = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startDow   = getDay(monthStart)
  const padded     = [...Array(startDow).fill(null), ...days]

  const today = new Date()

  function getDayState(day) {
    if (!day) return 'empty'
    const dateStr = format(day, 'yyyy-MM-dd')
    const isFrom  = fromDate === dateStr
    const isTo    = toDate   === dateStr
    const isFut   = isAfter(day, today)

    let inRange = false
    if (fromDate && toDate) {
      inRange = isWithinInterval(day, {
        start: new Date(fromDate + 'T00:00:00'),
        end:   new Date(toDate   + 'T00:00:00'),
      })
    } else if (fromDate && hoverDate && selecting) {
      const start = new Date(fromDate   + 'T00:00:00')
      const end   = new Date(hoverDate  + 'T00:00:00')
      inRange = isWithinInterval(day, {
        start: isBefore(start, end) ? start : end,
        end:   isBefore(start, end) ? end   : start,
      })
    }

    return { isFrom, isTo, inRange, isFut, dateStr }
  }

  return (
    <div className='min-w-[220px]'>
      <p className='text-sm font-bold text-white text-center mb-3'>
        {format(viewMonth, 'MMMM yyyy')}
      </p>

      {/* Day headers */}
      <div className='grid grid-cols-7 gap-0.5 mb-1'>
        {DAY_HEADERS.map(d => (
          <div
            key={d}
            className='text-center text-xs text-slate-500
              font-medium py-1'
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className='grid grid-cols-7 gap-0.5'>
        {padded.map((day, i) => {
          if (!day) return <div key={`p${i}`} className='h-8' />

          const state = getDayState(day)

          return (
            <button
              key={state.dateStr}
              onClick={() => !state.isFut && onDayClick(day)}
              onMouseEnter={() => onDayHover(
                state.isFut ? null : state.dateStr
              )}
              disabled={state.isFut}
              className={`h-8 w-full rounded-lg text-xs
                font-medium transition-all relative
                ${state.isFut
                  ? 'text-slate-700 cursor-not-allowed'
                  : 'hover:bg-indigo-600 hover:text-white cursor-pointer'
                }
                ${state.isFrom || state.isTo
                  ? 'bg-indigo-600 text-white font-bold'
                  : state.inRange
                    ? 'bg-indigo-900/40 text-indigo-300'
                    : isToday(day)
                      ? 'ring-1 ring-indigo-500 text-white'
                      : 'text-slate-300'
                }`}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function DateRangePicker({ from, to, onChange }) {
  const [open, setOpen]           = useState(false)
  const [leftMonth, setLeftMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
  )
  const [hoverDate, setHoverDate] = useState(null)
  const [tempFrom, setTempFrom]   = useState(from)
  const [tempTo, setTempTo]       = useState(to)
  const [selecting, setSelecting] = useState('from')
  const containerRef              = useRef(null)

  const rightMonth = new Date(
    leftMonth.getFullYear(),
    leftMonth.getMonth() + 1,
    1
  )

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleDayClick(day) {
    const dateStr = format(day, 'yyyy-MM-dd')

    if (selecting === 'from' || (tempFrom && tempTo)) {
      // Start new selection
      setTempFrom(dateStr)
      setTempTo(null)
      setSelecting('to')
    } else {
      // Complete selection
      const start = new Date(tempFrom + 'T00:00:00')
      const end   = new Date(dateStr  + 'T00:00:00')

      if (isBefore(end, start)) {
        setTempFrom(dateStr)
        setTempTo(tempFrom)
      } else {
        setTempTo(dateStr)
      }
      setSelecting('from')
    }
  }

  function handleApply() {
    if (tempFrom && tempTo) {
      onChange(tempFrom, tempTo)
      setOpen(false)
    }
  }

  function handlePreset(preset) {
    const f = preset.from()
    const t = preset.to()
    setTempFrom(f)
    setTempTo(t)
    onChange(f, t)
    setOpen(false)
  }

  const displayLabel = from && to
    ? `${format(new Date(from + 'T00:00:00'), 'MMM d, yyyy')} — ${format(new Date(to + 'T00:00:00'), 'MMM d, yyyy')}`
    : 'Select date range'

  return (
    <div ref={containerRef} className='relative'>

      {/* Trigger button */}
      <button
        onClick={() => {
          setTempFrom(from)
          setTempTo(to)
          setSelecting('from')
          setOpen(o => !o)
        }}
        className='flex items-center gap-2 px-4 py-2
          bg-slate-800 hover:bg-slate-700 border
          border-slate-700 rounded-xl text-sm
          text-slate-300 transition-colors'
      >
        <span>📅</span>
        <span>{displayLabel}</span>
        <span className='text-slate-500'>▼</span>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className='absolute top-full mt-2 right-0
            bg-slate-900 border border-slate-700
            rounded-2xl shadow-2xl z-50 p-4
            animate-fade-in-up'
          style={{ minWidth: '520px' }}
        >
          <div className='flex gap-4'>

            {/* Presets */}
            <div className='w-32 flex-shrink-0 space-y-1
              border-r border-slate-800 pr-4'>
              <p className='text-xs text-slate-500 font-bold
                mb-2 uppercase tracking-wide'>
                Quick Select
              </p>
              {PRESETS.map(preset => (
                <button
                  key={preset.label}
                  onClick={() => handlePreset(preset)}
                  className='w-full text-left px-2 py-1.5
                    text-xs text-slate-300 hover:text-white
                    hover:bg-slate-800 rounded-lg
                    transition-colors'
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Calendars */}
            <div className='flex-1 space-y-3'>

              {/* Selecting hint */}
              <p className='text-xs text-slate-500'>
                {selecting === 'from'
                  ? '👆 Click to set start date'
                  : '👆 Click to set end date'
                }
              </p>

              {/* Two month calendars */}
              <div className='flex gap-6'>

                {/* Left month nav */}
                <div className='space-y-2'>
                  <div className='flex items-center gap-2'>
                    <button
                      onClick={() => setLeftMonth(m =>
                        new Date(m.getFullYear(), m.getMonth() - 1, 1)
                      )}
                      className='w-6 h-6 flex items-center
                        justify-center text-slate-400
                        hover:text-white transition-colors'
                    >
                      ◀
                    </button>
                    <div className='flex-1' />
                  </div>
                  <MiniCalendar
                    viewMonth={leftMonth}
                    fromDate={tempFrom}
                    toDate={tempTo}
                    hoverDate={hoverDate}
                    onDayClick={handleDayClick}
                    onDayHover={setHoverDate}
                    selecting={selecting === 'to'}
                  />
                </div>

                {/* Right month nav */}
                <div className='space-y-2'>
                  <div className='flex items-center gap-2'>
                    <div className='flex-1' />
                    <button
                      onClick={() => setLeftMonth(m =>
                        new Date(m.getFullYear(), m.getMonth() + 1, 1)
                      )}
                      className='w-6 h-6 flex items-center
                        justify-center text-slate-400
                        hover:text-white transition-colors'
                    >
                      ▶
                    </button>
                  </div>
                  <MiniCalendar
                    viewMonth={rightMonth}
                    fromDate={tempFrom}
                    toDate={tempTo}
                    hoverDate={hoverDate}
                    onDayClick={handleDayClick}
                    onDayHover={setHoverDate}
                    selecting={selecting === 'to'}
                  />
                </div>
              </div>

              {/* Selected range display */}
              <div className='flex items-center gap-3
                pt-2 border-t border-slate-800'>
                <div className='flex-1 bg-slate-800
                  rounded-lg px-3 py-2'>
                  <p className='text-xs text-slate-500'>From</p>
                  <p className='text-sm text-white font-medium'>
                    {tempFrom
                      ? format(
                          new Date(tempFrom + 'T00:00:00'),
                          'MMM d, yyyy'
                        )
                      : '—'
                    }
                  </p>
                </div>
                <span className='text-slate-600'>→</span>
                <div className='flex-1 bg-slate-800
                  rounded-lg px-3 py-2'>
                  <p className='text-xs text-slate-500'>To</p>
                  <p className='text-sm text-white font-medium'>
                    {tempTo
                      ? format(
                          new Date(tempTo + 'T00:00:00'),
                          'MMM d, yyyy'
                        )
                      : '—'
                    }
                  </p>
                </div>
                <button
                  onClick={handleApply}
                  disabled={!tempFrom || !tempTo}
                  className='px-4 py-2 bg-indigo-600
                    hover:bg-indigo-500 text-white text-sm
                    font-bold rounded-xl transition-colors
                    disabled:opacity-40
                    disabled:cursor-not-allowed'
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}