import { useState } from 'react'
import {
  ALL_SECURITY_QUESTIONS,
  saveSecurityQuestions,
  getSecurityQuestions,
  profileHasSecurityQuestions,
} from '../../db/profiles.db'

/**
 * SecurityQuestionsSetup
 *
 * Drop this inside ProfilesScreen's Security tab.
 *
 * Usage:
 *   <SecurityQuestionsSetup profileId={profile.id} />
 *
 * It lets the user pick 4 questions from the pool of 10
 * and set answers, then saves them hashed to localStorage.
 */
export default function SecurityQuestionsSetup({ profileId, onSaved }) {
  const alreadySet = profileHasSecurityQuestions(profileId)

  // Pick 4 unique question indices (default: first 4)
  const [selected, setSelected] = useState(() => {
    if (alreadySet) {
      // Pre-select the questions they already chose
      const existing = getSecurityQuestions(profileId)
      return existing.map(q => ALL_SECURITY_QUESTIONS.indexOf(q))
    }
    return [0, 1, 2, 3]
  })
  const [answers,  setAnswers]  = useState(['', '', '', ''])
  const [saving,   setSaving]   = useState(false)
  const [saved,    setSaved]    = useState(false)
  const [error,    setError]    = useState('')
  const [open,     setOpen]     = useState(null) // which dropdown is open

  function changeQuestion(slot, questionIdx) {
    // Prevent duplicate question selection
    if (selected.includes(questionIdx) && selected[slot] !== questionIdx) {
      setError('Each question must be unique')
      return
    }
    setSelected(prev => {
      const next = [...prev]
      next[slot] = questionIdx
      return next
    })
    setError('')
    setOpen(null)
  }

  function updateAnswer(slot, val) {
    setAnswers(prev => {
      const next = [...prev]
      next[slot] = val
      return next
    })
    setError('')
  }

  async function handleSave() {
    // Validate
    if (answers.some(a => !a.trim())) {
      setError('Please provide an answer for every question')
      return
    }
    if (answers.some(a => a.trim().length < 2)) {
      setError('Each answer must be at least 2 characters')
      return
    }
    // Ensure unique questions
    const uniqueSelected = new Set(selected)
    if (uniqueSelected.size !== 4) {
      setError('Please select 4 different questions')
      return
    }

    setSaving(true)
    try {
      const payload = selected.map((idx, slot) => ({
        question: ALL_SECURITY_QUESTIONS[idx],
        answer:   answers[slot],
      }))
      await saveSecurityQuestions(profileId, payload)
      setSaved(true)
      setAnswers(['', '', '', ''])
      onSaved?.()
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='space-y-4'>

      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <p className='text-sm font-bold text-white'>
            Security Questions
          </p>
          <p className='text-xs text-slate-400 mt-0.5'>
            Used to verify your identity if you forget your PIN.
            Choose 4 questions and set memorable answers.
          </p>
        </div>
        {alreadySet && !saved && (
          <span className='text-xs bg-green-900/30
            text-green-400 border border-green-800/40
            px-2.5 py-1 rounded-full flex-shrink-0'>
            ✓ Configured
          </span>
        )}
      </div>

      {saved && (
        <div className='p-3 bg-green-900/20
          border border-green-800/40 rounded-xl'>
          <p className='text-green-400 text-sm font-medium'>
            ✅ Security questions saved successfully!
          </p>
        </div>
      )}

      {/* 4 question slots */}
      {[0, 1, 2, 3].map(slot => (
        <div
          key={slot}
          className='bg-slate-800/50 border border-slate-700/50
            rounded-xl p-4 space-y-2.5'
        >
          {/* Question selector */}
          <div className='flex items-center gap-2'>
            <span
              className='w-6 h-6 rounded-full bg-indigo-600/30
                text-indigo-400 text-xs flex items-center
                justify-center font-bold flex-shrink-0'
            >
              {slot + 1}
            </span>
            <div className='relative flex-1'>
              <button
                onClick={() => setOpen(open === slot ? null : slot)}
                className='w-full flex items-center justify-between
                  gap-2 bg-slate-700/60 hover:bg-slate-700
                  border border-slate-600/50 rounded-xl px-3 py-2
                  text-left transition-colors'
              >
                <span className='text-xs text-slate-200 leading-relaxed
                  pr-2'>
                  {ALL_SECURITY_QUESTIONS[selected[slot]]}
                </span>
                <span className='text-slate-400 text-xs flex-shrink-0'>
                  {open === slot ? '▲' : '▼'}
                </span>
              </button>

              {/* Dropdown */}
              {open === slot && (
                <div
                  className='absolute top-full left-0 right-0
                    mt-1 bg-slate-800 border border-slate-600
                    rounded-xl shadow-2xl z-50 overflow-hidden'
                >
                  {ALL_SECURITY_QUESTIONS.map((q, qi) => {
                    const isUsed = selected.includes(qi) &&
                      selected[slot] !== qi
                    return (
                      <button
                        key={qi}
                        onClick={() => !isUsed && changeQuestion(slot, qi)}
                        disabled={isUsed}
                        className={`w-full text-left px-4 py-3 text-xs
                          transition-colors border-b
                          border-slate-700/50 last:border-0
                          ${selected[slot] === qi
                            ? 'bg-indigo-600/20 text-indigo-300 font-bold'
                            : isUsed
                              ? 'text-slate-600 cursor-not-allowed'
                              : 'text-slate-300 hover:bg-slate-700'
                          }`}
                      >
                        {isUsed && (
                          <span className='text-slate-600 mr-1'>
                            ✓
                          </span>
                        )}
                        {q}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Answer input */}
          <div className='pl-8'>
            <input
              type='text'
              value={answers[slot]}
              onChange={e => updateAnswer(slot, e.target.value)}
              placeholder='Your answer (case-insensitive)'
              className='w-full bg-slate-700/50 border
                border-slate-600/50 rounded-xl px-3 py-2.5
                text-white text-sm placeholder-slate-500
                focus:outline-none focus:border-indigo-500
                transition-colors'
              autoComplete='off'
              autoCorrect='off'
              spellCheck={false}
            />
          </div>
        </div>
      ))}

      {error && (
        <div className='flex items-start gap-2 p-3
          bg-red-900/20 border border-red-800/40 rounded-xl'>
          <span className='text-red-400 flex-shrink-0'>⚠️</span>
          <p className='text-red-400 text-xs'>{error}</p>
        </div>
      )}

      {/* Info note */}
      <div
        className='p-3 rounded-xl text-xs text-slate-400
          leading-relaxed'
        style={{
          backgroundColor: '#1e1b4b20',
          borderLeft: '3px solid #6366f1',
        }}
      >
        💡 Answers are encrypted and stored locally. They are
        case-insensitive, so "New York" and "new york" both work.
        Write them down somewhere safe.
      </div>

      <button
        onClick={handleSave}
        disabled={saving || answers.some(a => !a.trim())}
        className='w-full py-3 bg-indigo-600 hover:bg-indigo-500
          text-white font-bold rounded-xl text-sm
          transition-colors disabled:opacity-40'
      >
        {saving
          ? '⏳ Saving...'
          : alreadySet
            ? '🔄 Update Security Questions'
            : '💾 Save Security Questions'
        }
      </button>
    </div>
  )
}