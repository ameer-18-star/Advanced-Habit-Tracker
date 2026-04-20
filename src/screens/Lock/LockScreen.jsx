import { useState } from 'react'
import { useAppStore } from '../../store/index'
import { verifyPassword } from '../../utils/encryption'
import { getGlobalAccentColor } from '../../utils/habitColors'

export default function LockScreen({ onUnlock }) {
  const settings = useAppStore(s => s.settings)
  const accent   = getGlobalAccentColor(settings)

  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [shaking,  setShaking]  = useState(false)

  function triggerShake() {
    setShaking(true)
    setTimeout(() => setShaking(false), 500)
  }

  async function handleUnlock() {
    if (!password.trim() || loading) return
    setLoading(true)
    setError('')

    const ok = await verifyPassword(password)
    setLoading(false)

    if (ok) {
      onUnlock()
    } else {
      const next = attempts + 1
      setAttempts(next)
      setPassword('')
      triggerShake()
      setError(
        next >= 5
          ? `${next} failed attempts. Make sure you have the correct password.`
          : 'Incorrect password. Please try again.'
      )
    }
  }

  return (
    <div className='fixed inset-0 bg-slate-950 z-[9999]
      flex flex-col items-center justify-center
      px-6 py-10 overflow-hidden'>

      {/* Background decoration — matches OnboardingScreen */}
      <div className='absolute inset-0 overflow-hidden
        pointer-events-none'>
        <div className='absolute -top-40 -right-40 w-96 h-96
          bg-indigo-900/20 rounded-full blur-3xl' />
        <div className='absolute -bottom-40 -left-40 w-96 h-96
          bg-violet-900/20 rounded-full blur-3xl' />
      </div>

      {/* Card */}
      <div className={`relative w-full max-w-sm space-y-8
        transition-transform duration-100
        ${shaking ? 'translate-x-2' : 'translate-x-0'}`}>

        {/* Icon + Title */}
        <div className='text-center space-y-4'>
          <div className='w-20 h-20 rounded-2xl bg-slate-900
            border border-slate-800 flex items-center
            justify-center text-4xl mx-auto shadow-xl'>
            🔒
          </div>
          <div>
            <h1 className='text-2xl font-black text-white'>
              Habit Tracker
            </h1>
            <p className='text-slate-400 text-sm mt-1'>
              Enter your password to unlock
            </p>
          </div>
        </div>

        {/* Input + button */}
        <div className='space-y-3'>

          {/* Password field — matches Input.jsx pattern */}
          <div className='relative'>
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => {
                setPassword(e.target.value)
                setError('')
              }}
              onKeyDown={e => e.key === 'Enter' && handleUnlock()}
              placeholder='Enter your password...'
              autoFocus
              className={`w-full bg-slate-800 border rounded-lg
                px-3 py-2 pr-10 text-slate-100
                placeholder-slate-500 focus:outline-none
                focus:ring-1 transition-colors
                ${error
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500'
                }`}
            />
            {/* Show/hide toggle */}
            <button
              onClick={() => setShowPass(p => !p)}
              className='absolute right-3 top-1/2 -translate-y-1/2
                text-slate-500 hover:text-slate-300
                transition-colors text-base leading-none'
              tabIndex={-1}
            >
              {showPass ? '🙈' : '👁️'}
            </button>
          </div>

          {/* Error message — matches Input.jsx error style */}
          {error && (
            <p className='text-xs text-red-400 flex items-center gap-1'>
              ⚠️ {error}
            </p>
          )}

          {/* Unlock button — matches Button.jsx primary */}
          <button
            onClick={handleUnlock}
            disabled={!password.trim() || loading}
            className='w-full py-4 font-bold text-white
              rounded-2xl transition-colors text-base
              disabled:opacity-40 disabled:cursor-not-allowed'
            style={{ backgroundColor: accent }}
          >
            {loading ? '🔓 Unlocking...' : '🔓 Unlock'}
          </button>
        </div>

        {/* Failed attempts counter */}
        {attempts > 0 && (
          <p className='text-center text-xs text-slate-600'>
            {attempts} failed {attempts === 1 ? 'attempt' : 'attempts'}
          </p>
        )}

        <p className='text-center text-xs text-slate-700'>
          🔐 Your data is protected
        </p>
      </div>
    </div>
  )
}