import { useMemo, useState } from 'react'
import { SECTION_COLORS } from '../../utils/constants'
import { getHabitColor } from '../../utils/habitColors'
import HabitDetailDrawer from './HabitDetailDrawer'
import { useAppStore } from '../../store/index'

// ── Helpers ───────────────────────────────────────────────

function timeToMinutes(t) {
  if (!t) return null
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function minutesToLabel(m) {
  const h   = Math.floor(m / 60)
  const min = m % 60
  if (min !== 0) return ''
  if (h === 0)   return '12am'
  if (h === 12)  return '12pm'
  return h < 12  ? `${h}am` : `${h - 12}pm`
}

function formatTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const label  = h < 12 ? 'am' : 'pm'
  const hour   = h % 12 || 12
  return m > 0
    ? `${hour}:${String(m).padStart(2, '0')}${label}`
    : `${hour}${label}`
}

function formatDuration(mins) {
  if (!mins) return ''
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

// ── Main Component ────────────────────────────────────────

export default function TimelineBar({
  habits      = [],
  completions = {},
  dayStart    = '06:00',
  dayEnd      = '23:00',
  onUpdate,
}) {
  const { settings } = useAppStore()

  const [collapsed,    setCollapsed]    = useState(false)
  const [drawerHabit,  setDrawerHabit]  = useState(null)
  const [customStart,  setCustomStart]  = useState(dayStart)
  const [customEnd,    setCustomEnd]    = useState(dayEnd)
  const [showSettings, setShowSettings] = useState(false)

  const startMin = timeToMinutes(customStart) ?? 360   // 6am
  const endMin   = timeToMinutes(customEnd)   ?? 1380  // 11pm
  const totalMin = endMin - startMin

  // Current time
  const now       = new Date()
  const nowMin    = now.getHours() * 60 + now.getMinutes()
  const nowPct    = Math.max(0, Math.min(100,
    ((nowMin - startMin) / totalMin) * 100
  ))
  const isNowInRange = nowMin >= startMin && nowMin <= endMin

  // Hour markers every 2 hours
  const hourMarkers = useMemo(() => {
    const marks = []
    for (let m = startMin; m <= endMin; m += 60) {
      const label = minutesToLabel(m)
      marks.push({
        label,
        pct:   ((m - startMin) / totalMin) * 100,
        major: label !== '',
      })
    }
    return marks
  }, [startMin, endMin, totalMin])

  // Split habits into scheduled and unscheduled
  const { lanes, unscheduled } = useMemo(() => {
    const scheduled   = habits.filter(h => h.scheduled_time)
    const unscheduled = habits.filter(h => !h.scheduled_time)

    // Build swimlanes — greedily pack habits into lanes
    // avoiding visual overlap
    const lanes = []  // each lane = array of habit blocks

    scheduled.forEach(h => {
      const hStart    = timeToMinutes(h.scheduled_time)
      const duration  = h.duration_minutes || 30
      const hEnd      = hStart + duration
      const isDone    = completions[h.id]?.status === 'completed'
      const color     = getHabitColor(h, SECTION_COLORS[h.section])

      const left  = Math.max(0,
        ((hStart - startMin) / totalMin) * 100
      )
      const width = Math.max(1.5,
        (duration / totalMin) * 100
      )

      const block = {
        habit: h,
        hStart,
        hEnd,
        left,
        width,
        isDone,
        color,
      }

      // Find a lane where this block doesn't overlap
      let placed = false
      for (const lane of lanes) {
        const overlaps = lane.some(
          b => !(b.hEnd <= hStart || b.hStart >= hEnd)
        )
        if (!overlaps) {
          lane.push(block)
          placed = true
          break
        }
      }
      if (!placed) lanes.push([block])
    })

    return { lanes, unscheduled }
  }, [habits, completions, startMin, totalMin])

  const totalScheduled = habits
    .filter(h => h.scheduled_time)
    .reduce((sum, h) => sum + (h.duration_minutes || 30), 0)

  const isOverloaded = totalScheduled > totalMin
  const completedCount = habits.filter(
    h => completions[h.id]?.status === 'completed'
  ).length

  if (collapsed) {
    return (
      <div
        className='card flex items-center justify-between
          cursor-pointer hover:border-slate-600 transition-colors'
        onClick={() => setCollapsed(false)}
      >
        <div className='flex items-center gap-3'>
          <span className='text-lg'>📅</span>
          <div>
            <p className='text-sm font-bold text-white'>
              Swimlane Schedule
            </p>
            <p className='text-xs text-slate-500'>
              {lanes.flat().length} scheduled ·{' '}
              {unscheduled.length} anytime
            </p>
          </div>
        </div>
        <span className='text-slate-500 text-sm'>▼ expand</span>
      </div>
    )
  }

  return (
    <div className='card space-y-0 overflow-hidden p-0'>

      {/* ── Header ── */}
      <div className='flex items-center justify-between
        px-4 pt-4 pb-3'>
        <div className='flex items-center gap-2'>
          <span className='text-base'>📅</span>
          <p className='text-sm font-bold text-white'>
            Swimlane Schedule
          </p>
          {isOverloaded && (
            <span className='text-xs text-amber-400
              bg-amber-900/20 px-2 py-0.5 rounded-full
              font-medium'>
              ⚠️ {Math.round(totalScheduled / 60)}h scheduled
            </span>
          )}
        </div>
        <div className='flex items-center gap-2'>
          <span className='text-xs text-slate-500'>
            {completedCount}/{habits.length} done
          </span>
          <button
            onClick={() => setShowSettings(s => !s)}
            className='text-slate-500 hover:text-slate-300
              text-sm transition-colors p-1 rounded-lg
              hover:bg-slate-800'
            title='Adjust time range'
          >
            ⚙️
          </button>
          <button
            onClick={() => setCollapsed(true)}
            className='text-slate-500 hover:text-slate-300
              text-sm transition-colors p-1 rounded-lg
              hover:bg-slate-800'
            title='Collapse'
          >
            ▲
          </button>
        </div>
      </div>

      {/* ── Time range settings ── */}
      {showSettings && (
        <div className='flex items-center gap-3 px-4 pb-3
          flex-wrap'>
          <span className='text-xs text-slate-400'>
            Time range:
          </span>
          <div className='flex items-center gap-2'>
            <input
              type='time'
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
              className='bg-slate-800 border border-slate-700
                rounded-lg px-2 py-1 text-xs text-white
                focus:outline-none focus:border-indigo-500'
            />
            <span className='text-slate-500 text-xs'>to</span>
            <input
              type='time'
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
              className='bg-slate-800 border border-slate-700
                rounded-lg px-2 py-1 text-xs text-white
                focus:outline-none focus:border-indigo-500'
            />
          </div>
          <button
            onClick={() => setShowSettings(false)}
            className='text-xs text-indigo-400
              hover:text-indigo-300 transition-colors'
          >
            ✓ Done
          </button>
        </div>
      )}

      {/* ── Time axis header ── */}
      <div className='relative h-6 mx-4 mb-1'>
        {hourMarkers.filter(m => m.major).map(({ label, pct }) => (
          <span
            key={label}
            className='absolute text-xs text-slate-500
              -translate-x-1/2 select-none font-medium'
            style={{ left: `${pct}%` }}
          >
            {label}
          </span>
        ))}
      </div>

      {/* ── Swimlane grid ── */}
      <div className='relative mx-4 mb-1'
        style={{ minHeight: '20px' }}>

        {/* Vertical grid lines */}
        <div className='absolute inset-0 pointer-events-none'>
          {hourMarkers.map(({ pct, major }, i) => (
            <div
              key={i}
              className='absolute top-0 bottom-0'
              style={{
                left:            `${pct}%`,
                width:           '1px',
                backgroundColor: major
                  ? 'rgba(148,163,184,0.12)'
                  : 'rgba(148,163,184,0.05)',
              }}
            />
          ))}
        </div>

        {/* Lanes */}
        {lanes.length === 0 ? (
          <div className='flex items-center justify-center
            py-6'>
            <p className='text-xs text-slate-600 italic'>
              No habits with scheduled times — add a
              scheduled_time to see them here
            </p>
          </div>
        ) : (
          <div className='space-y-1.5 py-1'>
            {lanes.map((lane, laneIdx) => (
              <div
                key={laneIdx}
                className='relative h-10'
              >
                {/* Lane background */}
                <div className='absolute inset-0
                  bg-slate-800/40 rounded-xl' />

                {/* Blocks */}
                {lane.map(({ habit, left, width,
                  isDone, color }) => (
                  <HabitBlock
                    key={habit.id}
                    habit={habit}
                    left={left}
                    width={width}
                    isDone={isDone}
                    color={color}
                    onClick={() => setDrawerHabit(habit)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Current time needle */}
        {isNowInRange && lanes.length > 0 && (
          <div
            className='absolute top-0 bottom-0 z-20
              pointer-events-none'
            style={{ left: `${nowPct}%` }}
          >
            <div
              className='w-0.5 h-full'
              style={{ backgroundColor: '#f43f5e' }}
            />
            <div
              className='absolute -top-1 -left-1.5
                w-3 h-3 rounded-full border-2 border-white'
              style={{ backgroundColor: '#f43f5e' }}
            />
            {/* Time tooltip */}
            <div
              className='absolute -top-6 -translate-x-1/2
                bg-rose-500 text-white text-xs px-1.5
                py-0.5 rounded-md font-bold whitespace-nowrap'
            >
              {formatTime(
                `${String(now.getHours()).padStart(2,'0')}:${
                  String(now.getMinutes()).padStart(2,'0')
                }`
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Anytime row ── */}
      {unscheduled.length > 0 && (
        <div className='mx-4 mb-3 mt-2'>
          <p className='text-xs text-slate-500 mb-2
            font-medium uppercase tracking-wide'>
            Anytime
          </p>
          <div className='flex flex-wrap gap-1.5'>
            {unscheduled.map(h => {
              const isDone =
                completions[h.id]?.status === 'completed'
              const color  = getHabitColor(
                h, SECTION_COLORS[h.section]
              )
              return (
                <button
                  key={h.id}
                  onClick={() => setDrawerHabit(h)}
                  className={`flex items-center gap-1.5
                    px-2.5 py-1.5 rounded-xl text-xs
                    font-medium transition-all border
                    hover:scale-105
                    ${isDone ? 'opacity-50' : ''}`}
                  style={{
                    backgroundColor: color + '18',
                    borderColor:     color + '50',
                    color:           isDone
                      ? '#64748b'
                      : '#f1f5f9',
                  }}
                  title={h.name}
                >
                  <span>{h.icon || '📌'}</span>
                  <span className={isDone
                    ? 'line-through text-slate-500'
                    : ''
                  }>
                    {h.name.length > 16
                      ? h.name.slice(0, 16) + '…'
                      : h.name
                    }
                  </span>
                  {isDone && (
                    <span className='text-green-400'>✓</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Legend ── */}
      <div className='flex items-center gap-4 px-4 py-3
        border-t border-slate-800/70 flex-wrap'>
        {[
          { key: 'have_to_do', label: 'Have To' },
          { key: 'need_to_do', label: 'Need To' },
          { key: 'would_do',   label: 'Would Do' },
        ].map(s => (
          <div key={s.key}
            className='flex items-center gap-1.5'>
            <div
              className='w-2.5 h-2.5 rounded-full'
              style={{
                backgroundColor: SECTION_COLORS[s.key]
              }}
            />
            <span className='text-xs text-slate-400'>
              {s.label}
            </span>
          </div>
        ))}
        <div className='flex items-center gap-1.5 ml-auto'>
          <div
            className='w-2.5 h-2.5 rounded-full'
            style={{ backgroundColor: '#f43f5e' }}
          />
          <span className='text-xs text-slate-400'>Now</span>
        </div>
        <div className='flex items-center gap-1.5'>
          <div className='w-2.5 h-2.5 rounded-full
            bg-green-500 opacity-60' />
          <span className='text-xs text-slate-400'>Done</span>
        </div>
      </div>

      {/* ── Detail drawer ── */}
      {drawerHabit && (
        <HabitDetailDrawer
          habit={drawerHabit}
          isOpen={!!drawerHabit}
          onClose={() => setDrawerHabit(null)}
          onUpdate={() => {
            setDrawerHabit(null)
            onUpdate?.()
          }}
        />
      )}
    </div>
  )
}

// ── Habit Block ───────────────────────────────────────────

function HabitBlock({ habit, left, width, isDone, color, onClick }) {
  const duration = habit.duration_minutes || 30
  const isNarrow = width < 6

  return (
    <button
      onClick={onClick}
      title={`${habit.name} · ${formatTime(habit.scheduled_time)} · ${formatDuration(duration)}`}
      className='absolute top-1 bottom-1 rounded-lg
        transition-all hover:brightness-110 hover:z-10
        hover:scale-y-105 group overflow-hidden
        flex items-center'
      style={{
        left:            `${left}%`,
        width:           `${width}%`,
        minWidth:        '8px',
        backgroundColor: isDone
          ? color + '40'
          : color + 'cc',
        borderLeft:      `3px solid ${color}`,
        boxShadow:       isDone
          ? 'none'
          : `0 1px 4px ${color}40`,
      }}
    >
      {/* Done overlay */}
      {isDone && (
        <div className='absolute inset-0 flex items-center
          justify-center'>
          <span className='text-green-400 text-sm
            font-black z-10'>
            ✓
          </span>
        </div>
      )}

      {/* Content */}
      {!isNarrow && (
        <div className='flex items-center gap-1
          px-1.5 overflow-hidden w-full'>
          <span className='text-sm flex-shrink-0
            leading-none'>
            {habit.icon || '📌'}
          </span>
          {width > 10 && (
            <div className='flex flex-col min-w-0'>
              <span
                className={`text-xs font-bold leading-tight
                  truncate
                  ${isDone
                    ? 'text-slate-500 line-through'
                    : 'text-white'
                  }`}
              >
                {habit.name}
              </span>
              {width > 15 && (
                <span className='text-xs leading-tight
                  text-white/60 truncate'>
                  {formatDuration(duration)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Narrow block — icon only */}
      {isNarrow && (
        <div className='w-full flex items-center
          justify-center'>
          <span className='text-xs leading-none'>
            {habit.icon || '●'}
          </span>
        </div>
      )}

      {/* Hover tooltip for narrow blocks */}
      {isNarrow && (
        <div className='absolute bottom-full left-1/2
          -translate-x-1/2 mb-1 px-2 py-1 bg-slate-900
          border border-slate-700 rounded-lg text-xs
          text-white whitespace-nowrap z-50
          opacity-0 group-hover:opacity-100
          pointer-events-none transition-opacity
          shadow-xl'>
          {habit.icon} {habit.name}
          <br />
          <span className='text-slate-400'>
            {formatTime(habit.scheduled_time)} ·{' '}
            {formatDuration(duration)}
          </span>
        </div>
      )}
    </button>
  )
}