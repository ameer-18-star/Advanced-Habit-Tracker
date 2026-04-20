import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/index'
import {
  requestNotificationPermission,
  getNotificationPermission,
} from '../../utils/notifications'

const STEPS = [
  {
    id:       'welcome',
    emoji:    '👋',
    title:    'Welcome to Habit Tracker',
    subtitle: 'Build better habits, one day at a time',
    body:     'Track your daily habits, build streaks, and get insights into your progress. Everything is stored locally on your device — private and fast.',
    cta:      "Let's get started →",
    skip:     true,
  },
  {
    id:       'habits',
    emoji:    '✅',
    title:    'Track what matters to you',
    subtitle: 'Habits, tasks, and routines — all in one place',
    body:     'Create habits for anything — exercise, reading, meditation, work tasks. Organize them by section, set priorities, and track your progress every day.',
    cta:      'Got it, next →',
    skip:     true,
    features: [
      { icon: '📋', label: 'Three sections',    desc: 'Have to, Need to, Would do' },
      { icon: '🔥', label: 'Streaks',           desc: 'Build momentum day by day'  },
      { icon: '📊', label: 'Statistics',        desc: 'See patterns and insights'  },
      { icon: '⏱️', label: 'Built-in timer',    desc: 'Focus sessions and pomodoros' },
    ],
  },
  {
    id:       'notifications',
    emoji:    '🔔',
    title:    'Stay on track with reminders',
    subtitle: 'Never forget a habit again',
    body:     'Enable notifications to get reminders at the right time. Set per-habit reminder times and get streak protection alerts before your streak breaks.',
    cta:      'Enable notifications →',
    ctaSecondary: 'Skip for now',
    skip:     false,
  },
]

// Animated step indicator dots
function StepDots({ total, current }) {
  return (
    <div className='flex items-center gap-2'>
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300
            ${i === current
              ? 'w-6 h-2 bg-indigo-500'
              : i < current
                ? 'w-2 h-2 bg-indigo-700'
                : 'w-2 h-2 bg-slate-700'
            }`}
        />
      ))}
    </div>
  )
}

export default function OnboardingScreen() {
  const navigate    = useNavigate()
  const { updateSettings, addToast } = useAppStore()

  const [step,      setStep]      = useState(0)
  const [animating, setAnimating] = useState(false)
  const [direction, setDirection] = useState('forward')
  const [notifStatus, setNotifStatus] = useState(
    getNotificationPermission()
  )

  const current = STEPS[step]
  const isLast  = step === STEPS.length - 1

  function finish() {
    updateSettings({ onboardingComplete: true })
    navigate('/')
  }

  function goNext() {
    if (animating) return
    if (isLast) {
      finish()
      return
    }
    setDirection('forward')
    setAnimating(true)
    setTimeout(() => {
      setStep(s => s + 1)
      setAnimating(false)
    }, 200)
  }

  function goBack() {
    if (animating || step === 0) return
    setDirection('back')
    setAnimating(true)
    setTimeout(() => {
      setStep(s => s - 1)
      setAnimating(false)
    }, 200)
  }

  async function handleNotifications() {
    const result = await requestNotificationPermission()
    setNotifStatus(result)
    if (result === 'granted') {
      updateSettings({ notificationsEnabled: true })
      addToast({
        type:    'success',
        message: 'Notifications enabled!',
        icon:    '🔔',
      })
    }
    finish()
  }

  return (
    <div className='fixed inset-0 bg-slate-950 z-50
      flex flex-col items-center justify-center
      px-6 py-10 overflow-hidden'>

      {/* Background decoration */}
      <div className='absolute inset-0 overflow-hidden
        pointer-events-none'>
        <div className='absolute -top-40 -right-40
          w-96 h-96 bg-indigo-900/20 rounded-full blur-3xl' />
        <div className='absolute -bottom-40 -left-40
          w-96 h-96 bg-violet-900/20 rounded-full blur-3xl' />
      </div>

      {/* Card */}
      <div
        className={`relative w-full max-w-md
          transition-all duration-200
          ${animating
            ? direction === 'forward'
              ? 'opacity-0 translate-x-4'
              : 'opacity-0 -translate-x-4'
            : 'opacity-100 translate-x-0'
          }`}
      >

        {/* Step dots */}
        <div className='flex justify-center mb-8'>
          <StepDots total={STEPS.length} current={step} />
        </div>

        {/* Emoji */}
        <div className='text-center mb-6'>
          <div className='text-7xl mb-4 animate-bounce-slow'>
            {current.emoji}
          </div>
          <h1 className='text-2xl font-black text-white
            leading-tight mb-2'>
            {current.title}
          </h1>
          <p className='text-indigo-400 font-medium text-sm'>
            {current.subtitle}
          </p>
        </div>

        {/* Body text */}
        <p className='text-slate-400 text-sm text-center
          leading-relaxed mb-6'>
          {current.body}
        </p>

        {/* Feature grid — step 2 only */}
        {current.features && (
          <div className='grid grid-cols-2 gap-3 mb-6'>
            {current.features.map(f => (
              <div
                key={f.label}
                className='bg-slate-900 border
                  border-slate-800 rounded-xl p-3
                  flex items-start gap-3'
              >
                <span className='text-xl flex-shrink-0'>
                  {f.icon}
                </span>
                <div>
                  <p className='text-xs font-bold text-white'>
                    {f.label}
                  </p>
                  <p className='text-xs text-slate-500 mt-0.5'>
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Notification status — step 3 only */}
        {current.id === 'notifications' && (
          <div className={`mb-6 p-4 rounded-xl border
            text-center
            ${notifStatus === 'granted'
              ? 'bg-green-900/20 border-green-800/50'
              : 'bg-slate-900 border-slate-800'
            }`}>
            {notifStatus === 'granted' ? (
              <div>
                <p className='text-2xl mb-1'>✅</p>
                <p className='text-green-400 font-bold text-sm'>
                  Notifications enabled!
                </p>
                <p className='text-slate-500 text-xs mt-1'>
                  You are all set to receive habit reminders
                </p>
              </div>
            ) : notifStatus === 'denied' ? (
              <div>
                <p className='text-2xl mb-1'>🚫</p>
                <p className='text-red-400 font-bold text-sm'>
                  Notifications blocked
                </p>
                <p className='text-slate-500 text-xs mt-1'>
                  Enable them later in browser settings
                </p>
              </div>
            ) : (
              <div>
                <p className='text-2xl mb-1'>🔔</p>
                <p className='text-slate-300 font-bold text-sm'>
                  Not yet enabled
                </p>
                <p className='text-slate-500 text-xs mt-1'>
                  Click below to enable reminders
                </p>
              </div>
            )}
          </div>
        )}

        {/* CTA Buttons */}
        <div className='space-y-3'>
          {current.id === 'notifications' ? (
            <>
              {notifStatus !== 'granted' &&
               notifStatus !== 'denied' && (
                <button
                  onClick={handleNotifications}
                  className='w-full py-4 bg-indigo-600
                    hover:bg-indigo-500 text-white
                    font-bold rounded-2xl transition-colors
                    text-base'
                >
                  {current.cta}
                </button>
              )}
              <button
                onClick={finish}
                className={`w-full py-4 font-bold
                  rounded-2xl transition-colors text-base
                  ${notifStatus === 'granted'
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                  }`}
              >
                {notifStatus === 'granted'
                  ? "Let's go! →"
                  : current.ctaSecondary
                }
              </button>
            </>
          ) : (
            <button
              onClick={goNext}
              className='w-full py-4 bg-indigo-600
                hover:bg-indigo-500 text-white
                font-bold rounded-2xl transition-colors
                text-base'
            >
              {current.cta}
            </button>
          )}
        </div>

        {/* Back button */}
        {step > 0 && (
          <div className='flex justify-center mt-4'>
            <button
              onClick={goBack}
              className='text-slate-600 hover:text-slate-400
                text-sm transition-colors'
            >
              ← Back
            </button>
          </div>
        )}

        {/* Skip link — step 1 only */}
        {step === 0 && (
          <div className='flex justify-center mt-4'>
            <button
              onClick={finish}
              className='text-slate-600 hover:text-slate-400
                text-sm transition-colors'
            >
              Skip setup
            </button>
          </div>
        )}

      </div>
    </div>
  )
}