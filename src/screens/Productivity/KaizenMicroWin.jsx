import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getJournalEntry,
  saveJournalEntry,
  getAllJournalEntries,
} from '../../db/journal.db'
import { format, subDays } from 'date-fns'

const KAIZEN_KEY = (date) => `kaizen:${date}`

const PROMPTS = [
  'What is one tiny improvement you made today?',
  'What small thing did you do better than yesterday?',
  'What one habit felt easier today than before?',
  'What tiny win are you proud of today?',
  'What small progress did you make toward your goals?',
]

function getPromptForDate(date) {
  const index = new Date(date).getDate() % PROMPTS.length
  return PROMPTS[index]
}

export default function KaizenMicroWin() {
  const { settings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const today = format(new Date(), 'yyyy-MM-dd')

  const [win,       setWin]       = useState('')
  const [saved,     setSaved]     = useState(false)
  const [saving,    setSaving]    = useState(false)
  const [history,   setHistory]   = useState([])
  const [showAll,   setShowAll]   = useState(false)
  const [streak,    setStreak]    = useState(0)

  const prompt = getPromptForDate(today)

  useEffect(() => {
    async function load() {
      // Load today's kaizen entry
      const entry = await getJournalEntry(KAIZEN_KEY(today))
      setWin(entry?.content || '')
      setSaved(!!entry?.content)

      // Load all kaizen entries for history
      const all = await getAllJournalEntries()
      const kaizens = all
        .filter(e => e.id?.startsWith('kaizen:'))
        .sort((a, b) => b.date.localeCompare(a.date))
      setHistory(kaizens)

      // Calculate streak
      let s = 0
      let check = new Date()
      for (let i = 0; i < 365; i++) {
        const dateStr = format(check, 'yyyy-MM-dd')
        const exists  = kaizens.find(
          e => e.id === KAIZEN_KEY(dateStr)
        )
        if (exists) {
          s++
          check = subDays(check, 1)
        } else {
          break
        }
      }
      setStreak(s)
    }
    load()
  }, [])

  async function handleSave() {
    if (!win.trim()) return
    setSaving(true)
    await saveJournalEntry(KAIZEN_KEY(today), win, null)
    setSaving(false)
    setSaved(true)
    addToast({
      type:    'success',
      message: '🌱 Micro-win saved!',
      icon:    '🌱',
    })

    // Refresh history
    const all = await getAllJournalEntries()
    const kaizens = all
      .filter(e => e.id?.startsWith('kaizen:'))
      .sort((a, b) => b.date.localeCompare(a.date))
    setHistory(kaizens)
  }

  const displayHistory = showAll ? history : history.slice(0, 7)

  return (
    <div className='space-y-4'>

      {/* Header card */}
      <div className='card space-y-1'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <span className='text-4xl'>🌱</span>
            <div>
              <h3 className='font-black text-white text-lg'>
                Kaizen Micro-Win
              </h3>
              <p className='text-xs text-slate-400'>
                Small daily improvements compound into big results
              </p>
            </div>
          </div>

          {/* Streak badge */}
          {streak > 0 && (
            <div
              className='flex flex-col items-center px-3 py-2
                rounded-xl'
              style={{ backgroundColor: accent + '15',
                border: `1px solid ${accent}40` }}
            >
              <span className='text-xl'>🔥</span>
              <span
                className='text-sm font-black'
                style={{ color: accent }}
              >
                {streak}
              </span>
              <span className='text-xs text-slate-500'>
                day streak
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Today's entry */}
      <div className='card space-y-4'>
        <div className='flex items-center justify-between'>
          <p className='text-xs font-bold text-slate-400
            uppercase tracking-wide'>
            {format(new Date(), 'EEEE, MMMM d')}
          </p>
          {saved && (
            <span className='text-xs text-green-500 font-bold'>
              ✓ Saved
            </span>
          )}
        </div>

        {/* Rotating prompt */}
        <div
          className='p-4 rounded-xl'
          style={{ backgroundColor: accent + '10',
            border: `1px solid ${accent}25` }}
        >
          <p
            className='text-sm font-bold leading-relaxed'
            style={{ color: accent }}
          >
            💬 {prompt}
          </p>
        </div>

        {/* Input */}
        <textarea
          value={win}
          onChange={e => {
            setWin(e.target.value)
            setSaved(false)
          }}
          placeholder='e.g. I did my morning habit 10 minutes earlier...'
          rows={4}
          className='w-full bg-slate-800 border border-slate-700
            rounded-xl px-4 py-3 text-slate-100
            placeholder-slate-600 focus:outline-none
            focus:border-indigo-500 resize-none text-sm
            leading-relaxed transition-colors'
        />

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={!win.trim() || saving}
          className='w-full py-3 rounded-xl font-bold text-white
            text-sm transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed'
          style={{ backgroundColor: accent }}
        >
          {saving
            ? '🌱 Saving...'
            : saved
              ? '🌱 Update Win'
              : '🌱 Save My Win'
          }
        </button>
      </div>

      {/* Philosophy card */}
      <div className='card bg-slate-900/50 space-y-3'>
        <p className='text-xs font-bold text-slate-400
          uppercase tracking-wide'>
          The Kaizen Philosophy
        </p>
        <div className='grid grid-cols-3 gap-3'>
          {[
            { icon: '🐢', title: 'Slow',  desc: '1% better every day' },
            { icon: '📈', title: 'Steady', desc: 'Compounds over time'  },
            { icon: '🏆', title: 'Wins',  desc: 'Big results long-term' },
          ].map(item => (
            <div
              key={item.title}
              className='bg-slate-800 rounded-xl p-3 text-center'
            >
              <p className='text-2xl mb-1'>{item.icon}</p>
              <p className='text-xs font-bold text-white'>
                {item.title}
              </p>
              <p className='text-xs text-slate-500 mt-0.5'>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className='space-y-3'>
          <div className='flex items-center justify-between'>
            <p className='text-xs font-bold text-slate-400
              uppercase tracking-wide'>
              Your Wins Log ({history.length} entries)
            </p>
            {history.length > 7 && (
              <button
                onClick={() => setShowAll(s => !s)}
                className='text-xs transition-colors'
                style={{ color: accent }}
              >
                {showAll ? 'Show less ↑' : `Show all ${history.length} →`}
              </button>
            )}
          </div>

          {displayHistory.map((entry, i) => (
            <div
              key={entry.id}
              className='flex gap-3 items-start p-3
                bg-slate-900 rounded-xl border border-slate-800
                hover:border-slate-700 transition-colors'
            >
              {/* Day number indicator */}
              <div
                className='w-8 h-8 rounded-full flex items-center
                  justify-center text-xs font-black flex-shrink-0
                  text-white'
                style={{ backgroundColor: accent }}
              >
                {i === 0 ? '✨' : `${i + 1}`}
              </div>
              <div className='flex-1 min-w-0'>
                <p className='text-xs text-slate-500 mb-1'>
                  {format(
                    new Date(entry.date + 'T00:00:00'),
                    'EEEE, MMM d'
                  )}
                </p>
                <p className='text-sm text-slate-300
                  leading-relaxed'>
                  {entry.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty history */}
      {history.length === 0 && (
        <div className='card text-center py-8 space-y-2'>
          <p className='text-3xl'>🌱</p>
          <p className='text-white font-bold text-sm'>
            Your wins log is empty
          </p>
          <p className='text-slate-500 text-xs'>
            Save your first micro-win above to start your log
          </p>
        </div>
      )}
    </div>
  )
}