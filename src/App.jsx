import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAppStore } from './store/index'
import { initDB } from './db/database'
import { seedTemplates } from './db/templates.db'
import Layout from './components/layout/Layout'
import TrackerScreen from './screens/Tracker/TrackerScreen'
import AddHabitScreen from './screens/AddHabit/AddHabitScreen'
import StatisticsScreen from './screens/Statistics/StatisticsScreen'
import TagsScreen from './screens/Tags/TagsScreen'
import TimerScreen from './screens/Timer/TimerScreen'
import SettingsScreen from './screens/Settings/SettingsScreen'
import ProductivityScreen from './screens/Productivity/ProductivityScreen'
import TemplatesScreen from './screens/Templates/TemplatesScreen'
import CSVImportScreen from './screens/Settings/CSVImportScreen'
import ArchiveScreen from './screens/Archive/ArchiveScreen'
import OnboardingScreen from './screens/Onboarding/OnboardingScreen'
import ProfilesScreen from './screens/Profiles/ProfilesScreen'
import LockScreen from './screens/Lock/LockScreen'
import ProfileLockScreen from './screens/Lock/ProfileLockScreen'
import { useAccentColor } from './hooks/useAccentColor'
import { hasEncryptionPassword } from './utils/encryption'
import {
  getActiveProfileId,
  getProfiles,
  profileHasPIN,
} from './db/profiles.db'
import { useAutoBackup } from './hooks/useAutoBackup'
import {
  startReminderChecker,
  stopReminderChecker,
} from './utils/reminderChecker'
import { saveSession, getSession, clearSession } from './db/profiles.db'
import { useBackupReminder } from './hooks/useBackupReminder'
import WeeklyReviewScreen from './screens/WeeklyReview/WeeklyReviewScreen'


function AppRoutes() {
  const settings         = useAppStore(s => s.settings)
  const isUnlocked       = useAppStore(s => s.isUnlocked)
  const setUnlocked      = useAppStore(s => s.setUnlocked)
  const activeProfileId  = useAppStore(s => s.activeProfileId)
  const storeSetProfile  = useAppStore(s => s.setActiveProfileId)
  const [profileLock,    setProfileLock]    = useState(null)
  const [profileChecked, setProfileChecked] = useState(false)

  useAccentColor()
  useBackupReminder()
  useAutoBackup()

  // On mount, check if active profile has a PIN
  useEffect(() => {
    function checkProfileLock() {
      const id       = activeProfileId || getActiveProfileId()
      if (!id) { setProfileChecked(true); return }
      const all      = getProfiles()
      const profile  = all.find(p => p.id === id)
      if (!profile) { setProfileChecked(true); return }
      const hasPIN   = profileHasPIN(id)
      if (hasPIN && profile.pinEnabled) {
        // Check if this tab already has a valid session (page refresh)
        const session = getSession()
        if (session && session.profileId === id) {
          // Valid session — skip PIN
        } else {
          // No session — show PIN lock
          setProfileLock(profile)
        }
      }
      setProfileChecked(true)
    }
    checkProfileLock()
  }, [])

  // Show encryption lock first
  if (settings.encryptionEnabled && hasEncryptionPassword() && !isUnlocked) {
    return <LockScreen onUnlock={() => setUnlocked(true)} />
  }

  // Then check profile lock on app launch
  if (!profileChecked) return null

  if (profileLock) {
    return (
      <ProfileLockScreen
        profile={profileLock}
        onUnlock={(profile) => {
          saveSession(profile.id)
          setProfileLock(null)
        }}
        onCancel={null}
      />
    )
  }

  // Show onboarding on first launch
  if (!settings.onboardingComplete) {
    return <OnboardingScreen />
  }

  return (
    <Layout>
      <Routes>
        <Route path='/'               element={<TrackerScreen />} />
        <Route path='/add-habit'      element={<AddHabitScreen />} />
        <Route path='/edit-habit/:id' element={<AddHabitScreen />} />
        <Route path='/statistics'     element={<StatisticsScreen />} />
        <Route path='/tags'           element={<TagsScreen />} />
        <Route path='/timer'          element={<TimerScreen />} />
        <Route path='/settings'       element={<SettingsScreen />} />
        <Route path='/productivity'   element={<ProductivityScreen />} />
        <Route path='/templates'      element={<TemplatesScreen />} />
        <Route path='/import'         element={<CSVImportScreen />} />
        <Route path='/archive'        element={<ArchiveScreen />} />
        <Route path='/profiles'       element={<ProfilesScreen />} />
        <Route path="/weekly-review" element={<WeeklyReviewScreen />} />
        <Route path="/weekly-review" element={<WeeklyReviewScreen />} />
        <Route path='*'               element={<Navigate to='/' replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  const theme = useAppStore(s => s.theme)

  useEffect(() => {
    initDB()
    seedTemplates()

    const { settings } = useAppStore.getState()
    if (settings.notificationsEnabled) {
      startReminderChecker()
    }

    return () => stopReminderChecker()
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
      root.classList.remove('light')
    } else {
      root.classList.remove('dark')
      root.classList.add('light')
    }
  }, [theme])

  return (
    <Router>
      <AppRoutes />
    </Router>
  )
}