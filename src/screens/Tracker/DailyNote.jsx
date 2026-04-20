import { useState, useEffect, useRef } from 'react'
import { db } from '../../db/database'
import { format, isToday } from 'date-fns'

// Save and load notes from the settings table
// using key pattern: daily-note-YYYY-MM-DD
async function loadNote(dateStr) {
  try {
    const record = await db.settings.get(`daily-note-${dateStr}`)
    return record?.value || ''
  } catch {
    return ''
  }
}

async function saveNote(dateStr, text) {
  await db.settings.put({
    id: `daily-note-${dateStr}`,
    value: text,
    updated_at: new Date().toISOString(),
  })
}

export default function DailyNote({ selectedDate }) {
  const [note, setNote]         = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedAt, setSavedAt]   = useState(null)

  const debounceRef = useRef(null)
  const textareaRef = useRef(null)

  const isCurrentDay = isToday(
    new Date(selectedDate + 'T00:00:00')
  )
  const formattedDate = format(
    new Date(selectedDate + 'T00:00:00'),
    'MMMM d, yyyy'
  )

  // Load note when date changes
  useEffect(() => {
    setIsExpanded(false)
    setSavedAt(null)
    loadNote(selectedDate).then(text => setNote(text))
  }, [selectedDate])

  // Auto focus textarea when expanded
  useEffect(() => {
    if (isExpanded && isCurrentDay) {
      setTimeout(() => textareaRef.current?.focus(), 50)
    }
  }, [isExpanded])

  // Debounced auto save
  function handleChange(e) {
    const text = e.target.value
    setNote(text)

    if (!isCurrentDay) return

    clearTimeout(debounceRef.current)
    setIsSaving(true)

    debounceRef.current = setTimeout(async () => {
      await saveNote(selectedDate, text)
      setIsSaving(false)
      setSavedAt(new Date())
    }, 800)
  }

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => clearTimeout(debounceRef.current)
  }, [])

  const hasNote = note.trim().length > 0
  const preview = note.trim().slice(0, 80) +
    (note.trim().length > 80 ? '...' : '')

  return (
    <div
      className={`rounded-xl border transition-all duration-200
        ${isExpanded
          ? 'bg-slate-900 border-indigo-500/40'
          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
        }`}
    >
      {/* Collapsed header */}
      {!isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className='w-full flex items-center gap-3 px-4 py-3
            text-left'
        >
          <span className='text-lg flex-shrink-0'>📝</span>
          <div className='flex-1 min-w-0'>
            {hasNote ? (
              <p className='text-sm text-slate-300 truncate'>
                {preview}
              </p>
            ) : (
              <p className='text-sm text-slate-500'>
                {isCurrentDay
                  ? 'Write a note about today...'
                  : `No note for ${formattedDate}`}
              </p>
            )}
          </div>
          {isCurrentDay && (
            <span className='text-xs text-slate-600
              flex-shrink-0'>
              {hasNote ? 'Edit' : 'Add note'}
            </span>
          )}
        </button>
      )}

      {/* Expanded editor */}
      {isExpanded && (
        <div className='p-4 space-y-3'>

          {/* Header */}
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <span className='text-lg'>📝</span>
              <span className='text-sm font-medium text-white'>
                {isCurrentDay ? 'Today\'s Note' : formattedDate}
              </span>
            </div>
            <div className='flex items-center gap-3'>
              {/* Save status */}
              {isCurrentDay && (
                <span className='text-xs text-slate-500'>
                  {isSaving
                    ? '💾 Saving...'
                    : savedAt
                      ? `✓ Saved`
                      : ''}
                </span>
              )}
              <button
                onClick={() => setIsExpanded(false)}
                className='text-slate-400 hover:text-white
                  transition-colors text-lg leading-none'
              >
                ✕
              </button>
            </div>
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={note}
            onChange={handleChange}
            readOnly={!isCurrentDay}
            placeholder={
              isCurrentDay
                ? 'How is your day going? Any wins, challenges, or thoughts...'
                : 'No note was written for this day.'
            }
            rows={4}
            className={`w-full bg-slate-800 border rounded-xl
              px-3 py-2 text-sm resize-none
              focus:outline-none transition-colors
              ${isCurrentDay
                ? 'text-white border-slate-700 focus:border-indigo-500 placeholder-slate-500'
                : 'text-slate-400 border-slate-800 cursor-default'
              }`}
          />

          {/* Character count and hint */}
          {isCurrentDay && (
            <div className='flex items-center justify-between'>
              <p className='text-xs text-slate-600'>
                Auto-saves as you type
              </p>
              <p className='text-xs text-slate-600'>
                {note.length} chars
              </p>
            </div>
          )}

          {/* Clear button */}
          {isCurrentDay && hasNote && (
            <button
              onClick={() => {
                setNote('')
                saveNote(selectedDate, '')
                setSavedAt(new Date())
              }}
              className='text-xs text-slate-500 hover:text-red-400
                transition-colors'
            >
              🗑️ Clear note
            </button>
          )}
        </div>
      )}
    </div>
  )
}