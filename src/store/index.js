import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAppStore = create(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarOpen: true,
      activeModal: null,
      selectedDate: new Date().toISOString().split('T')[0],
      trackerView: 'today',
      historyPeriod: 'week',
      statsPeriod: 'month',
      activeTimer: null,
      timerType: 'stopwatch',

      setSidebarOpen: (val) => set({ sidebarOpen: val }),
      setActiveModal: (modal) => set({ activeModal: modal }),
      setTheme: (theme) => set({ theme }),
      setSelectedDate: (date) => set({ selectedDate: date }),
      setTrackerView: (view) => set({ trackerView: view }),
      setHistoryPeriod: (period) => set({ historyPeriod: period }),
      setStatsPeriod: (period) => set({ statsPeriod: period }),
      setActiveTimer: (timer) => set({ activeTimer: timer }),
      setTimerType: (type) => set({ timerType: type }),
      clearActiveTimer: () => set({ activeTimer: null }),

      settings: {
        onboardingComplete:  false,
        cardTheme:           'default',
        globalAccentColor:   'indigo',
        dashboardCollapsed:  false,
        compactMode:         false,
        displayName: 'My Habit Tracker',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        dayStartTime: '06:00',
        dayEndTime: '23:00',
        theme: 'dark',
        notificationsEnabled: true,
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
        autoBackupEnabled: false,
        autoBackupPath: '',
        timelineShowLabels: true,
        weekStartsOn: 'monday',
        // Missed habit alerts
        missedHabitsEnabled: true,
        missedHabitsTime:    '21:00',
        // Daily summary
        dailySummaryEnabled: true,
        dailySummaryTime:    '08:00',
        // Streak protection
        streakProtectionEnabled: true,
        streakProtectionTime:    '20:00',
        // Weekly review
        weeklyReviewEnabled: true,
        weeklyReviewDay:     'sunday',
        weeklyReviewTime:    '19:00',
// Encryption
encryptionEnabled: false,
sectionColors: {},
      },

      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial }
        })),

      toasts: [],

      addToast: (toast) =>
        set((state) => ({
          toasts: [...state.toasts, { id: Date.now(), ...toast }]
        })),

      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter(t => t.id !== id)
        })),

      // Background timer state
      bgTimer: null,
      setBgTimer: (t) => set({ bgTimer: t }),
      updateBgTimer: (fields) => set(s => ({
        bgTimer: s.bgTimer ? { ...s.bgTimer, ...fields } : null
      })),
      clearBgTimer: () => set({ bgTimer: null }),

// Lock state (never persisted — app always locks on relaunch)
isUnlocked: false,
setUnlocked: (val) => set({ isUnlocked: val }),

// Active profile (persisted)
activeProfileId: 'default',
setActiveProfileId: (id) => set({ activeProfileId: id }),
    }),
    {
      name: 'habit-tracker-store',
      partialize: (state) => ({
        theme:           state.theme,
        settings:        state.settings,
        activeTimer:     state.activeTimer,
        timerType:       state.timerType,
        bgTimer:         state.bgTimer,
        activeProfileId: state.activeProfileId,
      }),
    }
  )
)