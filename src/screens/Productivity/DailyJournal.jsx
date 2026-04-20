import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getJournalEntry,
  saveJournalEntry,
  deleteJournalEntry,
  getAllJournalEntries,
  searchJournalEntries,
} from '../../db/journal.db'
import FiveWhysAnalyzer from './FiveWhysAnalyzer'
import KaizenMicroWin from './KaizenMicroWin'
import { format } from 'date-fns'

const MOODS = [
  { value: 'great', emoji: '😄', label: 'Great' },
  { value: 'good',  emoji: '🙂', label: 'Good'  },
  { value: 'okay',  emoji: '😐', label: 'Okay'  },
  { value: 'tough', emoji: '😔', label: 'Tough' },
  { value: 'bad',   emoji: '😞', label: 'Bad'   },
]

export default function DailyJournal() {
  const { settings, selectedDate, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [content,   setContent]   = useState('')
  const [mood,      setMood]      = useState(null)
  const [saved,     setSaved]     = useState(false)
  const [saving,    setSaving]    = useState(false)
  const [entries,   setEntries]   = useState([])
  const [search,    setSearch]    = useState('')
  const [view,      setView]      = useState('write')
  const [wordCount, setWordCount] = useState(0)

  // Load entry for selected date
  useEffect(() => {
    async function load() {
      const entry = await getJournalEntry(selectedDate)
      setContent(entry?.content || '')
      setMood(entry?.mood || null)
      setSaved(!!entry?.content)
      setWordCount(countWords(entry?.content || ''))
    }
    load()
  }, [selectedDate])

  // Load all entries for history view
  useEffect(() => {
    if (view === 'history') loadEntries()
  }, [view, search])

  async function loadEntries() {
    const results = search
      ? await searchJournalEntries(search)
      : await getAllJournalEntries()
    // Filter out 5whys entries from history
    setEntries(results.filter(e => !e.id?.startsWith('5whys:')))
  }

  function countWords(text) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
  }

  function handleContentChange(val) {
    setContent(val)
    setWordCount(countWords(val))
    setSaved(false)
  }

  async function handleSave() {
    if (!content.trim()) return
    setSaving(true)
    await saveJournalEntry(selectedDate, content, mood)
    setSaving(false)
    setSaved(true)
    addToast({
      type:    'success',
      message: '📝 Journal entry saved!',
      icon:    '📝',
    })
  }

  async function handleDelete() {
    await deleteJournalEntry(selectedDate)
    setContent('')
    setMood(null)
    setSaved(false)
    setWordCount(0)
    addToast({
      type:    'info',
      message: 'Journal entry deleted',
      icon:    '🗑️',
    })
  }

  const today   = format(new Date(), 'yyyy-MM-dd')
  const isToday = selectedDate === today

  const TABS = [
    { value: 'write',   label: '✍️ Write'   },
    { value: 'kaizen',  label: '🌱 Kaizen'  },
    { value: '5whys',   label: '🔍 5 Whys'  },
    { value: 'history', label: '📚 History' },
  ]

  return (
    <div className='space-y-4'>

      {/* Tab switcher */}
      <div className='flex gap-1 bg-slate-900 rounded-xl p-1'>
        {TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => setView(tab.value)}
            className={`flex-1 py-2 rounded-lg text-sm
              font-medium transition-colors
              ${view === tab.value
                ? 'text-white'
                : 'text-slate-400 hover:text-white'
              }`}
            style={view === tab.value
              ? { backgroundColor: accent }
              : {}
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Write view */}
      {view === 'write' && (
        <div className='space-y-4'>

          {/* Date header */}
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-white font-bold'>
                {isToday
                  ? "Today's Entry"
                  : format(
                      new Date(selectedDate + 'T00:00:00'),
                      'MMMM d, yyyy'
                    )
                }
              </p>
              <p className='text-xs text-slate-500 mt-0.5'>
                {wordCount} words
                {saved && (
                  <span className='ml-2 text-green-500'>
                    ✓ Saved
                  </span>
                )}
              </p>
            </div>
            {saved && (
              <button
                onClick={handleDelete}
                className='text-xs text-red-500
                  hover:text-red-400 transition-colors'
              >
                🗑️ Delete
              </button>
            )}
          </div>

          {/* Mood picker */}
          <div className='space-y-2'>
            <p className='text-xs font-bold text-slate-400
              uppercase tracking-wide'>
              How are you feeling?
            </p>
            <div className='flex gap-2'>
              {MOODS.map(m => (
                <button
                  key={m.value}
                  onClick={() => setMood(
                    mood === m.value ? null : m.value
                  )}
                  className={`flex flex-col items-center gap-1
                    px-3 py-2 rounded-xl text-sm transition-all
                    ${mood === m.value
                      ? 'scale-110'
                      : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  style={mood === m.value ? {
                    backgroundColor: accent + '20',
                    border:          `1px solid ${accent}`,
                  } : {}}
                  title={m.label}
                >
                  <span className='text-xl'>{m.emoji}</span>
                  <span className='text-xs text-slate-400'>
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Text area */}
          <textarea
            value={content}
            onChange={e => handleContentChange(e.target.value)}
            placeholder={
              isToday
                ? 'How was your day? What did you accomplish? How do you feel about your habits today?'
                : 'Write a note for this day...'
            }
            rows={10}
            className='w-full bg-slate-800 border border-slate-700
              rounded-xl px-4 py-3 text-slate-100
              placeholder-slate-600 focus:outline-none
              focus:border-indigo-500 resize-none text-sm
              leading-relaxed transition-colors'
          />

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={!content.trim() || saving}
            className='w-full py-3 rounded-xl font-bold
              text-white text-sm transition-colors
              disabled:opacity-40 disabled:cursor-not-allowed'
            style={{ backgroundColor: accent }}
          >
            {saving
              ? '💾 Saving...'
              : saved
                ? '💾 Update Entry'
                : '💾 Save Entry'
            }
          </button>
        </div>
      )}

      {/* Kaizen view */}
      {view === 'kaizen' && <KaizenMicroWin />}

      {/* 5 Whys view */}
      {view === '5whys' && <FiveWhysAnalyzer />}

      {/* History view */}
      {view === 'history' && (
        <div className='space-y-4'>

          {/* Search */}
          <input
            type='text'
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder='Search journal entries...'
            className='w-full bg-slate-800 border border-slate-700
              rounded-xl px-4 py-2.5 text-sm text-white
              placeholder-slate-500 focus:outline-none
              focus:border-indigo-500 transition-colors'
          />

          {entries.length === 0 && (
            <div className='card text-center py-12'>
              <p className='text-4xl mb-3'>📔</p>
              <p className='text-white font-bold'>
                No journal entries yet
              </p>
              <p className='text-slate-400 text-sm mt-1'>
                Switch to Write to add your first entry
              </p>
            </div>
          )}

          {entries.map(entry => (
            <div
              key={entry.id}
              className='card space-y-2 hover:border-slate-600
                transition-colors'
            >
              <div className='flex items-center
                justify-between gap-3'>
                <div className='flex items-center gap-2'>
                  <p className='text-sm font-bold text-white'>
                    {format(
                      new Date(entry.date + 'T00:00:00'),
                      'MMMM d, yyyy'
                    )}
                  </p>
                  {entry.mood && (
                    <span className='text-lg'>
                      {MOODS.find(m =>
                        m.value === entry.mood
                      )?.emoji}
                    </span>
                  )}
                </div>
                <span className='text-xs text-slate-500
                  flex-shrink-0'>
                  {countWords(entry.content || '')} words
                </span>
              </div>
              <p className='text-sm text-slate-400
                leading-relaxed line-clamp-2'>
                {entry.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}