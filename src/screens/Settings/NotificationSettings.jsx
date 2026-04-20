import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import {
  getNotificationPermission,
  requestNotificationPermission,
  fireNotification,
} from '../../utils/notifications'

function ToggleRow({
  label,
  desc,
  value,
  onChange,
  disabled = false,
}) {
  return (
    <div className='flex items-center justify-between
      p-3 bg-slate-800 rounded-xl'>
      <div className='flex-1 min-w-0 pr-4'>
        <p className='text-sm font-medium text-white'>
          {label}
        </p>
        {desc && (
          <p className='text-xs text-slate-400 mt-0.5'>
            {desc}
          </p>
        )}
      </div>
      <button
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
        className={`w-12 h-6 rounded-full transition-all
          relative flex-shrink-0
          ${value && !disabled
            ? 'bg-indigo-600'
            : 'bg-slate-600'
          }
          disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <div className={`w-5 h-5 bg-white rounded-full
          absolute top-0.5 transition-all shadow-sm
          ${value && !disabled ? 'left-6' : 'left-0.5'}`}
        />
      </button>
    </div>
  )
}

function TimeRow({ label, value, onChange, disabled = false }) {
  return (
    <div className='flex items-center justify-between
      px-3 py-2.5 bg-slate-800/50 rounded-xl'>
      <span className='text-xs text-slate-400'>{label}</span>
      <input
        type='time'
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        className='bg-slate-700 border border-slate-600
          rounded-lg px-2 py-1 text-xs text-white
          focus:outline-none focus:border-indigo-500
          disabled:opacity-40 disabled:cursor-not-allowed'
      />
    </div>
  )
}

export default function NotificationSettings() {
  const { settings, updateSettings } = useAppStore()
  const [permission, setPermission]  = useState(
    getNotificationPermission()
  )

  useEffect(() => {
    setPermission(getNotificationPermission())
  }, [])

  async function handleRequestPermission() {
    const result = await requestNotificationPermission()
    setPermission(result)
  }

  function handleTestNotification() {
    fireNotification({
      title: '🔔 Test Notification',
      body:  'Your habit reminders are working correctly!',
      tag:   'test',
    })
  }

  const isGranted  = permission === 'granted'
  const masterOn   = settings.notificationsEnabled && isGranted

  return (
    <div className='space-y-4'>

      {/* Permission status card */}
      <div className='card'>
        <div className='flex items-center justify-between
          flex-wrap gap-3'>
          <div className='flex items-center gap-3'>
            <div className={`w-10 h-10 rounded-xl
              flex items-center justify-center text-xl
              flex-shrink-0
              ${isGranted
                ? 'bg-green-900/30'
                : 'bg-amber-900/30'
              }`}>
              {isGranted ? '🔔' : '🔕'}
            </div>
            <div>
              <p className='font-bold text-white text-sm'>
                Browser Permission
              </p>
              <p className={`text-xs mt-0.5 font-medium
                ${isGranted
                  ? 'text-green-400'
                  : permission === 'denied'
                    ? 'text-red-400'
                    : 'text-amber-400'
                }`}>
                {isGranted
                  ? '✓ Granted'
                  : permission === 'denied'
                    ? '✗ Blocked — enable in browser settings'
                    : '⚠ Not yet granted'
                }
              </p>
            </div>
          </div>
          <div className='flex gap-2'>
            {!isGranted && permission !== 'denied' && (
              <button
                onClick={handleRequestPermission}
                className='px-3 py-2 bg-indigo-600
                  hover:bg-indigo-500 text-white
                  text-xs font-bold rounded-xl
                  transition-colors'
              >
                Enable
              </button>
            )}
            {isGranted && (
              <button
                onClick={handleTestNotification}
                className='px-3 py-2 bg-slate-800
                  hover:bg-slate-700 text-slate-300
                  text-xs font-medium rounded-xl
                  transition-colors'
              >
                🧪 Test
              </button>
            )}
          </div>
        </div>

        {permission === 'denied' && (
          <div className='mt-3 p-3 bg-red-900/20
            border border-red-900/30 rounded-xl'>
            <p className='text-xs text-red-400'>
              Go to browser Settings → Site Settings →
              Notifications → Allow for this site.
            </p>
          </div>
        )}
      </div>

      {/* Master toggle */}
      <div className='card space-y-3'>
        <ToggleRow
          label='Enable All Notifications'
          desc='Master switch for all habit notifications'
          value={settings.notificationsEnabled}
          onChange={v => updateSettings({
            notificationsEnabled: v
          })}
          disabled={!isGranted}
        />
      </div>

      {/* Smart Reminders */}
      <div className='card space-y-3'>
        <div className='flex items-center gap-2'>
          <span className='text-lg'>⏰</span>
          <p className='font-bold text-white text-sm'>
            Smart Reminders
          </p>
        </div>
        <p className='text-xs text-slate-400'>
          Per-habit reminders set in the Add/Edit Habit form.
          Fires at the scheduled time if not yet completed.
        </p>
        <ToggleRow
          label='Habit Reminders'
          desc="Fire at each habit's reminder time"
          value={masterOn}
          onChange={() => {}}
          disabled={true}
        />
      </div>

      {/* Missed Habit Alerts */}
      <div className='card space-y-3'>
        <div className='flex items-center gap-2'>
          <span className='text-lg'>⚠️</span>
          <p className='font-bold text-white text-sm'>
            Missed Habit Alerts
          </p>
        </div>
        <p className='text-xs text-slate-400'>
          End-of-day notification listing habits you
          have not yet completed.
        </p>
        <ToggleRow
          label='Missed Habits Alert'
          desc='Notify at end of day about uncompleted habits'
          value={settings.missedHabitsEnabled ?? true}
          onChange={v => updateSettings({
            missedHabitsEnabled: v
          })}
          disabled={!masterOn}
        />
        {(settings.missedHabitsEnabled ?? true) && (
          <TimeRow
            label='Alert time'
            value={settings.missedHabitsTime || '21:00'}
            onChange={v => updateSettings({
              missedHabitsTime: v
            })}
            disabled={!masterOn}
          />
        )}
      </div>

      {/* Daily Summary */}
      <div className='card space-y-3'>
        <div className='flex items-center gap-2'>
          <span className='text-lg'>🌅</span>
          <p className='font-bold text-white text-sm'>
            Daily Summary
          </p>
        </div>
        <p className='text-xs text-slate-400'>
          Morning briefing showing today's habits
          and your current streaks.
        </p>
        <ToggleRow
          label='Daily Summary'
          desc="Morning notification with today's agenda"
          value={settings.dailySummaryEnabled ?? true}
          onChange={v => updateSettings({
            dailySummaryEnabled: v
          })}
          disabled={!masterOn}
        />
        {(settings.dailySummaryEnabled ?? true) && (
          <TimeRow
            label='Summary time'
            value={settings.dailySummaryTime || '08:00'}
            onChange={v => updateSettings({
              dailySummaryTime: v
            })}
            disabled={!masterOn}
          />
        )}
      </div>

      {/* Streak Protection */}
      <div className='card space-y-3'>
        <div className='flex items-center gap-2'>
          <span className='text-lg'>🔥</span>
          <p className='font-bold text-white text-sm'>
            Streak Protection
          </p>
        </div>
        <p className='text-xs text-slate-400'>
          Warns you when a streak of 3+ days is at
          risk of breaking before end of day.
        </p>
        <ToggleRow
          label='Streak Protection Alert'
          desc='Fire when a streak habit is not yet done'
          value={settings.streakProtectionEnabled ?? true}
          onChange={v => updateSettings({
            streakProtectionEnabled: v
          })}
          disabled={!masterOn}
        />
        {(settings.streakProtectionEnabled ?? true) && (
          <TimeRow
            label='Alert time'
            value={settings.streakProtectionTime || '20:00'}
            onChange={v => updateSettings({
              streakProtectionTime: v
            })}
            disabled={!masterOn}
          />
        )}
      </div>

      {/* Weekly Review */}
      <div className='card space-y-3'>
        <div className='flex items-center gap-2'>
          <span className='text-lg'>📊</span>
          <p className='font-bold text-white text-sm'>
            Weekly Review
          </p>
        </div>
        <p className='text-xs text-slate-400'>
          Weekly summary with completions, best habit,
          and overall rate. Opens Statistics screen.
        </p>
        <ToggleRow
          label='Weekly Review'
          desc='Sunday evening weekly summary notification'
          value={settings.weeklyReviewEnabled ?? true}
          onChange={v => updateSettings({
            weeklyReviewEnabled: v
          })}
          disabled={!masterOn}
        />
        {(settings.weeklyReviewEnabled ?? true) && (
          <div className='space-y-2'>
            <TimeRow
              label='Review time'
              value={settings.weeklyReviewTime || '19:00'}
              onChange={v => updateSettings({
                weeklyReviewTime: v
              })}
              disabled={!masterOn}
            />
            <div className='flex items-center justify-between
              px-3 py-2.5 bg-slate-800/50 rounded-xl'>
              <span className='text-xs text-slate-400'>
                Review day
              </span>
              <select
                value={settings.weeklyReviewDay || 'sunday'}
                onChange={e => updateSettings({
                  weeklyReviewDay: e.target.value
                })}
                disabled={!masterOn}
                className='bg-slate-700 border border-slate-600
                  rounded-lg px-2 py-1 text-xs text-white
                  focus:outline-none focus:border-indigo-500
                  disabled:opacity-40'
              >
                {[
                  'monday', 'tuesday', 'wednesday',
                  'thursday', 'friday', 'saturday', 'sunday',
                ].map(d => (
                  <option key={d} value={d} className='capitalize'>
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

    </div>
  )
}