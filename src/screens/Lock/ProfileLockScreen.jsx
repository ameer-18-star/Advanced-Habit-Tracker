import { saveSession } from '../../db/profiles.db'
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  verifyProfilePIN,
  getLockoutState,
  recordFailedAttempt,
  clearLockout,
  resetProfilePIN,
  profileHasSecurityQuestions,
  getSecurityQuestions,
  verifySecurityAnswers,
} from '../../db/profiles.db'

const PIN_LENGTH    = 5
const MAX_ATTEMPTS  = 5
const LOCKOUT_MS    = 5 * 60 * 1000  // 5 minutes

// ── Helpers ───────────────────────────────────────────────

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0
    ? `${m}m ${s.toString().padStart(2, '0')}s`
    : `${s}s`
}

// ── Main Lock Screen ──────────────────────────────────────
export default function ProfileLockScreen({ profile, onUnlock, onCancel }) {
  const [pin,         setPin]         = useState('')
  const [error,       setError]       = useState('')
  const [lockedUntil, setLockedUntil] = useState(null)
  const [countdown,   setCountdown]   = useState(0)
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS)
  const [shaking,     setShaking]     = useState(false)
  const [showReset,   setShowReset]   = useState(false)
  const [success,     setSuccess]     = useState(false)
  const hiddenRef = useRef(null)

  // ── On mount: check existing lockout ─────────────────
  useEffect(() => {
    const state = getLockoutState(profile.id)
    if (state.lockedUntil && state.lockedUntil > Date.now()) {
      setLockedUntil(state.lockedUntil)
    }
    const used = state.count || 0
    setAttemptsLeft(Math.max(0, MAX_ATTEMPTS - (used % MAX_ATTEMPTS)))
    // Focus hidden input so keyboard works immediately
    hiddenRef.current?.focus()
  }, [profile.id])

  // ── Countdown timer ───────────────────────────────────
  useEffect(() => {
    if (!lockedUntil) return
    const tick = () => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000)
      if (remaining <= 0) {
        setLockedUntil(null)
        setCountdown(0)
        setAttemptsLeft(MAX_ATTEMPTS)
        clearLockout(profile.id)
      } else {
        setCountdown(remaining)
      }
    }
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [lockedUntil, profile.id])

  // ── Physical keyboard support ─────────────────────────
  useEffect(() => {
    function onKey(e) {
      if (showReset || lockedUntil || success) return
      if (e.key >= '0' && e.key <= '9') {
        appendDigit(e.key)
      } else if (e.key === 'Backspace') {
        setPin(p => p.slice(0, -1))
        setError('')
      } else if (e.key === 'Enter') {
        // Trigger submit if pin is full
        setPin(p => {
          if (p.length === PIN_LENGTH) {
            submitPin(p)
          }
          return p
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showReset, lockedUntil, success])

  // ── Append digit ──────────────────────────────────────
  function appendDigit(digit) {
    if (lockedUntil || success) return
    setPin(prev => {
      if (prev.length >= PIN_LENGTH) return prev
      const next = prev + digit
      // Auto-submit when full
      if (next.length === PIN_LENGTH) {
        // Use setTimeout so state is committed first
        setTimeout(() => submitPin(next), 80)
      }
      return next
    })
    setError('')
  }

  function handleBackspace() {
    if (lockedUntil) return
    setPin(p => p.slice(0, -1))
    setError('')
  }

  // ── Submit PIN ────────────────────────────────────────
  async function submitPin(pinVal) {
    const state = getLockoutState(profile.id)
    if (state.lockedUntil && state.lockedUntil > Date.now()) return

    const ok = await verifyProfilePIN(profile.id, pinVal)

    if (ok) {
      clearLockout(profile.id)
      saveSession(profile.id)   // ← save session so refresh skips PIN
      setSuccess(true)
      setError('')
      setTimeout(() => onUnlock(profile), 600)
    } else {
      const result = recordFailedAttempt(profile.id)
      setPin('')
      triggerShake()

      if (result.lockedUntil) {
        setLockedUntil(result.lockedUntil)
        setAttemptsLeft(0)
        setError('')
      } else {
        const left = MAX_ATTEMPTS - result.count
        setAttemptsLeft(Math.max(0, left))
        setError(
          left > 0
            ? `Incorrect PIN — ${left} attempt${left !== 1 ? 's' : ''} left`
            : 'Incorrect PIN.'
        )
      }
    }
  }

  function triggerShake() {
    setShaking(true)
    setTimeout(() => setShaking(false), 600)
  }

  const dots = Array.from({ length: PIN_LENGTH }, (_, i) => i)

  return (
    <div
      className='fixed inset-0 z-[9999] flex flex-col
        items-center justify-center bg-slate-950 px-6
        select-none'
      onClick={() => hiddenRef.current?.focus()}
    >
      {/* Hidden input to capture physical keyboard */}
      <input
        ref={hiddenRef}
        className='absolute opacity-0 w-0 h-0 pointer-events-none'
        readOnly
        inputMode='numeric'
        aria-hidden='true'
      />

      {/* ── Profile avatar ── */}
      <div className='mb-8 flex flex-col items-center gap-3'>
        {profile.avatar ? (
          <img
            src={profile.avatar}
            alt={profile.name}
            className='w-24 h-24 rounded-full object-cover
              border-4 shadow-2xl transition-all duration-300'
            style={{
              borderColor: success ? '#22c55e'
                : lockedUntil ? '#ef4444'
                : profile.color || '#4f46e5',
            }}
          />
        ) : (
          <div
            className='w-24 h-24 rounded-full flex items-center
              justify-center text-4xl border-4 shadow-2xl
              transition-all duration-300'
            style={{
              backgroundColor: profile.color || '#4f46e5',
              borderColor: success ? '#22c55e'
                : lockedUntil ? '#ef4444'
                : (profile.color || '#4f46e5') + '80',
            }}
          >
            {profile.emoji || profile.name?.[0]?.toUpperCase() || '👤'}
          </div>
        )}
        <div className='text-center'>
          <p className='text-xl font-black text-white'>
            {profile.name}
          </p>
          <p className='text-sm text-slate-500 mt-0.5'>
            {success
              ? '✅ Unlocked!'
              : lockedUntil
                ? '🔒 Account locked'
                : 'Enter 5-digit PIN to unlock'
            }
          </p>
        </div>
      </div>

      {/* ── PIN dots ── */}
      <div className={`flex gap-3 mb-2 ${shaking ? 'animate-shake' : ''}`}>
        {dots.map(i => (
          <div
            key={i}
            className='w-4 h-4 rounded-full border-2 transition-all duration-150'
            style={{
              borderColor: success ? '#22c55e'
                : lockedUntil ? '#ef4444'
                : pin.length > i ? '#6366f1' : '#475569',
              backgroundColor: success ? '#22c55e'
                : lockedUntil ? '#ef444440'
                : pin.length > i ? '#6366f1' : 'transparent',
              transform: pin.length > i ? 'scale(1.15)' : 'scale(1)',
            }}
          />
        ))}
      </div>

      {/* ── Keyboard hint ── */}
      {!lockedUntil && !success && (
        <p className='text-xs text-slate-600 mb-3'>
          ⌨️ Type on keyboard or tap below
        </p>
      )}

      {/* ── Error / lockout / success ── */}
      <div className='h-14 flex items-center justify-center mb-2'>
        {lockedUntil ? (
          <div className='px-5 py-3 bg-red-900/30
            border border-red-800/50 rounded-2xl text-center'>
            <p className='text-red-400 text-sm font-bold'>
              🔒 Too many incorrect attempts
            </p>
            <p className='text-red-300 text-xs mt-1'>
              Locked for{' '}
              <span className='font-bold font-mono text-red-200'>
                {formatCountdown(countdown)}
              </span>
            </p>
          </div>
        ) : success ? (
          <p className='text-green-400 font-bold text-sm'>
            Welcome back, {profile.name}!
          </p>
        ) : error ? (
          <div className='text-center'>
            <p className='text-red-400 text-sm font-medium'>{error}</p>
            {/* Attempt progress bar */}
            <div className='flex gap-1.5 mt-2 justify-center'>
              {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
                <div
                  key={i}
                  className='w-5 h-1.5 rounded-full transition-all'
                  style={{
                    backgroundColor: i < attemptsLeft
                      ? '#6366f1'
                      : '#ef444480',
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className='flex gap-1.5'>
            {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
              <div
                key={i}
                className='w-5 h-1.5 rounded-full'
                style={{
                  backgroundColor: i < attemptsLeft
                    ? '#6366f140'
                    : '#ef444480',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Number pad ── */}
      <div className='grid grid-cols-3 gap-3 mb-6'>
        {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((key, i) => {
          if (key === '') return <div key={i} />

          if (key === '⌫') {
            return (
              <button
                key={i}
                onClick={handleBackspace}
                disabled={!!lockedUntil || success}
                className='w-16 h-16 rounded-2xl bg-slate-800/80
                  hover:bg-slate-700 active:scale-95 text-white
                  text-xl font-bold transition-all flex items-center
                  justify-center disabled:opacity-30 border
                  border-slate-700/50'
              >
                ⌫
              </button>
            )
          }

          return (
            <button
              key={i}
              onClick={() => appendDigit(String(key))}
              disabled={!!lockedUntil || success}
              className='w-16 h-16 rounded-2xl bg-slate-800/80
                hover:bg-slate-700 active:scale-95
                active:bg-slate-600 text-white text-xl font-bold
                transition-all disabled:opacity-30 border
                border-slate-700/50'
            >
              {key}
            </button>
          )
        })}
      </div>

      {/* ── Enter button (manual submit for partial PIN) ── */}
      {!lockedUntil && !success && pin.length > 0 && pin.length < PIN_LENGTH && (
        <button
          onClick={() => submitPin(pin)}
          className='mb-4 px-8 py-2.5 bg-indigo-600
            hover:bg-indigo-500 text-white font-bold
            rounded-xl text-sm transition-colors'
        >
          Unlock ↵
        </button>
      )}

      {/* ── Actions ── */}
      <div className='flex flex-col items-center gap-2 mt-2'>
        {onCancel && (
          <button
            onClick={onCancel}
            className='text-sm text-slate-500 hover:text-slate-300
              transition-colors px-4 py-2'
          >
            ← Back to profiles
          </button>
        )}
        {!lockedUntil && (
          <button
            onClick={() => setShowReset(true)}
            className='text-xs text-slate-600 hover:text-indigo-400
              transition-colors'
          >
            Forgot PIN?
          </button>
        )}
      </div>

      {/* ── Reset modal ── */}
      {showReset && (
        <PINResetModal
          profile={profile}
          onClose={() => setShowReset(false)}
          onReset={() => {
            setShowReset(false)
            onUnlock(profile)
          }}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// PIN Reset Modal — security questions gate
// ─────────────────────────────────────────────────────────
function PINResetModal({ profile, onClose, onReset }) {
  // Steps: 'verify' → 'set' → 'done'
  const [step,       setStep]       = useState(
    profileHasSecurityQuestions(profile.id) ? 'verify' : 'no_questions'
  )
  const [questions,  setQuestions]  = useState(() =>
    getSecurityQuestions(profile.id)
  )
  const [answers,    setAnswers]    = useState(['', '', '', ''])
  const [verifyError, setVerifyError] = useState('')
  const [verifying,  setVerifying]  = useState(false)

  const [newPin,     setNewPin]     = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinError,   setPinError]   = useState('')
  const [done,       setDone]       = useState(false)

  function updateAnswer(i, val) {
    setAnswers(prev => {
      const next = [...prev]
      next[i] = val
      return next
    })
    setVerifyError('')
  }

  async function handleVerify() {
    // All 4 answers must be non-empty
    if (answers.some(a => !a.trim())) {
      setVerifyError('Please answer all 4 questions')
      return
    }
    setVerifying(true)
    const ok = await verifySecurityAnswers(profile.id, answers)
    setVerifying(false)
    if (ok) {
      setStep('set')
    } else {
      setVerifyError(
        'One or more answers are incorrect. Please try again.'
      )
    }
  }

  async function handleSetPin() {
    if (newPin.length !== PIN_LENGTH) {
      setPinError(`PIN must be exactly ${PIN_LENGTH} digits`)
      return
    }
    if (newPin !== confirmPin) {
      setPinError('PINs do not match')
      return
    }
    await resetProfilePIN(profile.id, newPin)
    setDone(true)
    setTimeout(onReset, 1400)
  }

  return (
    <div
      className='fixed inset-0 z-[10000] flex items-center
        justify-center px-4'
      style={{ backgroundColor: 'rgba(2,6,23,0.92)' }}
    >
      <div className='w-full max-w-md bg-slate-900
        border border-slate-700 rounded-2xl overflow-hidden
        shadow-2xl'>

        {/* Header */}
        <div className='px-6 pt-6 pb-4 border-b border-slate-800'>
          <div className='flex items-center gap-3'>
            <div className='text-2xl'>
              {step === 'verify' ? '🔐'
                : step === 'set' ? '🔑'
                : step === 'no_questions' ? '⚠️'
                : '✅'}
            </div>
            <div>
              <h2 className='text-base font-black text-white'>
                {step === 'verify'
                  ? 'Security Verification'
                  : step === 'set'
                    ? 'Set New PIN'
                    : step === 'no_questions'
                      ? 'No Security Questions Set'
                      : 'PIN Reset Successfully'
                }
              </h2>
              <p className='text-xs text-slate-400 mt-0.5'>
                {step === 'verify'
                  ? `Answer all 4 security questions for ${profile.name}`
                  : step === 'set'
                    ? `Choose a new ${PIN_LENGTH}-digit PIN`
                    : step === 'no_questions'
                      ? 'Security questions were never configured'
                      : 'You can now log in with your new PIN'
                }
              </p>
            </div>
          </div>

          {/* Step indicator */}
          {(step === 'verify' || step === 'set') && (
            <div className='flex gap-2 mt-4'>
              {['verify', 'set'].map((s, i) => (
                <div
                  key={s}
                  className='flex items-center gap-2'
                >
                  <div
                    className='w-6 h-6 rounded-full flex items-center
                      justify-center text-xs font-bold transition-all'
                    style={{
                      backgroundColor:
                        step === s ? '#6366f1'
                        : (step === 'set' && i === 0) ? '#22c55e'
                        : '#1e293b',
                      color: step === s || (step === 'set' && i === 0)
                        ? 'white' : '#64748b',
                    }}
                  >
                    {step === 'set' && i === 0 ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs ${
                    step === s ? 'text-white font-bold' : 'text-slate-500'
                  }`}>
                    {i === 0 ? 'Verify identity' : 'New PIN'}
                  </span>
                  {i === 0 && (
                    <div className='w-6 h-px bg-slate-700 mx-1' />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className='px-6 py-5 space-y-4 max-h-[60vh]
          overflow-y-auto'>

          {/* ── Step: verify ── */}
          {step === 'verify' && (
            <>
              <p className='text-xs text-slate-400'>
                These are the security questions you set up when
                you created your PIN. Answers are case-insensitive.
              </p>
              {questions.map((q, i) => (
                <div key={i} className='space-y-1.5'>
                  <label className='text-xs font-bold
                    text-slate-300 flex items-center gap-2'>
                    <span
                      className='w-5 h-5 rounded-full
                        bg-indigo-600/30 text-indigo-400 text-xs
                        flex items-center justify-center font-bold
                        flex-shrink-0'
                    >
                      {i + 1}
                    </span>
                    {q}
                  </label>
                  <input
                    type='text'
                    value={answers[i]}
                    onChange={e => updateAnswer(i, e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && i === 3) handleVerify()
                    }}
                    placeholder='Your answer...'
                    className='w-full bg-slate-800 border
                      border-slate-700 rounded-xl px-3 py-2.5
                      text-white text-sm placeholder-slate-600
                      focus:outline-none focus:border-indigo-500
                      transition-colors'
                    autoComplete='off'
                  />
                </div>
              ))}

              {verifyError && (
                <div className='flex items-start gap-2 p-3
                  bg-red-900/20 border border-red-800/40
                  rounded-xl'>
                  <span className='text-red-400 text-sm'>⚠️</span>
                  <p className='text-red-400 text-xs'>
                    {verifyError}
                  </p>
                </div>
              )}
            </>
          )}

          {/* ── Step: set new PIN ── */}
          {step === 'set' && (
            <>
              <div className='p-3 bg-green-900/20
                border border-green-800/40 rounded-xl'>
                <p className='text-green-400 text-xs font-medium'>
                  ✅ Identity verified successfully
                </p>
              </div>

              <div className='space-y-3'>
                <div>
                  <label className='text-xs text-slate-400
                    mb-1.5 block font-medium'>
                    New {PIN_LENGTH}-digit PIN
                  </label>
                  <input
                    type='password'
                    inputMode='numeric'
                    maxLength={PIN_LENGTH}
                    value={newPin}
                    onChange={e =>
                      setNewPin(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder={'•'.repeat(PIN_LENGTH)}
                    className='w-full bg-slate-800 border
                      border-slate-700 rounded-xl px-4 py-3
                      text-white text-center text-2xl
                      tracking-widest placeholder-slate-600
                      focus:outline-none focus:border-indigo-500
                      transition-colors'
                    autoFocus
                  />
                  {/* PIN strength dots */}
                  <div className='flex gap-1.5 mt-2 justify-center'>
                    {Array.from({ length: PIN_LENGTH }, (_, i) => (
                      <div
                        key={i}
                        className='h-1 flex-1 rounded-full
                          transition-all'
                        style={{
                          backgroundColor: i < newPin.length
                            ? '#6366f1' : '#1e293b',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className='text-xs text-slate-400
                    mb-1.5 block font-medium'>
                    Confirm PIN
                  </label>
                  <input
                    type='password'
                    inputMode='numeric'
                    maxLength={PIN_LENGTH}
                    value={confirmPin}
                    onChange={e =>
                      setConfirmPin(e.target.value.replace(/\D/g, ''))
                    }
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleSetPin()
                    }}
                    placeholder={'•'.repeat(PIN_LENGTH)}
                    className='w-full bg-slate-800 border
                      border-slate-700 rounded-xl px-4 py-3
                      text-white text-center text-2xl
                      tracking-widest placeholder-slate-600
                      focus:outline-none focus:border-indigo-500
                      transition-colors'
                  />
                  {/* Match indicator */}
                  {confirmPin.length > 0 && (
                    <p className={`text-xs mt-1.5 text-center ${
                      newPin === confirmPin
                        ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {newPin === confirmPin ? '✓ PINs match' : '✗ PINs do not match'}
                    </p>
                  )}
                </div>
              </div>

              {pinError && (
                <p className='text-red-400 text-sm text-center'>
                  {pinError}
                </p>
              )}
            </>
          )}

          {/* ── Step: no questions configured ── */}
          {step === 'no_questions' && (
            <div className='text-center py-4 space-y-3'>
              <p className='text-slate-400 text-sm leading-relaxed'>
                You did not set up security questions when you
                created your PIN, so identity verification is
                not possible.
              </p>
              <p className='text-slate-500 text-xs'>
                To reset your PIN, please contact the device owner
                or reinstall the app. To avoid this in future,
                go to <span className='text-indigo-400'>
                  Profiles → Security
                </span> and configure your security questions.
              </p>
            </div>
          )}

          {/* ── Done ── */}
          {done && (
            <div className='text-center py-6 space-y-2'>
              <div className='text-5xl mb-2'>✅</div>
              <p className='text-green-400 font-bold'>
                PIN reset successfully!
              </p>
              <p className='text-slate-400 text-sm'>
                Unlocking your profile...
              </p>
            </div>
          )}
        </div>

        {/* Footer buttons */}
        {!done && (
          <div className='px-6 pb-6 pt-2 flex gap-3
            border-t border-slate-800'>
            <button
              onClick={onClose}
              className='flex-1 py-3 bg-slate-800
                hover:bg-slate-700 text-slate-300
                rounded-xl font-bold text-sm transition-colors'
            >
              Cancel
            </button>

            {step === 'verify' && (
              <button
                onClick={handleVerify}
                disabled={verifying || answers.some(a => !a.trim())}
                className='flex-1 py-3 bg-indigo-600
                  hover:bg-indigo-500 text-white rounded-xl
                  font-bold text-sm transition-colors
                  disabled:opacity-40'
              >
                {verifying ? '⏳ Verifying...' : 'Verify →'}
              </button>
            )}

            {step === 'set' && (
              <button
                onClick={handleSetPin}
                disabled={
                  newPin.length !== PIN_LENGTH ||
                  newPin !== confirmPin
                }
                className='flex-1 py-3 bg-indigo-600
                  hover:bg-indigo-500 text-white rounded-xl
                  font-bold text-sm transition-colors
                  disabled:opacity-40'
              >
                Reset PIN ↵
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}