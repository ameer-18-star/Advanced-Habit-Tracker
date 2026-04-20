import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAppStore } from '../../store/index'
import { getGlobalAccentColor } from '../../utils/habitColors'
import {
  getProfiles,
  getActiveProfileId,
} from '../../db/profiles.db'
import ProfileSwitcher from '../../screens/Profiles/ProfileSwitcher'
import XPBar from '../../screens/Gamification/XPBar'
import ThemeToggle from '../ui/ThemeToggle'

const NAV_ITEMS = [
  { path: '/',             icon: '📋', label: 'Tracker'      },
  { path: '/add-habit',    icon: '➕', label: 'Add Habit'    },
  { path: '/templates',    icon: '📦', label: 'Templates'    },
  { path: '/import',       icon: '⬆️', label: 'Import CSV'   },
  { path: '/archive',      icon: '🗄️', label: 'Archive'      },
  { path: '/productivity', icon: '🗓️', label: 'Productivity' },
  { path: '/statistics',   icon: '📊', label: 'Statistics'   },
  { path: '/tags',         icon: '🏷️', label: 'Tags'         },
  { path: '/timer',        icon: '⏱️', label: 'Timer'        },
  { path: '/profiles', icon: '👥', label: 'Profiles' },
  { path: '/weekly-review', icon: '📊', label: 'Weekly Review' },
  { path: '/settings',     icon: '⚙️', label: 'Settings'     },
]

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen, settings } = useAppStore()
  const accent = getGlobalAccentColor(settings)

  const [showProfiles, setShowProfiles] = useState(false)

  const profiles      = getProfiles()
  const activeId      = getActiveProfileId()
  const activeProfile = profiles.find(p => p.id === activeId)
    || profiles[0]

  return (
    <>
      <aside className={`fixed left-0 top-0 h-full bg-slate-900
        border-r border-slate-800 transition-all duration-300
        z-50 flex flex-col
        ${sidebarOpen ? 'w-56' : 'w-16'}`}>

        {/* Logo Row */}
        <div className='flex items-center justify-between
          p-4 border-b border-slate-800 min-h-[64px]'>
          {sidebarOpen && (
            <span
              className='font-bold text-base whitespace-nowrap'
              style={{ color: accent }}
            >
              Habit Tracker
            </span>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className='text-slate-400 hover:text-white
              p-1 rounded transition-colors ml-auto'>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {/* Profile switcher button */}
        <button
          onClick={() => setShowProfiles(true)}
          className='flex items-center gap-3 mx-2 mt-2
            px-3 py-2.5 rounded-xl transition-all
            hover:bg-slate-800 border border-transparent
            hover:border-slate-700'
          title='Switch profile'
        >
          <div
            className='w-7 h-7 rounded-lg flex items-center
              justify-center text-base flex-shrink-0'
            style={{
              backgroundColor: activeProfile.color + '25'
            }}
          >
            {activeProfile.icon}
          </div>
          {sidebarOpen && (
            <div className='flex-1 min-w-0 text-left'>
              <p className='text-xs font-bold text-white
                truncate'>
                {activeProfile.name}
              </p>
              <p className='text-xs text-slate-500'>
                Switch profile
              </p>
            </div>
          )}
        </button>

        {/* Navigation Links */}
        <nav className='flex-1 p-2 space-y-1 overflow-y-auto
          mt-1'>
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              style={({ isActive }) =>
                isActive ? { backgroundColor: accent } : {}
              }
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg
                transition-colors whitespace-nowrap overflow-hidden
                ${isActive
                  ? 'text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <span className='text-xl flex-shrink-0'>
                {item.icon}
              </span>
              {sidebarOpen && (
                <span className='font-medium text-sm'>
                  {item.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* XP Bar */}
<ThemeToggle collapsed={!sidebarOpen} />
        <div className='border-t border-slate-800'>
          <XPBar collapsed={!sidebarOpen} />
        </div>

        {sidebarOpen && (
          <div className='px-4 pb-3'>
            <p className='text-xs text-slate-600 text-center'>
              v1.0.0
            </p>
          </div>
        )}
      </aside>

      {/* Profile Switcher Modal */}
      {showProfiles && (
        <ProfileSwitcher
          onClose={() => setShowProfiles(false)}
        />
      )}
    </>
  )
}