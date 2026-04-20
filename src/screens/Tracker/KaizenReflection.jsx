import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import { saveJournalEntry, getJournalEntry } from '../../db/journal.db'
import { format } from 'date-fns'

const STREAK_MILESTONES = [7, 14, 30, 60, 100]

const MILESTONE_CONFIG = {
  7:   { emoji: '🔥', label: '7-Day Streak!',   color: '#f59e0b' },
  14:  { emoji: '💪', label: '14-Day Streak!',  color: '#f97316' },
  30:  { emoji: '🏆', label: '30-Day Streak!',  color: '#6366f1' },
  60:  { emoji: '💎', label: '60-Day Streak!',  color: '#8b5cf6' },
  100: { emoji: '👑', label: '100-Day Streak!', color: '#ec4899' },
}

export default function KaizenReflection({
  habit,
  streak,
  onClose,
  onSaved,
}) {
  const { settings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [reflection, setReflection] = useState('')
  const [saving,     setSaving]     = useState(false)

  // Find which milestone was just hit
  const milestone = STREAK_MILESTONES
    .filter(m => streak >= m)
    .pop() || 7

  const config = MILESTONE_CONFIG[milestone] || MILESTONE_CONFIG[7]

  async function handleSave() {
    if (!reflection.trim()) return
    setSaving(true)

    const today   = format(new Date(), 'yyyy-MM-dd')
    const content = [
      `🌱 Kaizen Streak Reflection`,
      `${config.emoji} ${habit.icon || '📌'} ${habit.name} — ${config.label}`,
      ``,
      `What made this work?`,
      reflection,
      ``,
      `Streak: ${streak} days`,
    ].join('\n')

    // Save with special key
    const key = `kaizen:${habit.id}:${streak}`
    await saveJournalEntry(key, content, null)

    // Also append to today's journal
    const existing = await getJournalEntry(today)
    if (existing?.content) {
      await saveJournalEntry(
        today,
        existing.content + '\n\n---\n' + content,
        existing.mood
      )
    }

    setSaving(false)
    addToast({
      type:    'success',
      message: `🌱 Reflection saved to journal!`,
      icon:    '🌱',
      duration: 4000,
    })
    onSaved?.()
    onClose()
  }

  return (
    <div className='fixed inset-0 z-[9999] flex items-center
      justify-center px-4'
      style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className='w-full max-w-md bg-slate-900
        border border-slate-700 rounded-2xl
        shadow-2xl overflow-hidden
        animate-fade-in-up'>

        {/* Header banner */}
        <div
          className='px-6 py-5 text-center'
          style={{ backgroundColor: config.color + '15' }}
        >
          <div className='text-5xl mb-2'>{config.emoji}</div>
          <h2 className='text-xl font-black text-white'>
            {config.label}
          </h2>
          <div className='flex items-center justify-center
            gap-2 mt-2'>
            <span className='text-2xl'>
              {habit.icon || '📌'}
            </span>
            <p
              className='font-bold text-sm'
              style={{ color: config.color }}
            >
              {habit.name}
            </p>
          </div>
          <p className='text-slate-400 text-xs mt-2'>
            {streak} days and counting 🔥
          </p>
        </div>

        {/* Body */}
        <div className='px-6 py-5 space-y-4'>

          {/* Kaizen prompt */}
          <div
            className='rounded-xl p-4 space-y-1'
            style={{ backgroundColor: '#16a34a10',
              borderLeft: '3px solid #16a34a' }}
          >
            <p className='text-xs font-bold text-green-400
              uppercase tracking-wide'>
              🌱 Kaizen Reflection
            </p>
            <p className='text-sm text-white font-bold'>
              What made this streak work?
            </p>
            <p className='text-xs text-slate-400'>
              Capture what's working so you can repeat it.
              This becomes your personal playbook.
            </p>
          </div>

          {/* Reflection textarea */}
          <textarea
            value={reflection}
            onChange={e => setReflection(e.target.value)}
            placeholder={
              `e.g. I linked it to my morning coffee, ` +
              `kept it short (5 mins), and tracked it ` +
              `visually on my wall...`
            }
            rows={5}
            autoFocus
            className='w-full bg-slate-800 border
              border-slate-700 rounded-xl px-4 py-3
              text-sm text-slate-100 placeholder-slate-600
              focus:outline-none focus:border-green-500
              resize-none transition-colors'
          />

          {/* Quick prompts */}
          <div className='space-y-1'>
            <p className='text-xs text-slate-500'>
              Quick prompts:
            </p>
            <div className='flex flex-wrap gap-2'>
              {[
                'I linked it to...',
                'The key was...',
                'What helped most...',
                'I kept it easy by...',
              ].map(prompt => (
                <button
                  key={prompt}
                  onClick={() => setReflection(
                    r => r
                      ? r + ' ' + prompt
                      : prompt
                  )}
                  className='text-xs bg-slate-800
                    hover:bg-slate-700 text-slate-400
                    px-3 py-1.5 rounded-lg
                    transition-colors'
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className='flex gap-3 pt-1'>
            <button
              onClick={onClose}
              className='px-4 py-3 bg-slate-800
                hover:bg-slate-700 text-slate-300
                font-bold rounded-xl text-sm
                transition-colors'
            >
              Skip
            </button>
            <button
              onClick={handleSave}
              disabled={!reflection.trim() || saving}
              className='flex-1 py-3 rounded-xl font-bold
                text-white text-sm transition-colors
                disabled:opacity-40
                disabled:cursor-not-allowed'
              style={{ backgroundColor: '#16a34a' }}
            >
              {saving
                ? '💾 Saving...'
                : '🌱 Save to Playbook'
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}