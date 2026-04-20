import { useState } from 'react'
import { useAppStore } from '../../store/index'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import {
  exportBackup,
  importBackup,
  getDBSummary,
  getCurrentData,
  applyMergedBackup,
} from '../../db/backup.db'
import { analyzeConflicts, applyResolutions } from '../../utils/conflictResolver'
import ConflictDrawer from './ConflictDrawer'
import { db, initDB } from '../../db/database'
import { seedTemplates } from '../../db/templates.db'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import {
  setEncryptionPassword,
  clearEncryptionPassword,
  hasEncryptionPassword,
  verifyPassword,
} from '../../utils/encryption'
import NotificationSettings from './NotificationSettings'
import CardThemePicker from './CardThemePicker'
import SectionColorPicker from './SectionColorPicker'
import AccentColorPicker from './AccentColorPicker'
import GoogleDriveBackup from './GoogleDriveBackup'
import { recordBackupDate } from '../../hooks/useBackupReminder'
import { exportCompletionsCSV, exportHabitsCSV } from '../../utils/csvExport'
import { getAllHabits } from '../../db/habits.db'

export default function SettingsScreen() {
  const { settings, updateSettings, addToast, setTheme, theme } = useAppStore()

  const [local,           setLocal]           = useState({ ...settings })
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [dbSummary,        setDbSummary]        = useState(null)
  const [conflictReport,   setConflictReport]   = useState(null)
  const [pendingBackupData, setPendingBackupData] = useState(null)
  const [showConflicts,    setShfowConflicts]    = useState(false)
  const [showEncryptionSection, setShowEncryptionSection] = useState(false)
  const [encNewPassword,        setEncNewPassword]        = useState('')
  const [encConfirmPassword,    setEncConfirmPassword]    = useState('')
  const [encCurrentPassword,    setEncCurrentPassword]    = useState('')
  const [encError,              setEncError]              = useState('')
  const [encSuccess,            setEncSuccess]            = useState('')
  const [encLoading,            setEncLoading]            = useState(false)
  const [showEncPasswords,      setShowEncPasswords]      = useState(false)

  function update(key, value) {
    setLocal(p => ({ ...p, [key]: value }))
  }

  function handleSave() {
    updateSettings(local)
    setTheme(local.theme)
    addToast({
      type:    'success',
      message: 'Settings saved!',
      icon:    '✅',
    })
  }

  async function loadSummary() {
    const s = await getDBSummary()
    setDbSummary(s)
  }

  async function handleExport() {
    try {
      const json = await exportBackup()
      if (window.electronAPI) {
        const result = await window.electronAPI.saveBackup(json)
        if (result.success) {
          recordBackupDate()
          addToast({
            type:    'success',
            message: 'Backup saved to file!',
            icon:    '💾',
          })
        }
      } else {
        const blob = new Blob([json], { type: 'application/json' })
        const url  = URL.createObjectURL(blob)
        const a    = document.createElement('a')
        a.href     = url
        a.download = `habit-tracker-backup-${
          new Date().toISOString().split('T')[0]
        }.json`
        a.click()
        URL.revokeObjectURL(url)
        recordBackupDate()
        addToast({
          type:    'success',
          message: 'Backup downloaded!',
          icon:    '💾',
        })
      }
    } catch (err) {
      addToast({
        type:    'error',
        message: 'Export failed. Try again.',
        icon:    '❌',
      })
    }
  }

  async function handleCSVExport() {
  try {
    const habits      = await getAllHabits()
    const completions = await db.completions.orderBy('scheduled_date').toArray()
    const count       = exportCompletionsCSV(completions, habits)
    addToast({ type: 'success', message: `📊 ${count} rows exported to CSV!`, icon: '📊' })
  } catch (err) {
    addToast({ type: 'error', message: 'CSV export failed.', icon: '❌' })
  }
}

  async function handleImport() {
    try {
      let json = null
      if (window.electronAPI) {
        const result = await window.electronAPI.loadBackup()
        if (!result.success) return
        json = result.data
      } else {
        json = await new Promise((resolve, reject) => {
          const input    = document.createElement('input')
          input.type     = 'file'
          input.accept   = '.json'
          input.onchange = e => {
            const file = e.target.files[0]
            if (!file) return reject('No file')
            const reader   = new FileReader()
            reader.onload  = () => resolve(reader.result)
            reader.onerror = reject
            reader.readAsText(file)
          }
          input.click()
        })
      }

      const backup = JSON.parse(json)
      if (backup.appName !== 'habit-tracker') {
        throw new Error('Invalid backup file')
      }

      const currentData  = await getCurrentData()
      const incomingData = backup.data
      const report       = analyzeConflicts(currentData, incomingData)

      if (report.totalConflicts === 0) {
        // No conflicts — restore directly
        await importBackup(json)
        addToast({
          type:     'success',
          message:  'Backup restored! Refresh the app to see your data.',
          icon:     '✅',
          duration: 6000,
        })
      } else {
        // Conflicts found — open merge UI
        setPendingBackupData({ currentData, incomingData })
        setConflictReport(report)
        setShowConflicts(true)
      }
    } catch (err) {
      addToast({
        type:    'error',
        message: 'Import failed — make sure the file is valid.',
        icon:    '❌',
      })
    }
  }

  async function handleClearAll() {
    await db.habits.clear()
    await db.completions.clear()
    await db.timer_sessions.clear()
    await initDB()
    await seedTemplates()
    addToast({
      type:    'success',
      message: 'All data cleared. Starting fresh!',
      icon:    '🗑️',
    })
    setDbSummary(null)
  }

  async function handleEnableEncryption() {
    setEncError('')
    setEncSuccess('')
    if (encNewPassword.length < 4) {
      setEncError('Password must be at least 4 characters.')
      return
    }
    if (encNewPassword !== encConfirmPassword) {
      setEncError('Passwords do not match.')
      return
    }
    setEncLoading(true)
    await setEncryptionPassword(encNewPassword)
    updateSettings({ encryptionEnabled: true })
    setEncLoading(false)
    setEncNewPassword('')
    setEncConfirmPassword('')
    setEncSuccess('Encryption enabled! App will lock on next launch.')
    addToast({ type: 'success', message: '🔒 Encryption enabled!', icon: '🔒' })
  }

  async function handleDisableEncryption() {
    setEncError('')
    setEncSuccess('')
    if (!encCurrentPassword) {
      setEncError('Enter your current password to disable encryption.')
      return
    }
    setEncLoading(true)
    const ok = await verifyPassword(encCurrentPassword)
    setEncLoading(false)
    if (!ok) {
      setEncError('Incorrect password.')
      return
    }
    clearEncryptionPassword()
    updateSettings({ encryptionEnabled: false })
    setEncCurrentPassword('')
    setEncSuccess('Encryption disabled.')
    addToast({ type: 'success', message: '🔓 Encryption disabled.', icon: '🔓' })
  }

  async function handleChangePassword() {
    setEncError('')
    setEncSuccess('')
    if (!encCurrentPassword) {
      setEncError('Enter your current password.')
      return
    }
    if (encNewPassword.length < 4) {
      setEncError('New password must be at least 4 characters.')
      return
    }
    if (encNewPassword !== encConfirmPassword) {
      setEncError('New passwords do not match.')
      return
    }
    setEncLoading(true)
    const ok = await verifyPassword(encCurrentPassword)
    if (!ok) {
      setEncLoading(false)
      setEncError('Current password is incorrect.')
      return
    }
    await setEncryptionPassword(encNewPassword)
    setEncLoading(false)
    setEncCurrentPassword('')
    setEncNewPassword('')
    setEncConfirmPassword('')
    setEncSuccess('Password changed successfully.')
    addToast({ type: 'success', message: '🔑 Password updated!', icon: '🔑' })
  }

  async function handleConflictConfirm(resolvedReport) {
    try {
      const merged = applyResolutions(
        pendingBackupData.currentData,
        pendingBackupData.incomingData,
        resolvedReport,
      )
      await applyMergedBackup(merged)
      setPendingBackupData(null)
      setConflictReport(null)
      addToast({
        type:     'success',
        message:  'Merge complete! Refresh the app to see your data.',
        icon:     '✅',
        duration: 6000,
      })
    } catch (err) {
      addToast({
        type:    'error',
        message: 'Merge failed. Your data was not changed.',
        icon:    '❌',
      })
    }
  }

  return (
    <div className='max-w-3xl mx-auto space-y-6 pb-10'>
      <h1 className='text-2xl font-bold text-white'>Settings</h1>

      {/* General */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white text-lg'>General</h2>
        <Input
          label='Display Name'
          value={local.displayName}
          onChange={e => update('displayName', e.target.value)}
          placeholder='Your name'
        />
        <div>
          <p className='label'>Theme</p>
          <div className='flex gap-2'>
            {['dark', 'light'].map(t => (
              <button
                key={t}
                onClick={() => {
                  update('theme', t)
                  setTheme(t)
                  updateSettings({ theme: t })
                }}
                className={`px-4 py-2 rounded-lg text-sm
                  font-medium capitalize transition-colors
                  ${local.theme === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
              >
                {t === 'dark' ? '🌙 Dark' : '☀️ Light'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Display Options */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white text-lg'>
          Display Options
        </h2>

        {/* Compact Mode */}
        <div className='flex items-center justify-between
          p-3 bg-slate-800 rounded-xl'>
          <div>
            <p className='text-sm font-medium text-white'>
              Compact Mode
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Smaller cards and tighter spacing on the
              Tracker screen
            </p>
          </div>
          <button
            onClick={() =>
              updateSettings({ compactMode: !settings.compactMode })
            }
            className={`w-12 h-6 rounded-full transition-all
              relative flex-shrink-0
              ${settings.compactMode
                ? 'bg-indigo-600'
                : 'bg-slate-600'
              }`}
            style={settings.compactMode
              ? { backgroundColor: 'var(--accent)' }
              : {}
            }
          >
            <div className={`w-5 h-5 bg-white rounded-full
              absolute top-0.5 transition-all shadow-sm
              ${settings.compactMode
                ? 'left-6'
                : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Card Theme */}
      <div className='card space-y-4'>
        <CardThemePicker />
      </div>

      {/* Section Colors */}
<div className='card space-y-4'>
  <SectionColorPicker />
</div>

      {/* Accent Color */}
      <div className='card space-y-4'>
        <AccentColorPicker />
      </div>


      {/* Timeline */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white text-lg'>
          Timeline Settings
        </h2>
        <p className='text-slate-400 text-sm'>
          Set your active hours for the 24-hour timeline bar
          on the Tracker screen.
        </p>
        <div className='grid grid-cols-2 gap-4'>
          <Input
            label='Day Start Time'
            type='time'
            value={local.dayStartTime}
            onChange={e => update('dayStartTime', e.target.value)}
          />
          <Input
            label='Day End Time'
            type='time'
            value={local.dayEndTime}
            onChange={e => update('dayEndTime', e.target.value)}
          />
        </div>
        <div className='flex items-center justify-between
          p-3 bg-slate-800 rounded-xl'>
          <div>
            <p className='text-sm font-medium text-white'>
              Show Labels on Timeline
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              Show habit icons on timeline blocks
            </p>
          </div>
          <button
            onClick={() =>
              update('timelineShowLabels', !local.timelineShowLabels)
            }
            className={`w-12 h-6 rounded-full transition-colors
              relative
              ${local.timelineShowLabels
                ? 'bg-indigo-600'
                : 'bg-slate-600'
              }`}
          >
            <div className={`absolute top-0.5 w-5 h-5
              rounded-full bg-white transition-transform shadow-sm
              ${local.timelineShowLabels
                ? 'translate-x-6'
                : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Notifications */}
      <div className='space-y-3'>
        <h2 className='font-bold text-white text-lg'>
          🔔 Notifications
        </h2>
        <NotificationSettings />
      </div>

      {/* Backup */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white text-lg'>
          Backup & Restore
        </h2>
        <p className='text-slate-400 text-sm'>
          Export all your habits, completions, and settings
          to a JSON file. Import it anytime to restore everything.
        </p>
        <div className='flex gap-3 flex-wrap'>
          <Button onClick={handleExport}>💾 Export Backup</Button>
          <Button variant='secondary' onClick={handleCSVExport}>📊 Export CSV</Button>
          <Button variant='secondary' onClick={handleImport}>
            📂 Import Backup
          </Button>
        </div>

        {/* Divider */}
        <div className='border-t border-slate-700 pt-4'>
          <GoogleDriveBackup />
        </div>
      </div>

      {/* Data Management */}
      <div className='card space-y-4'>
        <h2 className='font-bold text-white text-lg'>
          Data Management
        </h2>

        <button
          onClick={loadSummary}
          className='text-sm text-indigo-400
            hover:text-indigo-300 transition-colors'
        >
          📊 Show database summary
        </button>

        {dbSummary && (
          <div className='grid grid-cols-2 gap-3'>
            {Object.entries(dbSummary).map(([key, count]) => (
              <div key={key} className='bg-slate-800 rounded-xl p-3'>
                <p className='text-xl font-bold text-white'>
                  {count}
                </p>
                <p className='text-xs text-slate-400
                  capitalize mt-0.5'>
                  {key.replace('_', ' ')}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className='pt-2 border-t border-slate-800'>
          <p className='text-sm text-slate-400 mb-3'>
            Danger Zone — these actions cannot be undone
          </p>
          <div className='flex gap-3 flex-wrap'>
            <Button
              variant='secondary'
              onClick={() => {
                updateSettings({ onboardingComplete: false })
                addToast({
                  type:    'success',
                  message: 'Onboarding reset — reload to see it',
                  icon:    '👋',
                })
              }}
            >
              👋 Reset Onboarding
            </Button>
            <Button
              variant='danger'
              onClick={() => setShowClearConfirm(true)}
            >
              🗑️ Clear All Data
            </Button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <Button onClick={handleSave} className='w-full py-3 text-base'>
        💾 Save Settings
      </Button>

      {/* Clear All Confirm */}
      <ConfirmDialog
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={handleClearAll}
        title='Clear All Data'
        message='This will permanently delete ALL your habits, completions, and timer sessions. This cannot be undone. Are you absolutely sure?'
        confirmLabel='Yes, Clear Everything'
        danger={true}
      />

      {/* Conflict Resolution Drawer */}
      <ConflictDrawer
        isOpen={showConflicts}
        onClose={() => {
          setShowConflicts(false)
          setConflictReport(null)
          setPendingBackupData(null)
        }}
        report={conflictReport}
        onConfirm={handleConflictConfirm}
      />
    </div>
  )
}