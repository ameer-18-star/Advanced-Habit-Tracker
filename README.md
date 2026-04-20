# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

---

# 🌱 Habit Tracker

A powerful, privacy-first desktop habit tracking app built with **Electron + React**. All data stays on your device — no accounts, no cloud, no subscriptions.

![Habit Tracker](https://img.shields.io/badge/version-1.0.0-indigo)
![Electron](https://img.shields.io/badge/Electron-desktop-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 📸 Screenshots

> Tracker · Statistics · Productivity · Profiles

---

## ✨ Features

### 📋 Core Habit Tracking
- **Daily Tracker** — Yes/No, Numeric, and Checklist habit types
- **Drag & Drop** reordering within and across sections
- **3 Sections** — Have To Do / Need To Do / Would Do
- **Swipe gestures** — swipe right to complete, left to skip
- **Compact Mode** — tighter layout for power users
- **Bulk Edit** — move, archive, or delete multiple habits at once
- **Habit Dependencies** — lock a habit until a prerequisite is completed
- **Grace Days** — streak protection for occasional misses
- **Pause & Resume** — pause habits during travel or breaks
- **Quick Add** — floating button for fast habit creation

### 📅 Scheduling
- **Scheduled Time** — assign habits to specific times of day
- **Swimlane Timeline** — rich visual day view with colored lanes per habit, overlap handling, current-time needle, and anytime row
- **Time Group View** — group habits by Morning / Afternoon / Evening / Night
- **Duration tracking** — assign durations and see total load

### 📊 Statistics & Analytics
- **Overview** — completions, rate trends, section breakdown, top habits
- **Year Heatmap** — GitHub-style contribution grid
- **Report Card** — letter grade per habit
- **Best & Worst Days** — which days of the week you perform best
- **Time of Day Analysis** — when you complete habits most
- **Streak Calendar** — visualize streaks per habit
- **Correlation Chart** — which habits tend to be done together
- **Habit Score** — composite performance score
- **Ikigai Analysis** — purpose-tag breakdown (Love It / Good At It / World Needs / Paid For)
- **CSV Export** — download all your data
- **Custom Date Ranges** — filter any stat by any period

### 🧠 Productivity Suite
- **Yearly Calendar** — click any day to see what you did
- **Daily Journal** — write, track mood, search history
- **5 Whys Analyzer** — detect broken streaks and drill into root causes
- **Weekly Habit Review** — wizard to rate effort and reflect on each habit
- **Morning Routines / Evening Routines** — build step-by-step routine runners
- **Focus Mode** — full-screen timer overlay per habit, auto-completes on finish
- **Kaizen Micro-Win** — daily one-line win log, builds over time
- **Eat the Frog** — pin one habit as your #1 daily priority with a 🐸 badge
- **Rule of 3** — set 3 daily intentions before opening the tracker
- **Focus Brain Morning Checklist** — 4 science-backed micro-habits, disappears after noon
- **Kaizen Streak Reflection** — popup at 7/14/30/60/100 day milestones asking what made it work, saved to journal
- **Ikigai Purpose Tags** — tag each habit with its deeper why

### 🎮 Gamification
- **XP System** — earn XP for every completion
- **Level Progression** — level up as XP grows
- **Badges** — unlock achievement badges for streaks, totals, and milestones
- **Habit Chains** — visual last-7-days chain per habit
- **Daily Challenge** — randomly selected challenge habit each day
- **Weekly Leaderboard** — personal leaderboard by section

### 👥 Profiles
- **Multiple Profiles** — separate habit databases per profile
- **Profile Avatars** — upload a photo or pick an emoji + color
- **PIN Protection** — 4-digit PIN per profile with numpad lock screen
- **Lockout System** — escalating lockout after wrong attempts (30s → 60s → 120s)
- **PIN Reset** — forgot PIN flow to set a new one
- **Profile Switcher** — switch profiles from the sidebar

### 🔒 Security & Data
- **App Encryption** — optional password to lock the entire app on launch
- **Local-only** — all data stored in IndexedDB on your device
- **Backup & Restore** — export/import full JSON backup
- **Google Drive Backup** — optional cloud backup to your own Drive
- **Conflict Resolution** — smart merge UI when importing backups with conflicts
- **CSV Import** — import habits from a spreadsheet

### 🎨 Customization
- **Dark / Light Mode** — full theme support
- **Accent Colors** — 8 accent color presets
- **Card Themes** — multiple card style options
- **Compact Mode** — reduce card size for dense layouts
- **Timeline Hours** — manually set your day start/end time

### 🔔 Notifications (Electron)
- **Habit Reminders** — per-habit reminder times
- **Missed Habit Alerts** — evening nudge for incomplete habits
- **Daily Summary** — morning overview notification
- **Streak Protection** — alert before a streak is about to break
- **Weekly Review Reminder** — scheduled weekly prompt
- **Quiet Hours** — silence notifications during set hours

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | Electron |
| UI framework | React 18 |
| Routing | React Router v6 (HashRouter) |
| State management | Zustand + persist middleware |
| Local database | Dexie.js (IndexedDB) |
| Drag & drop | @dnd-kit/core + @dnd-kit/sortable |
| Charts | Recharts |
| Styling | Tailwind CSS |
| Icons | Emoji-native (no icon library dependency) |
| Build tool | Vite |
| Profiles storage | localStorage |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/habit-tracker.git
cd habit-tracker

# Install dependencies
npm install
```

### Running in development

```bash
# Web only (browser)
npm run dev

# Electron desktop app
npm run electron:dev
```

### Building for production

```bash
# Build web assets
npm run build

# Package Electron app
npm run electron:build
```

---

## 📁 Project Structure
```
habit-tracker/
│
├── electron/                          # Electron main process
│   ├── main.js                        # App window, tray, native notifications
│   └── preload.js                     # Secure bridge between renderer & Node
│
├── public/                            # Static assets served by Vite
│
├── src/
│   ├── App.jsx                        # Root — routing, theme, encryption & profile lock gate
│   ├── main.jsx                       # Electron/React entry point
│   ├── index.css                      # Global styles, dark/light mode overrides, animations
│   │
│   ├── store/                         # Global state
│   │   └── index.js                   # Zustand store — theme, settings, toasts, timers, profile
│   │
│   ├── db/                            # All local database logic (Dexie / localStorage)
│   │   ├── database.js                # Dexie schema, versioning & migrations
│   │   ├── habits.db.js               # Habit CRUD — create, update, delete, reorder, archive
│   │   ├── completions.db.js          # Daily completion logging and range queries
│   │   ├── journal.db.js              # Journal entries, 5 Whys, Kaizen reflections
│   │   ├── routines.db.js             # Morning & evening routine configs
│   │   ├── gamification.db.js         # XP, levels, badges, daily challenges
│   │   ├── profiles.db.js             # Profile management, PIN hashing & lockout
│   │   ├── eatTheFrog.db.js           # Daily #1 priority habit storage
│   │   ├── ruleOfThree.db.js          # Daily 3 intentions storage
│   │   ├── backup.db.js               # Full JSON export & import logic
│   │   ├── templates.db.js            # Built-in habit template seeding
│   │   ├── timer.db.js                # Timer session recording
│   │   ├── timerHistory.db.js         # Timer history queries
│   │   ├── pomodoro.db.js             # Pomodoro session tracking
│   │   └── categories.db.js           # Custom habit category management
│   │
│   ├── hooks/                         # Custom React hooks
│   │   ├── useAccentColor.js          # Applies global accent CSS variable
│   │   ├── useAutoBackup.js           # Triggers scheduled local backups
│   │   ├── useKeyboardShortcuts.js    # Global keyboard shortcut bindings
│   │   └── useSwipeGesture.js         # Touch swipe detection for habit cards
│   │
│   ├── utils/                         # Pure helper functions & constants
│   │   ├── constants.js               # SECTIONS, SECTION_COLORS, PRIORITY_COLORS, TIME_GROUPS
│   │   ├── habitColors.js             # Per-habit color resolver & global accent getter
│   │   ├── habitScore.js              # Composite habit performance score algorithm
│   │   ├── cardThemes.js              # Card style theme class maps
│   │   ├── graceDays.js               # Grace day streak protection logic
│   │   ├── timeGrouping.js            # Groups habits into Morning/Afternoon/Evening/Night
│   │   ├── streakDetector.js          # Detects broken streaks for 5 Whys & Kaizen
│   │   ├── conflictResolver.js        # Backup merge conflict detection & resolution
│   │   ├── encryption.js              # App-level password hashing & verification
│   │   ├── googleDrive.js             # Google Drive backup integration
│   │   ├── notifications.js           # Notification payload builders
│   │   ├── reminderChecker.js         # Background polling for habit reminders
│   │   ├── csvExport.js               # Completions → CSV formatter
│   │   ├── csvImport.js               # CSV → habit parser & validator
│   │   └── timerSounds.js             # Timer sound options & playback
│   │
│   ├── components/                    # Shared reusable components
│   │   ├── layout/                    # App shell
│   │   │   ├── Layout.jsx             # Main content wrapper with sidebar
│   │   │   └── Sidebar.jsx            # Navigation sidebar with XP bar & profile
│   │   └── ui/                        # Generic UI primitives
│   │       ├── Button.jsx             # Primary / secondary / danger button
│   │       ├── Input.jsx              # Labeled text input
│   │       ├── Select.jsx             # Dropdown select
│   │       ├── Modal.jsx              # Centered modal overlay
│   │       ├── Drawer.jsx             # Side drawer panel
│   │       ├── Toast.jsx              # Toast notification renderer
│   │       ├── ConfirmDialog.jsx      # Destructive action confirmation
│   │       ├── ColorPicker.jsx        # Habit accent color picker
│   │       ├── IkigaiPicker.jsx       # Ikigai purpose tag selector
│   │       ├── DateRangePicker.jsx    # From/to date range input
│   │       ├── CompletionAnimation.jsx# Confetti burst on habit complete
│   │       ├── BackgroundTimerBanner.jsx # Persistent timer banner
│   │       ├── NotificationPermissionBanner.jsx # Request notification access
│   │       ├── KeyboardShortcutsHelp.jsx # Shortcut reference overlay
│   │       └── ShortcutHint.jsx       # Inline keyboard shortcut badge
│   │
│   ├── data/                          # Static seed data
│   │   └── builtinTemplates.js        # 30+ built-in habit templates by category
│   │
│   └── screens/                       # Feature screens
│       │
│       ├── Tracker/                   # Main daily habit tracker
│       │   ├── TrackerScreen.jsx      # Root — loads habits, completions, DnD context
│       │   ├── DraggableHabitCard.jsx # Full habit card — complete, skip, timer, focus, frog badge
│       │   ├── SectionContainer.jsx   # Droppable section column (Have/Need/Would)
│       │   ├── TimeGroupContainer.jsx # Droppable time-of-day group column
│       │   ├── TimelineBar.jsx        # Swimlane schedule — colored lanes, overlap, anytime row
│       │   ├── DailyNote.jsx          # Per-day free-text note
│       │   ├── DashboardWidget.jsx    # Collapsible stats summary card
│       │   ├── SearchFilterBar.jsx    # Live search + section/priority/status filters
│       │   ├── DateNavigator.jsx      # Previous/next day date picker
│       │   ├── ProgressRing.jsx       # Circular completion progress ring
│       │   ├── BulkEditBar.jsx        # Floating bulk action toolbar
│       │   ├── QuickAddButton.jsx     # Floating ➕ button with inline quick-add
│       │   ├── EatTheFrogCard.jsx     # Daily #1 priority picker & display
│       │   ├── RuleOfThreeCard.jsx    # 3 daily intentions input card
│       │   ├── FocusBrainChecklist.jsx# Morning 4-item brain priming checklist
│       │   ├── KaizenReflection.jsx   # Milestone streak reflection popup
│       │   ├── HabitDetailDrawer.jsx  # Full habit stats & history side drawer
│       │   ├── HabitTimerWidget.jsx   # Inline countdown/stopwatch per habit
│       │   ├── ChecklistWidget.jsx    # Sub-task checklist evaluation widget
│       │   ├── PauseModal.jsx         # Pause habit with resume date
│       │   ├── DependencyPicker.jsx   # Set habit unlock dependency
│       │   ├── GraceDaysBadge.jsx     # Grace days remaining badge
│       │   ├── GraceDaysPicker.jsx    # Grace days configuration picker
│       │   └── HistoryViews/          # Habit history panel tabs
│       │       ├── HistoryPanel.jsx   # Tab switcher for history views
│       │       ├── WeekGrid.jsx       # 7-day grid completion view
│       │       ├── MonthCalendar.jsx  # Month calendar completion view
│       │       └── StreakView.jsx     # Per-habit streak history view
│       │
│       ├── AddHabit/                  # Habit creation & editing
│       │   ├── AddHabitScreen.jsx     # Form root — validates & saves habit
│       │   ├── GeneralInfoForm.jsx    # Name, icon, section, color, tags
│       │   ├── TaskTypeSelector.jsx   # Daily / weekly / one-time type picker
│       │   ├── FrequencyForm.jsx      # Days of week, interval, custom schedule
│       │   ├── EvaluationForm.jsx     # Yes/No, numeric target, checklist items
│       │   └── GoalsForm.jsx          # Weekly & monthly goal targets
│       │
│       ├── Statistics/                # Analytics & insights
│       │   ├── StatisticsScreen.jsx   # Tab shell — period selector, all stat tabs
│       │   ├── YearHeatmap.jsx        # GitHub-style yearly contribution heatmap
│       │   ├── ReportCard.jsx         # Letter grade per habit
│       │   ├── BestWorstDays.jsx      # Day-of-week performance breakdown
│       │   ├── TimeOfDayAnalysis.jsx  # Completion patterns by hour
│       │   ├── StreakCalendar.jsx     # Per-habit streak calendar view
│       │   ├── CorrelationChart.jsx   # Habit co-completion correlation matrix
│       │   ├── HabitScore.jsx         # Composite performance score per habit
│       │   ├── IkigaiStats.jsx        # Purpose tag breakdown & completion rates
│       │   └── CSVExport.jsx          # Export completions to CSV download
│       │
│       ├── Productivity/              # Productivity frameworks & journaling
│       │   ├── ProductivityScreen.jsx # Tab shell — Calendar / Journal / Review / Routines
│       │   ├── DailyJournal.jsx       # Write, mood, history & search journal entries
│       │   ├── FiveWhysAnalyzer.jsx   # Broken streak root cause 5-step analyzer
│       │   ├── HabitReviewMode.jsx    # Weekly review wizard — rate effort per habit
│       │   ├── KaizenMicroWin.jsx     # Daily one-line micro-win log
│       │   ├── FocusMode.jsx          # Full-screen habit timer overlay
│       │   └── RoutineRunner.jsx      # Step-by-step morning/evening routine runner
│       │
│       ├── Gamification/              # XP, badges & challenges
│       │   ├── XPBar.jsx              # XP progress bar shown in sidebar
│       │   ├── BadgesScreen.jsx       # Badge collection & unlock progress
│       │   ├── DailyChallengeCard.jsx # Random daily challenge habit card
│       │   ├── HabitChain.jsx         # Last-7-days visual chain dots
│       │   └── WeeklyLeaderboard.jsx  # Personal weekly XP leaderboard
│       │
│       ├── Profiles/                  # Multi-profile management
│       │   ├── ProfilesScreen.jsx     # Profile list, editor, avatar upload, PIN setup
│       │   └── ProfileSwitcher.jsx    # Compact switcher used in sidebar
│       │
│       ├── Lock/                      # Authentication screens
│       │   ├── LockScreen.jsx         # App-level encryption password gate
│       │   └── ProfileLockScreen.jsx  # Profile PIN numpad with lockout & reset
│       │
│       ├── Settings/                  # App configuration
│       │   ├── SettingsScreen.jsx     # General, display, timeline, backup, encryption
│       │   ├── NotificationSettings.jsx # Per-type notification toggles & times
│       │   ├── AccentColorPicker.jsx  # Global accent color selector
│       │   ├── CardThemePicker.jsx    # Card visual theme selector
│       │   ├── GoogleDriveBackup.jsx  # Connect & sync to Google Drive
│       │   ├── ConflictDrawer.jsx     # Side drawer for backup merge conflicts
│       │   └── CSVImportScreen.jsx    # Import habits from CSV file
│       │
│       ├── Timer/                     # Standalone timer
│       │   ├── TimerScreen.jsx        # Pomodoro / stopwatch / countdown root
│       │   ├── PomodoroTracker.jsx    # Pomodoro session tracker
│       │   ├── CustomIntervals.jsx    # Custom work/break interval builder
│       │   ├── TimerHistory.jsx       # Past session history
│       │   └── SoundPicker.jsx        # Timer completion sound selector
│       │
│       ├── Archive/
│       │   └── ArchiveScreen.jsx      # View, restore, or permanently delete archived habits
│       │
│       ├── Tags/
│       │   └── TagsScreen.jsx         # Create & manage habit tags, view tagged habits
│       │
│       ├── Templates/
│       │   └── TemplatesScreen.jsx    # Browse & install built-in habit templates
│       │
│       └── Onboarding/
│           └── OnboardingScreen.jsx   # First-launch setup — name, theme, first habits
│
├── index.html                         # Vite HTML entry point
├── vite.config.js                     # Vite + React plugin config
├── tailwind.config.js                 # Tailwind dark mode & content paths
├── postcss.config.js                  # PostCSS config for Tailwind
├── eslint.config.js                   # ESLint rules
└── package.json                       # Dependencies & npm scripts
```


---

## 🗄 Database Schema

All data is stored locally in **IndexedDB** via Dexie.js. The database uses versioned migrations and contains these tables:

| Table | Description |
|-------|-------------|
| `habits` | All habit definitions |
| `completions` | Daily completion records |
| `timer_sessions` | Timer usage history |
| `settings` | App settings, journal entries, routines, PIN data |
| `categories` | Custom habit categories |
| `tags` | Tag definitions |
| `habit_tags` | Habit ↔ tag relationships |
| `notes` | Daily notes |

Profiles each get their **own separate IndexedDB instance** (`HabitTrackerDB-{profileId}`), so data is fully isolated between profiles.

---

## 🌸 Productivity Frameworks Built In

| Feature | Framework |
|---------|-----------|
| Eat the Frog | Brian Tracy — do the hardest thing first |
| Rule of 3 | Chris Bailey — set 3 daily intentions |
| Kaizen Micro-Win | Japanese continuous improvement |
| Kaizen Streak Reflection | Build a personal "what works" playbook |
| 5 Whys Analyzer | Toyota root cause analysis |
| Focus Brain Checklist | Science-backed morning priming |
| Ikigai Tags | Japanese "reason for being" framework |
| Weekly Review | GTD-inspired weekly habit reflection |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Enter` | Save note / confirm input |
| `Esc` | Dismiss note field / close modal |
| Swipe right | Mark habit complete (touch) |
| Swipe left | Skip habit (touch) |

---

## 🔐 Privacy & Security

- **100% local** — no data ever leaves your device unless you explicitly export or enable Google Drive backup
- **No account required** — open the app and start tracking
- **Profile PINs** — SHA-256 hashed, stored in localStorage, never transmitted
- **App encryption** — optional password gate on launch using the Web Crypto API
- **Backup files** — plain JSON, fully readable and portable

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

```bash
# Fork the repo, then:
git clone https://github.com/YOUR_USERNAME/habit-tracker.git
cd habit-tracker
npm install
npm run dev
```

Please open an issue first for major changes. PRs should:
- Follow the existing code style (functional components, Tailwind)
- Not introduce external UI libraries without discussion
- Keep all data local — no third-party analytics or tracking

---

## 📋 Roadmap

- [ ] Pick 2 — Kaizen Daily Micro-Win log view
- [ ] Pick 9 — Swimlane Timeline v2 with drag-to-reschedule
- [ ] Widget support (Electron tray / macOS widget)
- [ ] Mobile companion app (React Native)
- [ ] Habit templates marketplace
- [ ] AI-powered habit suggestions (local model)

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgements

Built with:
- [Electron](https://www.electronjs.org/)
- [React](https://react.dev/)
- [Dexie.js](https://dexie.org/)
- [Zustand](https://github.com/pmndrs/zustand)
- [Recharts](https://recharts.org/)
- [@dnd-kit](https://dndkit.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite](https://vitejs.dev/)

---

<p align="center">
  Built with ❤️ for people who want to build better habits — privately, locally, and beautifully.
</p>



