import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  signInWithGoogle,
  signOut,
  isSignedIn,
  uploadToDrive,
  downloadFromDrive,
  getLastBackupTime,
} from '../../utils/googleDrive'
import {
  exportBackup,
  importBackup,
  getCurrentData,
  applyMergedBackup,
} from '../../db/backup.db'
import { analyzeConflicts, applyResolutions } from '../../utils/conflictResolver'
import ConflictDrawer from './ConflictDrawer'
import { format } from 'date-fns'

// Get your Google Client ID from:
// https://console.cloud.google.com/
// Create a project → APIs & Services →
// Credentials → Create OAuth 2.0 Client ID
// Application type: Web application
// Authorized JS origins: http://localhost:5173
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

export default function GoogleDriveBackup() {
  const { settings, updateSettings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [signedIn,      setSignedIn]      = useState(isSignedIn())
  const [lastBackup,    setLastBackup]    = useState(null)
  const [uploading,       setUploading]       = useState(false)
  const [downloading,     setDownloading]     = useState(false)
  const [signingIn,       setSigningIn]       = useState(false)
  const [conflictReport,  setConflictReport]  = useState(null)
  const [pendingBackup,   setPendingBackup]   = useState(null)
  const [showConflicts,   setShowConflicts]   = useState(false)

  useEffect(() => {
    if (signedIn) loadLastBackupTime()
  }, [signedIn])

  async function loadLastBackupTime() {
    const time = await getLastBackupTime()
    setLastBackup(time)
  }

  async function handleSignIn() {
    if (!GOOGLE_CLIENT_ID) {
      addToast({
        type:    'error',
        message: 'Google Client ID not configured. See Settings.',
        icon:    '❌',
      })
      return
    }
    setSigningIn(true)
    try {
      await signInWithGoogle(GOOGLE_CLIENT_ID)
      setSignedIn(true)
      addToast({
        type:    'success',
        message: 'Signed in to Google Drive!',
        icon:    '✅',
      })
    } catch (err) {
      console.error('Sign in error:', err)
      addToast({
        type:    'error',
        message: 'Sign in failed. Try again.',
        icon:    '❌',
      })
    } finally {
      setSigningIn(false)
    }
  }

  async function handleSignOut() {
    await signOut(GOOGLE_CLIENT_ID)
    setSignedIn(false)
    setLastBackup(null)
    addToast({
      type:    'info',
      message: 'Signed out of Google Drive',
      icon:    'ℹ️',
    })
  }

  async function handleUpload() {
    setUploading(true)
    try {
      const json = await exportBackup()
      await uploadToDrive(json)
      const now = new Date().toISOString()
      setLastBackup(now)
      updateSettings({ lastDriveBackup: now })
      addToast({
        type:    'success',
        message: '💾 Backup saved to Google Drive!',
        icon:    '✅',
      })
    } catch (err) {
      console.error('Upload error:', err)
      addToast({
        type:    'error',
        message: err.message || 'Upload failed. Try again.',
        icon:    '❌',
      })
    } finally {
      setUploading(false)
    }
  }

  async function handleDownload() {
    setDownloading(true)
    try {
      const json     = await downloadFromDrive()
      const backup   = JSON.parse(json)
      const currentData  = await getCurrentData()
      const incomingData = backup.data
      const report   = analyzeConflicts(currentData, incomingData)

      if (report.totalConflicts === 0) {
        await importBackup(json)
        addToast({
          type:     'success',
          message:  'Backup restored from Google Drive! Reload to see changes.',
          icon:     '✅',
          duration: 6000,
        })
      } else {
        setPendingBackup({ currentData, incomingData })
        setConflictReport(report)
        setShowConflicts(true)
      }
    } catch (err) {
      console.error('Download error:', err)
      addToast({
        type:    'error',
        message: err.message || 'Download failed. Try again.',
        icon:    '❌',
      })
    } finally {
      setDownloading(false)
    }
  }

  async function handleConflictConfirm(resolvedReport) {
    try {
      const merged = applyResolutions(
        pendingBackup.currentData,
        pendingBackup.incomingData,
        resolvedReport,
      )
      await applyMergedBackup(merged)
      setPendingBackup(null)
      setConflictReport(null)
      addToast({
        type:     'success',
        message:  'Merge complete! Reload to see your data.',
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

  function formatBackupTime(isoStr) {
    if (!isoStr) return 'Never'
    try {
      return format(new Date(isoStr), 'MMM d, yyyy — h:mm a')
    } catch {
      return 'Unknown'
    }
  }

  return (
    <div className='space-y-4'>

      {/* Header */}
      <div className='flex items-center gap-3'>
        <div
          className='w-10 h-10 rounded-xl flex items-center
            justify-center text-xl flex-shrink-0'
          style={{ backgroundColor: accent + '20' }}
        >
          ☁️
        </div>
        <div>
          <p className='font-bold text-white text-sm'>
            Google Drive Backup
          </p>
          <p className='text-xs text-slate-400 mt-0.5'>
            Save and restore your data to Google Drive
          </p>
        </div>
      </div>

      {/* Not configured warning */}
      {!GOOGLE_CLIENT_ID && (
        <div className='p-3 bg-amber-900/20 border
          border-amber-900/40 rounded-xl'>
          <p className='text-xs text-amber-400 font-bold mb-1'>
            ⚠️ Google Client ID Required
          </p>
          <p className='text-xs text-amber-500/80'>
            Add your Google OAuth Client ID to a
            {' '}<code className='bg-amber-900/30 px-1
            rounded'>.env</code>{' '}
            file as{' '}
            <code className='bg-amber-900/30 px-1 rounded'>
              VITE_GOOGLE_CLIENT_ID=your_client_id
            </code>
          </p>
          <p className='text-xs text-amber-500/80 mt-2'>
            Get one free at{' '}
            <span className='text-amber-300'>
              console.cloud.google.com
            </span>
            {' '}→ APIs & Services → Credentials →
            Create OAuth 2.0 Client ID
          </p>
        </div>
      )}

      {/* Sign in / out */}
      <div className='flex items-center justify-between
        p-3 bg-slate-800 rounded-xl'>
        <div className='flex items-center gap-3'>
          <div className={`w-8 h-8 rounded-full flex items-center
            justify-center text-sm flex-shrink-0
            ${signedIn
              ? 'bg-green-900/30'
              : 'bg-slate-700'
            }`}>
            {signedIn ? '✅' : '👤'}
          </div>
          <div>
            <p className='text-sm font-medium text-white'>
              {signedIn
                ? 'Connected to Google Drive'
                : 'Not connected'
              }
            </p>
            <p className='text-xs text-slate-400 mt-0.5'>
              {signedIn
                ? 'Your data can be backed up to Drive'
                : 'Sign in to enable cloud backup'
              }
            </p>
          </div>
        </div>

        {signedIn ? (
          <button
            onClick={handleSignOut}
            className='text-xs px-3 py-1.5 bg-slate-700
              hover:bg-slate-600 text-slate-300
              rounded-lg transition-colors flex-shrink-0'
          >
            Sign out
          </button>
        ) : (
          <button
            onClick={handleSignIn}
            disabled={signingIn || !GOOGLE_CLIENT_ID}
            className='text-xs px-3 py-1.5 text-white
              rounded-lg transition-colors flex-shrink-0
              disabled:opacity-40 font-bold'
            style={{ backgroundColor: accent }}
          >
            {signingIn ? '⏳ Signing in...' : '🔑 Sign in'}
          </button>
        )}
      </div>

      {/* Backup actions — only when signed in */}
      {signedIn && (
        <>
          {/* Last backup time */}
          <div className='flex items-center justify-between
            px-3 py-2 bg-slate-900/50 rounded-xl'>
            <span className='text-xs text-slate-400'>
              Last backup
            </span>
            <span className='text-xs font-medium text-white'>
              {formatBackupTime(
                lastBackup || settings.lastDriveBackup
              )}
            </span>
          </div>

          {/* Upload and Download buttons */}
          <div className='grid grid-cols-2 gap-3'>
            <button
              onClick={handleUpload}
              disabled={uploading}
              className='flex flex-col items-center gap-2
                p-4 rounded-xl border transition-all
                disabled:opacity-40'
              style={{
                backgroundColor: accent + '10',
                borderColor:     accent + '30',
              }}
            >
              <span className='text-2xl'>
                {uploading ? '⏳' : '☁️'}
              </span>
              <span
                className='text-sm font-bold'
                style={{ color: accent }}
              >
                {uploading ? 'Saving...' : 'Save to Drive'}
              </span>
              <span className='text-xs text-slate-500
                text-center'>
                Upload current data
              </span>
            </button>

            <button
              onClick={handleDownload}
              disabled={downloading}
              className='flex flex-col items-center gap-2
                p-4 rounded-xl border border-slate-700
                bg-slate-800 hover:bg-slate-700
                transition-all disabled:opacity-40'
            >
              <span className='text-2xl'>
                {downloading ? '⏳' : '📥'}
              </span>
              <span className='text-sm font-bold text-white'>
                {downloading
                  ? 'Restoring...'
                  : 'Restore from Drive'
                }
              </span>
              <span className='text-xs text-slate-500
                text-center'>
                Download saved backup
              </span>
            </button>
          </div>

          {/* Auto backup toggle */}
          <div className='flex items-center justify-between
            p-3 bg-slate-800 rounded-xl'>
            <div>
              <p className='text-sm font-medium text-white'>
                Auto Backup
              </p>
              <p className='text-xs text-slate-400 mt-0.5'>
                Automatically backup to Drive daily
              </p>
            </div>
            <button
              onClick={() => updateSettings({
                autoBackupEnabled: !settings.autoBackupEnabled
              })}
              className={`w-12 h-6 rounded-full transition-all
                relative flex-shrink-0`}
              style={{
                backgroundColor: settings.autoBackupEnabled
                  ? accent
                  : '#475569'
              }}
            >
              <div className={`w-5 h-5 bg-white rounded-full
                absolute top-0.5 transition-all shadow-sm
                ${settings.autoBackupEnabled
                  ? 'left-6'
                  : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </>
      )}
    {/* Conflict Resolution Drawer */}
      <ConflictDrawer
        isOpen={showConflicts}
        onClose={() => {
          setShowConflicts(false)
          setConflictReport(null)
          setPendingBackup(null)
        }}
        report={conflictReport}
        onConfirm={handleConflictConfirm}
      />
    </div>
  )
}