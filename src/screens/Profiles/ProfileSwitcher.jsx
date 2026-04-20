import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getProfiles,
  getActiveProfileId,
  setActiveProfileId,
  createProfile,
  updateProfile,
  deleteProfile,
} from '../../db/profiles.db'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

const PROFILE_ICONS = [
  '👤', '💼', '🏃', '📚', '🎯', '🌱',
  '💪', '🧘', '🎨', '🎵', '🍎', '✨',
]

const PROFILE_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#f59e0b', '#22c55e', '#14b8a6',
]

function ColorDot({ color, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-6 h-6 rounded-full transition-all
        ${selected
          ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-800 scale-110'
          : 'hover:scale-105'
        }`}
      style={{ backgroundColor: color }}
    />
  )
}

export default function ProfileSwitcher({ onClose }) {
  const { settings } = useAppStore()
  const accent       = getGlobalAccentColor(settings)

  const [profiles,       setProfiles]       = useState([])
  const [activeId,       setActiveId]       = useState('')
  const [showCreate,     setShowCreate]     = useState(false)
  const [editingId,      setEditingId]      = useState(null)
  const [deleteId,       setDeleteId]       = useState(null)

  // New/edit form state
  const [formName,  setFormName]  = useState('')
  const [formIcon,  setFormIcon]  = useState('✨')
  const [formColor, setFormColor] = useState('#6366f1')

  useEffect(() => {
    setProfiles(getProfiles())
    setActiveId(getActiveProfileId())
  }, [])

  function handleSwitch(profileId) {
    if (profileId === activeId) {
      onClose?.()
      return
    }
    setActiveProfileId(profileId)
    // Reload the page to reinitialize the DB
    window.location.reload()
  }

  function handleStartCreate() {
    setFormName('')
    setFormIcon('✨')
    setFormColor('#6366f1')
    setShowCreate(true)
    setEditingId(null)
  }

  function handleStartEdit(profile) {
    setFormName(profile.name)
    setFormIcon(profile.icon)
    setFormColor(profile.color)
    setEditingId(profile.id)
    setShowCreate(true)
  }

  function handleSave() {
    if (!formName.trim()) return

    if (editingId) {
      updateProfile(editingId, {
        name:  formName.trim(),
        icon:  formIcon,
        color: formColor,
      })
    } else {
      createProfile(formName.trim(), formIcon, formColor)
    }

    setProfiles(getProfiles())
    setShowCreate(false)
    setEditingId(null)
  }

  function handleDelete(id) {
    deleteProfile(id)
    setProfiles(getProfiles())
    setDeleteId(null)
  }

  return (
    <div className='fixed inset-0 z-50 flex items-center
      justify-center p-4'>

      {/* Backdrop */}
      <div
        className='absolute inset-0 bg-black/60
          backdrop-blur-sm'
        onClick={onClose}
      />

      {/* Panel */}
      <div className='relative bg-slate-900 border
        border-slate-700 rounded-2xl shadow-2xl
        w-full max-w-sm overflow-hidden'>

        {/* Header */}
        <div className='flex items-center justify-between
          px-5 py-4 border-b border-slate-800'>
          <p className='font-bold text-white'>
            Switch Profile
          </p>
          <button
            onClick={onClose}
            className='text-slate-500 hover:text-white
              transition-colors'
          >
            ✕
          </button>
        </div>

        {/* Profile list */}
        <div className='p-4 space-y-2 max-h-80
          overflow-y-auto'>
          {profiles.map(profile => (
            <div
              key={profile.id}
              className={`flex items-center gap-3 p-3
                rounded-xl transition-all cursor-pointer
                ${profile.id === activeId
                  ? 'ring-1'
                  : 'bg-slate-800 hover:bg-slate-700'
                }`}
              style={profile.id === activeId ? {
                backgroundColor: profile.color + '15',
                ringColor:       profile.color,
                borderColor:     profile.color + '50',
                border:          `1px solid ${profile.color}50`,
              } : {}}
              onClick={() => handleSwitch(profile.id)}
            >
              {/* Icon */}
              <div
                className='w-10 h-10 rounded-xl flex items-center
                  justify-center text-xl flex-shrink-0'
                style={{ backgroundColor: profile.color + '25' }}
              >
                {profile.icon}
              </div>

              {/* Name */}
              <div className='flex-1 min-w-0'>
                <p className='text-sm font-bold text-white
                  truncate'>
                  {profile.name}
                </p>
                {profile.id === activeId && (
                  <p className='text-xs mt-0.5'
                    style={{ color: profile.color }}>
                    Active profile
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className='flex items-center gap-1
                flex-shrink-0'
                onClick={e => e.stopPropagation()}
              >
                <button
                  onClick={() => handleStartEdit(profile)}
                  className='p-1.5 text-slate-500
                    hover:text-white transition-colors
                    rounded-lg hover:bg-slate-700'
                  title='Rename'
                >
                  ✏️
                </button>
                {profile.id !== 'default' && (
                  <button
                    onClick={() => setDeleteId(profile.id)}
                    className='p-1.5 text-slate-500
                      hover:text-red-400 transition-colors
                      rounded-lg hover:bg-slate-700'
                    title='Delete'
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Create / Edit form */}
        {showCreate && (
          <div className='px-4 pb-4 space-y-3 border-t
            border-slate-800 pt-4'>
            <p className='text-xs font-bold text-slate-400
              uppercase tracking-wide'>
              {editingId ? 'Edit Profile' : 'New Profile'}
            </p>

            {/* Name input */}
            <input
              type='text'
              value={formName}
              onChange={e => setFormName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSave()
                if (e.key === 'Escape') setShowCreate(false)
              }}
              placeholder='Profile name...'
              maxLength={30}
              autoFocus
              className='w-full bg-slate-800 border
                border-slate-700 rounded-xl px-3 py-2
                text-sm text-white placeholder-slate-500
                focus:outline-none focus:border-indigo-500'
            />

            {/* Icon picker */}
            <div className='flex flex-wrap gap-2'>
              {PROFILE_ICONS.map(icon => (
                <button
                  key={icon}
                  onClick={() => setFormIcon(icon)}
                  className={`w-9 h-9 rounded-xl text-lg
                    flex items-center justify-center
                    transition-all
                    ${formIcon === icon
                      ? 'bg-slate-600 ring-2 ring-indigo-500'
                      : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                >
                  {icon}
                </button>
              ))}
            </div>

            {/* Color picker */}
            <div className='flex gap-2 flex-wrap'>
              {PROFILE_COLORS.map(color => (
                <ColorDot
                  key={color}
                  color={color}
                  selected={formColor === color}
                  onClick={() => setFormColor(color)}
                />
              ))}
            </div>

            {/* Save / Cancel */}
            <div className='flex gap-2'>
              <button
                onClick={handleSave}
                disabled={!formName.trim()}
                className='flex-1 py-2 text-sm font-bold
                  text-white rounded-xl transition-colors
                  disabled:opacity-40'
                style={{ backgroundColor: accent }}
              >
                {editingId ? '💾 Save' : '✨ Create'}
              </button>
              <button
                onClick={() => setShowCreate(false)}
                className='px-4 py-2 text-sm bg-slate-800
                  hover:bg-slate-700 text-slate-300
                  rounded-xl transition-colors'
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Add profile button */}
        {!showCreate && (
          <div className='px-4 pb-4'>
            <button
              onClick={handleStartCreate}
              className='w-full py-3 bg-slate-800
                hover:bg-slate-700 text-slate-300
                text-sm font-medium rounded-xl
                transition-colors border border-dashed
                border-slate-600 hover:border-slate-500'
            >
              ➕ New Profile
            </button>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => handleDelete(deleteId)}
        title='Delete Profile'
        message='This will permanently delete this profile and all its habits and completions. This cannot be undone.'
        confirmLabel='Delete Profile'
        danger={true}
      />
    </div>
  )
}