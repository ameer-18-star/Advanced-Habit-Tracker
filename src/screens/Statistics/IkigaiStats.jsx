import { useState, useEffect } from 'react'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { IKIGAI_TAGS } from '../../components/ui/IkigaiPicker'
import { format, subDays } from 'date-fns'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'

export default function IkigaiStats() {
  const { settings } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [data,    setData]    = useState([])
  const [habits,  setHabits]  = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const from = format(subDays(new Date(), 30), 'yyyy-MM-dd')
      const to   = format(new Date(), 'yyyy-MM-dd')

      const [habitList, completions] = await Promise.all([
        getAllHabits(),
        getCompletionsInRange(from, to),
      ])

      const completed = completions.filter(
        c => c.status === 'completed'
      )

      // Build stats per ikigai tag
      const tagStats = IKIGAI_TAGS.map(tag => {
        const tagHabits = habitList.filter(
          h => h.ikigai_tag === tag.value
        )
        const tagCompleted = completed.filter(c =>
          tagHabits.find(h => h.id === c.habit_id)
        ).length
        const tagTotal = completions.filter(c =>
          tagHabits.find(h => h.id === c.habit_id)
        ).length
        const rate = tagTotal > 0
          ? Math.round((tagCompleted / tagTotal) * 100)
          : 0

        return {
          ...tag,
          habitCount: tagHabits.length,
          completions: tagCompleted,
          rate,
          habits: tagHabits,
        }
      })

      // Habits with no tag
      const untagged = habitList.filter(h => !h.ikigai_tag)

      setData(tagStats)
      setHabits(habitList)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <p className='text-slate-400'>Loading Ikigai data...</p>
      </div>
    )
  }

  const taggedHabits   = habits.filter(h => h.ikigai_tag)
  const untaggedHabits = habits.filter(h => !h.ikigai_tag)
  const topTag         = [...data].sort(
    (a, b) => b.completions - a.completions
  )[0]

  return (
    <div className='space-y-6'>

      {/* Header */}
      <div className='card text-center py-8 space-y-2'>
        <div className='text-5xl'>🌸</div>
        <h2 className='text-xl font-black text-white'>
          Ikigai Analysis
        </h2>
        <p className='text-slate-400 text-sm max-w-sm mx-auto'>
          Which purpose drives your most consistent habits?
          Based on the last 30 days.
        </p>
        {topTag && topTag.completions > 0 && (
          <div
            className='inline-flex items-center gap-2
              px-4 py-2 rounded-full text-sm font-bold
              mt-2'
            style={{
              backgroundColor: topTag.color + '20',
              color:           topTag.color,
            }}
          >
            {topTag.emoji} Your strongest purpose:
            {topTag.label}
          </div>
        )}
      </div>

      {/* Tag breakdown cards */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        {data.map(tag => (
          <div
            key={tag.value}
            className='card space-y-3'
            style={{ borderColor: tag.color + '30' }}
          >
            {/* Tag header */}
            <div className='flex items-center gap-3'>
              <span className='text-3xl'>{tag.emoji}</span>
              <div className='flex-1'>
                <p
                  className='font-bold text-sm'
                  style={{ color: tag.color }}
                >
                  {tag.label}
                </p>
                <p className='text-xs text-slate-500'>
                  {tag.habitCount} habit{tag.habitCount !== 1
                    ? 's'
                    : ''
                  } tagged
                </p>
              </div>
              <div className='text-right'>
                <p
                  className='text-2xl font-black'
                  style={{ color: tag.color }}
                >
                  {tag.rate}%
                </p>
                <p className='text-xs text-slate-500'>
                  completion
                </p>
              </div>
            </div>

            {/* Progress bar */}
            <div className='h-2 bg-slate-800 rounded-full
              overflow-hidden'>
              <div
                className='h-full rounded-full transition-all
                  duration-700'
                style={{
                  width:           `${tag.rate}%`,
                  backgroundColor: tag.color,
                }}
              />
            </div>

            {/* Habit list */}
            {tag.habits.length === 0 ? (
              <p className='text-xs text-slate-600 italic'>
                No habits tagged yet — edit a habit to add
                this purpose
              </p>
            ) : (
              <div className='space-y-1'>
                {tag.habits.slice(0, 4).map(h => (
                  <div
                    key={h.id}
                    className='flex items-center gap-2'
                  >
                    <span className='text-sm'>
                      {h.icon || '📌'}
                    </span>
                    <span className='text-xs text-slate-400
                      truncate'>
                      {h.name}
                    </span>
                  </div>
                ))}
                {tag.habits.length > 4 && (
                  <p className='text-xs text-slate-600'>
                    +{tag.habits.length - 4} more
                  </p>
                )}
              </div>
            )}

            {/* Completions count */}
            <p className='text-xs text-slate-600 pt-1
              border-t border-slate-800'>
              {tag.completions} completions in last 30 days
            </p>
          </div>
        ))}
      </div>

      {/* Untagged habits */}
      {untaggedHabits.length > 0 && (
        <div className='card space-y-3'>
          <p className='text-sm font-bold text-slate-400'>
            🏷️ Habits without a purpose tag (
            {untaggedHabits.length})
          </p>
          <p className='text-xs text-slate-500'>
            Edit these habits to add an Ikigai tag and
            unlock deeper insights
          </p>
          <div className='flex flex-wrap gap-2'>
            {untaggedHabits.map(h => (
              <span
                key={h.id}
                className='text-xs bg-slate-800
                  text-slate-400 px-3 py-1.5 rounded-xl
                  flex items-center gap-1'
              >
                {h.icon || '📌'} {h.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Ikigai diagram hint */}
      <div className='card space-y-3'
        style={{ borderColor: '#6366f130' }}>
        <p className='text-sm font-bold text-indigo-400'>
          🌸 What is Ikigai?
        </p>
        <p className='text-xs text-slate-400 leading-relaxed'>
          Ikigai is a Japanese concept meaning "reason for
          being." Your ideal habits live at the intersection
          of what you love, what you're good at, what the
          world needs, and what sustains you. Tag your habits
          to find your personal sweet spot.
        </p>
        <div className='grid grid-cols-2 gap-2'>
          {IKIGAI_TAGS.map(tag => (
            <div
              key={tag.value}
              className='flex items-center gap-2
                text-xs text-slate-400'
            >
              <span>{tag.emoji}</span>
              <span
                className='font-bold'
                style={{ color: tag.color }}
              >
                {tag.label}
              </span>
              <span>— {tag.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}