import SecurityQuestionsSetup from '../../components/ui/SecurityQuestionsSetup'
import { useState, useEffect, useRef } from 'react'
import {
  getProfiles,
  saveProfiles,
  createProfile,
  updateProfile,
  deleteProfile,
  getActiveProfileId,
  setActiveProfileId,
  saveProfilePIN,
  getProfilePINHash,
  profileHasPIN,
  removeProfilePIN,
  resetProfilePIN,
  clearLockout,
} from '../../db/profiles.db'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import ProfileLockScreen from '../Lock/ProfileLockScreen'

const PROFILE_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981',
  '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6',
]

const PROFILE_EMOJIS = [
  '👤','🧑','👩','👨','🧒','👧','🦊','🐼',
  '🦁','🐯','🦋','🌟','🔥','⚡','🎯','🎨',
]

function generateId() {
  return `profile_${Date.now()}_${Math.random()
    .toString(36).slice(2, 7)}`
}

export default function ProfilesScreen() {
  const { settings, addToast } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [profiles,       setProfiles]       = useState([])
  const [activeId,       setActiveId]       = useState(null)
  const [editingProfile, setEditingProfile] = useState(null)
  const [showEditor,     setShowEditor]     = useState(false)
  const [deleteTarget,   setDeleteTarget]   = useState(null)
  const [lockTarget,     setLockTarget]     = useState(null)
  const [loading,        setLoading]        = useState(true)

  useEffect(() => {
    loadProfiles()
  }, [])

  async function loadProfiles() {
    const all     = getProfiles()
    const current = getActiveProfileId()
    // Seed a default profile if none exist
    if (all.length === 0) {
      const def = {
        id:        'default',
        name:      settings.displayName || 'My Profile',
        emoji:     '👤',
        color:     '#6366f1',
        avatar:    null,
        pinEnabled: false,
        createdAt: new Date().toISOString(),
      }
      await saveProfile(def)
      await setActiveProfileId('default')
      setProfiles([def])
      setActiveId('default')
    } else {
      setProfiles(all)
      setActiveId(current || all[0]?.id)
    }
    setLoading(false)
  }

  async function handleSaveProfile(profile) {
    const profiles = getProfiles()
    const idx      = profiles.findIndex(p => p.id === profile.id)
    if (idx >= 0) {
      profiles[idx] = profile
    } else {
      profiles.push(profile)
    }
    saveProfiles(profiles)
    setShowEditor(false)
    setEditingProfile(null)
    await loadProfiles()
    addToast({
      type:    'success',
      message: `✅ ${profile.name} saved!`,
      icon:    '✅',
    })
  }

  async function handleDeleteProfile(id) {
    if (profiles.length === 1) {
      addToast({
        type:    'error',
        message: 'You must have at least one profile.',
        icon:    '❌',
      })
      return
    }
    deleteProfile(id) // also cleans up PIN internally
    if (activeId === id) {
      const remaining = profiles.filter(p => p.id !== id)
      setActiveProfileId(remaining[0]?.id)
    }
    setDeleteTarget(null)
    loadProfiles()
    addToast({
      type:    'success',
      message: 'Profile deleted.',
      icon:    '🗑️',
    })
  }

  async function handleSwitchProfile(profile) {
    const hasPIN = profileHasPIN(profile.id)
    if (hasPIN && profile.pinEnabled) {
      setLockTarget(profile)
    } else {
      await activateProfile(profile)
    }
  }

  async function activateProfile(profile) {
    setActiveProfileId(profile.id)
    setActiveId(profile.id)
    setLockTarget(null)
    addToast({
      type:    'success',
      message: `👤 Switched to ${profile.name}`,
      icon:    '👤',
    })
  }

  if (loading) {
    return (
      <div className='flex items-center justify-center py-20'>
        <p className='text-slate-400'>Loading profiles...</p>
      </div>
    )
  }

  return (
    <div className='max-w-3xl mx-auto space-y-6 pb-10'>

      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-white'>
            Profiles
          </h1>
          <p className='text-slate-400 text-sm mt-1'>
            Manage profiles and PIN protection
          </p>
        </div>
        <button
          onClick={() => {
            setEditingProfile(null)
            setShowEditor(true)
          }}
          className='px-4 py-2 rounded-xl text-white
            text-sm font-bold transition-colors'
          style={{ backgroundColor: accent }}
        >
          ＋ New Profile
        </button>
      </div>

      {/* Profile list */}
      <div className='space-y-3'>
        {profiles.map(profile => (
          <ProfileCard
            key={profile.id}
            profile={profile}
            isActive={profile.id === activeId}
            onEdit={() => {
              setEditingProfile(profile)
              setShowEditor(true)
            }}
            onDelete={() => setDeleteTarget(profile.id)}
            onSwitch={() => handleSwitchProfile(profile)}
            accent={accent}
          />
        ))}
      </div>

      {/* Profile editor */}
      {showEditor && (
        <ProfileEditor
          profile={editingProfile}
          onSave={handleSaveProfile}
          onClose={() => {
            setShowEditor(false)
            setEditingProfile(null)
          }}
          accent={accent}
        />
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => handleDeleteProfile(deleteTarget)}
        title='Delete Profile'
        message='Delete this profile? This cannot be undone.'
        confirmLabel='Delete'
        danger={true}
      />

      {/* PIN lock screen when switching */}
      {lockTarget && (
        <ProfileLockScreen
          profile={lockTarget}
          onUnlock={activateProfile}
          onCancel={() => setLockTarget(null)}
        />
      )}
    </div>
  )
}

// ─── Profile Card ──────────────────────────────────────────
function ProfileCard({
  profile, isActive, onEdit, onDelete, onSwitch, accent
}) {
  const [hasPIN, setHasPIN] = useState(false)

  useEffect(() => {
    setHasPIN(profileHasPIN(profile.id))
  }, [profile.id])

  return (
    <div
      className={`card flex items-center gap-4
        transition-all
        ${isActive
          ? 'border-indigo-500/50'
          : 'hover:border-slate-600'
        }`}
      style={isActive
        ? { borderColor: accent + '60' }
        : {}
      }
    >
      {/* Avatar */}
      <div className='flex-shrink-0'>
        {profile.avatar ? (
          <img
            src={profile.avatar}
            alt={profile.name}
            className='w-14 h-14 rounded-full
              object-cover border-2 border-slate-700'
          />
        ) : (
          <div
            className='w-14 h-14 rounded-full flex
              items-center justify-center text-2xl
              border-2 border-slate-700'
            style={{
              backgroundColor: profile.color || '#4f46e5'
            }}
          >
            {profile.emoji || '👤'}
          </div>
        )}
      </div>

      {/* Info */}
      <div className='flex-1 min-w-0'>
        <div className='flex items-center gap-2'>
          <p className='font-bold text-white truncate'>
            {profile.name}
          </p>
          {isActive && (
            <span
              className='text-xs px-2 py-0.5 rounded-full
                font-bold text-white'
              style={{ backgroundColor: accent }}
            >
              Active
            </span>
          )}
          {hasPIN && profile.pinEnabled && (
            <span className='text-xs text-slate-500'>
              🔒
            </span>
          )}
        </div>
        <p className='text-xs text-slate-500 mt-0.5'>
          {hasPIN && profile.pinEnabled
            ? 'PIN protected'
            : 'No PIN set'
          }
        </p>
      </div>

      {/* Actions */}
      <div className='flex items-center gap-2 flex-shrink-0'>
        {!isActive && (
          <button
            onClick={onSwitch}
            className='text-xs px-3 py-2 bg-slate-800
              hover:bg-slate-700 text-slate-300
              rounded-xl transition-colors font-bold'
          >
            Switch
          </button>
        )}
        <button
          onClick={onEdit}
          className='text-xs px-3 py-2 bg-slate-800
            hover:bg-slate-700 text-slate-300
            rounded-xl transition-colors'
        >
          ✏️ Edit
        </button>
        <button
          onClick={onDelete}
          className='text-xs px-3 py-2 bg-slate-800
            hover:bg-red-900/30 text-slate-500
            hover:text-red-400 rounded-xl transition-colors'
        >
          🗑️
        </button>
      </div>
    </div>
  )
}

// ─── Profile Editor ────────────────────────────────────────
function ProfileEditor({ profile, onSave, onClose, accent }) {
  const isNew = !profile

  const [name,       setName]       = useState(
    profile?.name  || ''
  )
  const [emoji,      setEmoji]      = useState(
    profile?.emoji || '👤'
  )
  const [color,      setColor]      = useState(
    profile?.color || '#6366f1'
  )
  const [avatar,     setAvatar]     = useState(
    profile?.avatar || null
  )
  const [pinEnabled, setPinEnabled] = useState(
    profile?.pinEnabled || false
  )
  const [pin,        setPin]        = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinError,   setPinError]   = useState('')
  const [currentPin, setCurrentPin] = useState('')
  const [showPinSection, setShowPinSection] = useState(false)
  const [tab,        setTab]        = useState('info')

  const fileInputRef = useRef(null)

  async function handleAvatarUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setAvatar(reader.result)
    reader.readAsDataURL(file)
  }

  async function handleSave() {
    if (!name.trim()) return

    // Handle PIN changes
    let finalPinEnabled = pinEnabled
    if (tab === 'security' && showPinSection) {
      if (pin) {
        if (pin.length !== 4) {
          setPinError('PIN must be exactly 4 digits')
          return
        }
        if (pin !== confirmPin) {
          setPinError('PINs do not match')
          return
        }
        // Verify current PIN if editing existing
        if (!isNew && profile.pinEnabled) {
          const ok = await verifyPINCheck(profile.id, currentPin)
          if (!ok) {
            setPinError('Current PIN is incorrect')
            return
          }
        }
        await saveProfilePIN(profile?.id || 'new', pin)
        finalPinEnabled = true
      } else if (!pinEnabled) {
        // Removing PIN
        if (profile?.id) {
          await deleteProfilePIN(profile.id)
        }
        finalPinEnabled = false
      }
    }

    const saved = {
      id:         profile?.id || generateId(),
      name:       name.trim(),
      emoji,
      color,
      avatar,
      pinEnabled: finalPinEnabled,
      createdAt:  profile?.createdAt || new Date().toISOString(),
      updatedAt:  new Date().toISOString(),
    }

    // If new profile with PIN, save pin now
    if (isNew && pin && pin.length === 4) {
      await saveProfilePIN(saved.id, pin)
      saved.pinEnabled = true
    }

    onSave(saved)
  }

  async function verifyPINCheck(profileId, pinVal) {
    const { verifyProfilePIN } = await import('../../db/profiles.db')
    return verifyProfilePIN(profileId, pinVal)
  }

  return (
    <div
      className='fixed inset-0 z-[9999] flex items-center
        justify-center px-4'
      style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}
    >
      <div className='w-full max-w-md bg-slate-900
        border border-slate-700 rounded-2xl
        overflow-hidden shadow-2xl'>

        {/* Modal header */}
        <div className='flex items-center justify-between
          px-5 py-4 border-b border-slate-800'>
          <h2 className='font-black text-white'>
            {isNew ? '➕ New Profile' : '✏️ Edit Profile'}
          </h2>
          <button
            onClick={onClose}
            className='text-slate-500 hover:text-white
              transition-colors'
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className='flex border-b border-slate-800'>
          {[
            { value: 'info',     label: '👤 Info'     },
            { value: 'security', label: '🔒 Security' },
          ].map(t => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`flex-1 py-3 text-sm font-bold
                transition-colors
                ${tab === t.value
                  ? 'text-white border-b-2'
                  : 'text-slate-500 hover:text-white'
                }`}
              style={tab === t.value
                ? { borderColor: accent }
                : {}
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className='p-5 space-y-4 max-h-[70vh]
          overflow-y-auto'>

          {/* Info Tab */}
          {tab === 'info' && (
            <>
              {/* Avatar upload */}
              <div className='flex flex-col items-center
                gap-3'>
                <div
                  className='relative cursor-pointer'
                  onClick={() => fileInputRef.current?.click()}
                >
                  {avatar ? (
                    <img
                      src={avatar}
                      alt='avatar'
                      className='w-20 h-20 rounded-full
                        object-cover border-4 border-slate-700
                        hover:border-indigo-500
                        transition-colors'
                    />
                  ) : (
                    <div
                      className='w-20 h-20 rounded-full
                        flex items-center justify-center
                        text-3xl border-4 border-slate-700
                        hover:border-indigo-500
                        transition-colors cursor-pointer'
                      style={{ backgroundColor: color }}
                    >
                      {emoji}
                    </div>
                  )}
                  <div
                    className='absolute bottom-0 right-0
                      w-7 h-7 rounded-full bg-slate-800
                      border-2 border-slate-700
                      flex items-center justify-center
                      text-sm'
                  >
                    📷
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={handleAvatarUpload}
                />
                {avatar && (
                  <button
                    onClick={() => setAvatar(null)}
                    className='text-xs text-slate-500
                      hover:text-red-400 transition-colors'
                  >
                    ✕ Remove photo
                  </button>
                )}
                <p className='text-xs text-slate-500'>
                  Tap to upload profile photo
                </p>
              </div>

              {/* Name */}
              <div>
                <label className='text-xs text-slate-400
                  mb-1 block'>
                  Profile Name
                </label>
                <input
                  type='text'
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder='e.g. Work, Personal, Fitness'
                  className='w-full bg-slate-800 border
                    border-slate-700 rounded-xl px-4 py-3
                    text-white placeholder-slate-600
                    focus:outline-none focus:border-indigo-500
                    transition-colors'
                />
              </div>

              {/* Emoji picker */}
              {!avatar && (
                <div>
                  <label className='text-xs text-slate-400
                    mb-2 block'>
                    Profile Emoji
                  </label>
                  <div className='grid grid-cols-8 gap-1.5'>
                    {PROFILE_EMOJIS.map(e => (
                      <button
                        key={e}
                        onClick={() => setEmoji(e)}
                        className={`w-9 h-9 rounded-xl text-xl
                          flex items-center justify-center
                          transition-all
                          ${emoji === e
                            ? 'scale-110 ring-2 ring-indigo-500'
                            : 'bg-slate-800 hover:bg-slate-700'
                          }`}
                        style={emoji === e
                          ? { backgroundColor: color + '30' }
                          : {}
                        }
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color picker */}
              <div>
                <label className='text-xs text-slate-400
                  mb-2 block'>
                  Profile Color
                </label>
                <div className='flex gap-2 flex-wrap'>
                  {PROFILE_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full
                        transition-all
                        ${color === c
                          ? 'scale-125 ring-2 ring-white'
                          : 'hover:scale-110'
                        }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Security Tab */}
          {tab === 'security' && (
            <div className='space-y-4'>

              {/* PIN toggle */}
              <div className='flex items-center justify-between
                p-4 bg-slate-800 rounded-xl'>
                <div>
                  <p className='text-sm font-bold text-white'>
                    PIN Protection
                  </p>
                  <p className='text-xs text-slate-400 mt-0.5'>
                    Require PIN when switching to this profile
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPinEnabled(p => !p)
                    setShowPinSection(s => !s)
                  }}
                  className={`w-12 h-6 rounded-full
                    transition-all relative
                    ${pinEnabled
                      ? 'bg-indigo-600'
                      : 'bg-slate-600'
                    }`}
                >
                  <div className={`w-5 h-5 bg-white
                    rounded-full absolute top-0.5
                    transition-all shadow-sm
                    ${pinEnabled
                      ? 'left-6'
                      : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {/* PIN input section */}
              {(pinEnabled || showPinSection) && (
                <div className='space-y-3 p-4
                  bg-slate-800/50 rounded-xl border
                  border-slate-700'>

                  {/* Current PIN (for existing profiles) */}
                  {!isNew && profile?.pinEnabled && (
                    <div>
                      <label className='text-xs
                        text-slate-400 mb-1 block'>
                        Current PIN
                      </label>
                      <input
                        type='password'
                        inputMode='numeric'
                        maxLength={4}
                        value={currentPin}
                        onChange={e => setCurrentPin(
                          e.target.value.replace(/\D/g, '')
                        )}
                        placeholder='••••'
                        className='w-full bg-slate-800 border
                          border-slate-700 rounded-xl px-4 py-3
                          text-white text-center text-xl
                          tracking-widest placeholder-slate-600
                          focus:outline-none
                          focus:border-indigo-500'
                      />
                    </div>
                  )}

                  <div>
                    <label className='text-xs text-slate-400
                      mb-1 block'>
                      {profile?.pinEnabled
                        ? 'New PIN'
                        : 'Set PIN (4 digits)'
                      }
                    </label>
                    <input
                      type='password'
                      inputMode='numeric'
                      maxLength={4}
                      value={pin}
                      onChange={e =>
                        setPin(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder='••••'
                      className='w-full bg-slate-800 border
                        border-slate-700 rounded-xl px-4 py-3
                        text-white text-center text-xl
                        tracking-widest placeholder-slate-600
                        focus:outline-none focus:border-indigo-500'
                    />
                  </div>

                  <div>
                    <label className='text-xs text-slate-400
                      mb-1 block'>
                      Confirm PIN
                    </label>
                    <input
                      type='password'
                      inputMode='numeric'
                      maxLength={4}
                      value={confirmPin}
                      onChange={e =>
                        setConfirmPin(
                          e.target.value.replace(/\D/g, '')
                        )
                      }
                      placeholder='••••'
                      className='w-full bg-slate-800 border
                        border-slate-700 rounded-xl px-4 py-3
                        text-white text-center text-xl
                        tracking-widest placeholder-slate-600
                        focus:outline-none focus:border-indigo-500'
                    />
                  </div>

                  {pinError && (
                    <p className='text-red-400 text-xs
                      text-center'>
                      {pinError}
                    </p>
                  )}

                  <p className='text-xs text-slate-500
                    text-center'>
                    5-digit PIN required each time you
                    switch to this profile
                  </p>
                </div>
              )}

              {/* Security Questions */}
              {profile?.id && (
                <SecurityQuestionsSetup profileId={profile.id} />
              )}

              {/* Remove PIN option */}
              {!isNew && profile?.pinEnabled && (
                <button
                  onClick={() => {
                    removeProfilePIN(profile.id)
                    setPinEnabled(false)
                    setShowPinSection(false)
                    setPin('')
                    setConfirmPin('')
                  }}
                  className='w-full py-2.5 bg-red-900/20
                    hover:bg-red-900/30 border
                    border-red-900/40 text-red-400
                    rounded-xl text-sm font-bold
                    transition-colors'
                >
                  🔓 Remove PIN
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className='px-5 py-4 border-t border-slate-800
          flex gap-3'>
          <button
            onClick={onClose}
            className='flex-1 py-3 bg-slate-800
              hover:bg-slate-700 text-slate-300
              rounded-xl font-bold text-sm
              transition-colors'
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className='flex-1 py-3 text-white rounded-xl
              font-bold text-sm transition-colors
              disabled:opacity-40'
            style={{ backgroundColor: accent }}
          >
            {isNew ? '✅ Create Profile' : '💾 Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}