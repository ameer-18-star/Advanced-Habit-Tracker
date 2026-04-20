import { useSwipeGesture } from "../../hooks/useSwipeGesture";
import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from "react-router-dom";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useAppStore } from "../../store/index";
import { logCompletion } from "../../db/completions.db";
import {
  deleteHabit,
  duplicateHabit,
  bulkUpdateSection,
  bulkUpdatePriority,
  bulkArchiveHabits,
  bulkDeleteHabits,
} from "../../db/habits.db";
import { SECTION_COLORS, PRIORITY_COLORS } from "../../utils/constants";
import { getSectionColor } from '../../utils/getSectionColors'
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useCompletionAnimation } from "../../components/ui/CompletionAnimation";
import ChecklistWidget from "./ChecklistWidget";
import HabitDetailDrawer from "./HabitDetailDrawer";
import PauseModal from "./PauseModal";
import DependencyPicker from './DependencyPicker'
import GraceDaysBadge  from './GraceDaysBadge'
import GraceDaysPicker from './GraceDaysPicker'
import { checkGraceStatus } from '../../utils/graceDays'
import { getHabitColor } from '../../utils/habitColors'
import HabitTimerWidget from './HabitTimerWidget'
import { getCardThemeClasses } from '../../utils/cardThemes'
import FocusMode from '../Productivity/FocusMode'
import { getEatTheFrog } from '../../db/eatTheFrog.db'
import KaizenReflection from './KaizenReflection'
import HabitChain from '../Gamification/HabitChain'
import { awardXP, revokeXP, checkAndUnlockBadges, getGamificationState } from '../../db/gamification.db'
import { getAllHabits } from '../../db/habits.db'
import { getCompletionsInRange } from '../../db/completions.db'
import { format } from 'date-fns'
import StreakFreezeButton from '../../components/ui/StreakFreezeButton'
import { checkAndAwardStreakToken } from '../../db/streakFreeze.db'
import QuickPauseButton from './QuickPauseButton'

export default function DraggableHabitCard({
  habit,
  completion,
  allCompletions = [],
  onUpdate,
  bulkMode       = false,
  isSelected     = false,
  onToggleSelect,
  completedToday = {},
  allHabits      = [],
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: habit.id });

  const { addToast, selectedDate, settings } = useAppStore()
  const compactMode = settings?.compactMode ?? false;
  const navigate = useNavigate();
  const { fireConfetti } = useCompletionAnimation();

  const { cardRef, bgRef, onTouchStart, onTouchMove, onTouchEnd } =
    useSwipeGesture({
      disabled: isDragging,
      onSwipeRight: () => {
        if (!isDone && !isSkipped) handleToggle();
      },
      onSwipeLeft: () => {
        if (!isDone) handleSkip();
      },
    });

    const cardTheme  = settings?.cardTheme || 'default'
  const themeClasses = getCardThemeClasses(cardTheme)

    // Check grace window status
  const graceStatus = checkGraceStatus(habit, allCompletions)
    
    // Check if this habit is locked by a dependency
  const prerequisite = habit.depends_on
    ? allHabits.find(h => h.id === habit.depends_on)
    : null
  const isLocked = prerequisite
    ? !completedToday[prerequisite.id]
    : false



  useEffect(() => {
    getEatTheFrog(selectedDate).then(record => {
      setIsFrog(record?.habitId === habit.id)
    })
  }, [selectedDate, habit.id])

  const [showConfirm, setShowConfirm] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [showDependency, setShowDependency] = useState(false);
  const [showGracePicker,  setShowGracePicker]  = useState(false);
  const [showFocusMode,      setShowFocusMode]      = useState(false);
  const [isFrog,             setIsFrog]             = useState(false);
  const [kaizenMilestone,    setKaizenMilestone]    = useState(null);
  const [numericValue, setNumericValue] = useState(
    completion?.value_numeric || "",
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [showNoteField, setShowNoteField] = useState(false);
  const [completionNote, setCompletionNote] = useState(completion?.notes || "");
  const completeBtnRef = useRef(null);
  const noteInputRef = useRef(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 999 : undefined,
  };

  const isDone = completion?.status === "completed";
  const isSkipped = completion?.status === "skipped";
  const sectionColor  = getSectionColor(settings, habit.section)
  const accentColor   = getHabitColor(habit, sectionColor)

  function formatDuration(mins) {
    if (!mins || mins === 0) return null;
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }

  async function handleToggle() {
    const newStatus = isDone ? "pending" : "completed";

    if (newStatus === "completed") {
      setIsAnimating(true);
      setShowBurst(true);
      fireConfetti(completeBtnRef.current);

      setTimeout(() => {
        setIsAnimating(false);
        setShowBurst(false);
        setShowNoteField(true);
        setTimeout(() => noteInputRef.current?.focus(), 100);
      }, 650);
    } else {
      setShowNoteField(false);
      setCompletionNote("");
    }

    await logCompletion(habit.id, selectedDate, {
      status: newStatus,
      completed_at: newStatus === "completed" ? new Date().toISOString() : null,
      value_boolean: newStatus === "completed",
      notes: newStatus === "completed" ? completionNote : "",
    });

    // Award or revoke XP
    if (newStatus === 'completed') {
      await awardXP(habit.section)
      window.dispatchEvent(new Event('xp-updated'))

      // Check Kaizen streak milestones
      const currentStreak = (habit.streak_current || 0) + 1
      const milestones    = [7, 14, 30, 60, 100]
      if (milestones.includes(currentStreak)) {
        setTimeout(() => {
          setKaizenMilestone(currentStreak)
        }, 1000)
      }

      checkAndAwardStreakToken((habit.streak_current || 0) + 1)

      // Check badge unlocks
      try {
        const [allHabits, allCompletions, state] = await Promise.all([
          getAllHabits(),
          getCompletionsInRange('2000-01-01',
            format(new Date(), 'yyyy-MM-dd')),
          getGamificationState(),
        ])
        const done = allCompletions.filter(c => c.status === 'completed')
        const bestStreak = Math.max(0, ...allHabits.map(h => h.streak_best || 0))
        const newBadges = await checkAndUnlockBadges({
          totalCompletions:    done.length,
          bestStreak,
          totalXP:             state.totalXP,
          hadPerfectWeek:      false,
          challengesCompleted: state.challengesCompleted || 0,
        })
        newBadges.forEach(badge => {
          addToast({
            type:     'success',
            message:  `${badge.icon} Badge unlocked: ${badge.name}!`,
            icon:     badge.icon,
            duration: 5000,
          })
        })
      } catch (err) {
        console.warn('Badge check failed:', err)
      }
    } else {
      await revokeXP(habit.section)
      window.dispatchEvent(new Event('xp-updated'))
    }

    addToast({
      type: newStatus === "completed" ? "success" : "info",
      message:
        newStatus === "completed"
          ? `🎉 ${habit.name} completed!`
          : `↩️ ${habit.name} marked incomplete`,
      icon: newStatus === "completed" ? "✅" : "↩️",
    });
    onUpdate();
  }

  async function handleNoteSave() {
    if (!isDone && completion?.status !== "completed") return;

    await logCompletion(habit.id, selectedDate, {
      status: "completed",
      completed_at: completion?.completed_at || new Date().toISOString(),
      value_boolean: true,
      notes: completionNote,
    });

    setShowNoteField(false);

    if (completionNote.trim()) {
      addToast({
        type: "success",
        message: `📝 Note saved for ${habit.name}`,
        icon: "📝",
      });
    }

    onUpdate();
  }

  async function handleSkip() {
    const isAlreadySkipped = completion?.status === "skipped";
    const newStatus = isAlreadySkipped ? "pending" : "skipped";

    await logCompletion(habit.id, selectedDate, {
      status: newStatus,
      completed_at: null,
      value_boolean: false,
    });

    addToast({
      type: "warning",
      message: isAlreadySkipped
        ? `↩️ ${habit.name} unskipped`
        : `⟳ ${habit.name} skipped for today`,
      icon: isAlreadySkipped ? "↩️" : "⟳",
    });
    onUpdate();
  }

  async function handleNumericSave() {
    if (numericValue === "") return;
    const target = habit.evaluation_config?.target || 0;
    const status = Number(numericValue) >= target ? "completed" : "pending";

    if (status === "completed") {
      setIsAnimating(true);
      fireConfetti(completeBtnRef.current);
      setTimeout(() => setIsAnimating(false), 600);
    }

    await logCompletion(habit.id, selectedDate, {
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
      value_numeric: Number(numericValue),
    });
    addToast({
      type: "success",
      message: `${habit.name} — ${numericValue} ${habit.evaluation_config?.unit || ""}`,
      icon: "🔢",
    });
    onUpdate();
  }

  async function handleDelete() {
    await deleteHabit(habit.id);
    addToast({
      type: "success",
      message: `${habit.name} deleted`,
      icon: "🗑️",
    });
    onUpdate();
  }

  async function handleDuplicate() {
    setDuplicating(true);
    try {
      const newId = await duplicateHabit(habit.id);
      addToast({
        type: "success",
        message: `📋 ${habit.name} duplicated!`,
        icon: "📋",
      });
      onUpdate();
      // Navigate to edit the copy
      navigate(`/edit-habit/${newId}`);
    } catch (err) {
      console.error("Duplicate error:", err);
      addToast({
        type: "error",
        message: "Failed to duplicate habit.",
        icon: "❌",
      });
    } finally {
      setDuplicating(false);
    }
  }

  return (
    <div
      className={`relative rounded-xl overflow-hidden
        ${isSelected ? "ring-2 ring-indigo-500" : ""}
      `}
      onClick={bulkMode ? () => onToggleSelect?.(habit.id) : undefined}
    >
      {/* Bulk select checkbox */}
      {bulkMode && (
        <div
          className="absolute top-3 left-3 z-20
          pointer-events-none"
        >
          <div
            className={`w-5 h-5 rounded-md border-2
            flex items-center justify-center transition-all
            ${
              isSelected
                ? "bg-indigo-600 border-indigo-600"
                : "bg-slate-800 border-slate-500"
            }`}
          >
            {isSelected && (
              <span className="text-white text-xs font-bold">✓</span>
            )}
          </div>
        </div>
      )}

      {/* Lock overlay when dependency not met */}
      {isLocked && !bulkMode && (
        <div className='absolute inset-0 z-10
          bg-slate-900/70 rounded-xl
          flex items-center justify-center
          backdrop-blur-[1px]'>
          <div className='text-center'>
            <div className='text-3xl mb-1'>🔒</div>
            <p className='text-xs text-slate-300 font-medium px-3'>
              Complete{' '}
              <span className='text-indigo-400 font-bold'>
                {prerequisite?.icon} {prerequisite?.name}
              </span>{' '}
              first
            </p>
          </div>
        </div>
      )}

      {/* Swipe reveal background */}
      <div
        ref={bgRef}
        className="absolute inset-0 rounded-xl pointer-events-none
          opacity-0 overflow-hidden"
      >
        <div
          className="swipe-right-bg absolute inset-0
          bg-green-700 flex items-center px-5 opacity-0"
        >
          <span className="text-2xl">✅</span>
          <span className="text-white font-bold text-sm ml-2">Complete</span>
        </div>
        <div
          className="swipe-left-bg absolute inset-0
          bg-amber-700 flex items-center justify-end px-5 opacity-0"
        >
          <span className="text-white font-bold text-sm mr-2">Skip</span>
          <span className="text-2xl">⟳</span>
        </div>
      </div>

      <div
        ref={(el) => {
          setNodeRef(el);
          cardRef.current = el;
        }}
        style={{ ...style, position: "relative", zIndex: 1 }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className={`group relative flex items-center
          rounded-xl border transition-all duration-300
          ${compactMode ? 'gap-2 p-2' : 'gap-3 p-3'}
          ${isAnimating ? "card-completing" : ""}
          ${
            isDone
              ? "bg-slate-900/40 border-slate-800/50 opacity-70"
              : isSkipped
                ? "bg-amber-950/20 border-amber-900/40 opacity-75"
                : `${themeClasses.card} ${themeClasses.hover} ${themeClasses.shadow}`
          }`}
      >
        {/* Burst animation overlay */}
        {showBurst && (
          <div
            className="absolute inset-0 rounded-xl pointer-events-none
              flex items-center justify-center z-10"
            style={{ animation: "checkBurst 0.5s ease-out forwards" }}
          >
            <span className="text-3xl">✅</span>
          </div>
        )}

        {/* Drag Handle — hidden in bulk mode */}
        {!bulkMode && (
          <div
            {...attributes}
            {...listeners}
            className="text-slate-600 hover:text-slate-400
              cursor-grab active:cursor-grabbing
              px-0.5 flex-shrink-0 select-none text-lg"
          >
            ⠿
          </div>
        )}
        {bulkMode && <div className="w-5 flex-shrink-0" />}

        {/* Section Color Bar */}
        <div
          className="w-1 self-stretch rounded-full flex-shrink-0"
          style={{ backgroundColor: accentColor }}
        />

        {/* Icon */}
        <span className={`flex-shrink-0
          ${compactMode ? 'text-lg' : 'text-2xl'}`}>
          {habit.icon || "📌"}
        </span>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p
            onClick={() => setShowDrawer(true)}
            className={`font-medium truncate cursor-pointer
              hover:text-indigo-300 transition-colors
              ${compactMode ? 'text-xs' : 'text-sm'}
              ${
                isDone
                  ? "line-through text-slate-500"
                  : isSkipped
                    ? "line-through text-amber-600"
                    : "text-white"
              }`}
            title="Click to view details"
          >
            {isFrog && (
              <span className='mr-1' title='#1 Priority'>
                🐸
              </span>
            )}
            {habit.name}
          </p>

          {/* Metadata row — hidden in compact mode */}
          {!compactMode && (
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {formatDuration(habit.duration_minutes) && (
                <span className="text-xs text-slate-400">
                  ⏱ {formatDuration(habit.duration_minutes)}
                </span>
              )}
              {habit.streak_current > 0 && (
                <span
                  className='text-xs font-medium'
                  style={{ color: accentColor }}
                >
                  🔥 {habit.streak_current}
                </span>
              )}
              <StreakFreezeButton
                habit={habit}
                selectedDate={selectedDate}
                onFreeze={onUpdate}
              />
              <GraceDaysBadge daysLeft={graceStatus.daysLeft} />
              <span
                className={`text-xs capitalize
                ${PRIORITY_COLORS[habit.priority] || "text-slate-500"}`}
              >
                {habit.priority}
              </span>
              {/* Habit Chain — last 7 days */}
              <HabitChain habit={habit} compact={true} />
            </div>
          )}

          {/* Compact mode — icons only metadata */}
          {compactMode && (
            <div className='flex items-center gap-1.5 mt-0.5'>
              {habit.streak_current > 0 && (
                <span className='text-xs'
                  style={{ color: accentColor }}
                  title={`${habit.streak_current} day streak`}
                >
                  🔥{habit.streak_current}
                </span>
              )}
              {(graceStatus.daysLeft || 0) > 0 && (
                <span className='text-xs text-amber-400'
                  title={`${graceStatus.daysLeft} grace days left`}
                >
                  🛡️
                </span>
              )}
            </div>
          )}

          {/* Numeric input */}
          {habit.evaluation_type === "numeric" && !isDone && (
            <div className="flex items-center gap-2 mt-2">
              <input
                type="number"
                value={numericValue}
                onChange={(e) => setNumericValue(e.target.value)}
                placeholder={`Target: ${habit.evaluation_config?.target || 0} ${habit.evaluation_config?.unit || ""}`}
                className="w-36 bg-slate-700 border border-slate-600
                  rounded-lg px-2 py-1 text-xs text-white
                  placeholder-slate-400 focus:outline-none
                  focus:border-indigo-500"
              />
              <button
                onClick={handleNumericSave}
                className="text-xs bg-indigo-600 hover:bg-indigo-500
                  text-white px-2 py-1 rounded-lg transition-colors"
              >
                Save
              </button>
            </div>
          )}

          {/* Checklist widget */}
          {habit.evaluation_type === "checklist" && (
            <ChecklistWidget
              habit={habit}
              completion={completion}
              onUpdate={onUpdate}
            />
          )}

          {/* Completion note field */}
          {showNoteField && isDone && (
            <div className="mt-2 animate-fade-in-up">
              <div className="flex items-center gap-2">
                <input
                  ref={noteInputRef}
                  type="text"
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleNoteSave();
                    if (e.key === "Escape") setShowNoteField(false);
                  }}
                  placeholder="Add a quick note... (optional)"
                  maxLength={200}
                  className="flex-1 bg-slate-700 border border-slate-600
                    rounded-lg px-2 py-1.5 text-xs text-white
                    placeholder-slate-400 focus:outline-none
                    focus:border-indigo-500 transition-colors"
                />
                <button
                  onClick={handleNoteSave}
                  className="text-xs bg-indigo-600 hover:bg-indigo-500
                    text-white px-2 py-1.5 rounded-lg
                    transition-colors flex-shrink-0"
                >
                  Save
                </button>
                <button
                  onClick={() => setShowNoteField(false)}
                  className="text-xs text-slate-500 hover:text-slate-300
                    transition-colors flex-shrink-0"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Press Enter to save · Esc to dismiss
              </p>
            </div>
          )}

          {/* Show existing note if already saved */}
          {!showNoteField && isDone && completion?.notes && (
            <div
              className="mt-2 flex items-start gap-1.5
                cursor-pointer group/note"
              onClick={() => {
                setShowNoteField(true);
                setCompletionNote(completion.notes);
                setTimeout(() => noteInputRef.current?.focus(), 100);
              }}
            >
              <span className="text-xs text-slate-500 mt-0.5 flex-shrink-0">
                📝
              </span>
              <p
                className="text-xs text-slate-400 italic
                group-hover/note:text-slate-300 transition-colors"
              >
                {completion.notes}
              </p>
            </div>
          )}
        </div>
        

        {/* Inline Timer Widget — hidden in compact mode */}
        {!bulkMode && !isLocked && !compactMode && (
          <HabitTimerWidget
            habit={habit}
            completion={completion}
            selectedDate={selectedDate}
            onUpdate={onUpdate}
          />
        )}

        {/* Action Buttons — hidden in bulk mode */}
        <div
          className={`flex items-center gap-1
          transition-opacity
          ${bulkMode ? "hidden" : "opacity-0 group-hover:opacity-100"}`}
        >
          {/* Skip button */}
          {!isDone && (
            <button
              onClick={handleSkip}
              className={`p-1 rounded transition-colors text-sm
                ${
                  isSkipped
                    ? "text-amber-400 hover:text-amber-300"
                    : "text-slate-500 hover:text-amber-400"
                }`}
              title={isSkipped ? "Unskip" : "Skip today"}
            >
              ⟳
            </button>
          )}

          {/* Pause button */}
          <button
            onClick={() => setShowPauseModal(true)}
            className={`p-1 rounded transition-colors text-sm
              ${
                habit.is_paused
                  ? "text-amber-400 hover:text-amber-300"
                  : "text-slate-500 hover:text-amber-400"
              }`}
            title={habit.is_paused ? "Paused — click to resume" : "Pause habit"}
          >
            {habit.is_paused ? "▶️" : "⏸️"}
          </button>

          {/* Duplicate button */}
          <button
            onClick={handleDuplicate}
            disabled={duplicating}
            className="text-slate-500 hover:text-indigo-400
              p-1 rounded transition-colors text-sm
              disabled:opacity-40"
            title="Duplicate habit"
          >
            {duplicating ? "⏳" : "📋"}
          </button>

          {/* Dependency button */}
          <button
            onClick={() => setShowDependency(true)}
            className={`p-1 rounded transition-colors text-sm
              ${habit.depends_on
                ? 'text-indigo-400'
                : 'text-slate-500 hover:text-indigo-400'
              }`}
            title={habit.depends_on
              ? 'Edit dependency'
              : 'Set dependency'
            }
          >
            🔗
          </button>

          {/* Grace days button */}
          <button
            onClick={() => setShowGracePicker(true)}
            className={`p-1 rounded transition-colors text-sm
              ${(habit.grace_days || 0) > 0
                ? 'text-amber-400'
                : 'text-slate-500 hover:text-amber-400'
              }`}
            title={`Grace days: ${habit.grace_days || 0}`}
          >
            🛡️
          </button>

          {/* Focus Mode button */}
          <button
            onClick={() => setShowFocusMode(true)}
            className='text-slate-500 hover:text-indigo-400
              p-1 rounded transition-colors text-sm'
            title='Focus Mode'
          >
            🎯
          </button>

          <button
            onClick={() => navigate(`/edit-habit/${habit.id}`)}
            className="text-slate-500 hover:text-indigo-400
              p-1 rounded transition-colors text-sm"
            title="Edit"
          >
            ✏️
          </button>

          <button
            onClick={() => setShowConfirm(true)}
            className="text-slate-500 hover:text-red-400
              p-1 rounded transition-colors text-sm"
            title="Delete"
          >
            🗑️
          </button>
        </div>

        {/* Completion Button — yes/no only, hidden in bulk/locked mode */}
        {!bulkMode && !isLocked && habit.evaluation_type === 'yes_no' && !isSkipped && (
          <button
            ref={completeBtnRef}
            onClick={handleToggle}
            className={`rounded-full border-2 flex-shrink-0
              flex items-center justify-center transition-all
              duration-300 font-bold
              ${compactMode
                ? 'w-7 h-7 text-xs'
                : 'w-9 h-9 text-sm'
              }
              ${
                isDone
                  ? "text-white scale-110"
                  : "border-slate-500 hover:border-green-500 hover:bg-green-900/30 text-transparent hover:text-green-500"
              }`}
              style={isDone ? {
                backgroundColor: accentColor,
                borderColor:     accentColor,
              } : {}}
          >
            ✓
          </button>
        )}

        {/* Skipped indicator */}
        {!bulkMode && isSkipped && (
          <div
            className="w-9 h-9 rounded-full bg-amber-800/50
            border-2 border-amber-700 flex items-center
            justify-center flex-shrink-0"
          >
            <span className="text-amber-400 text-sm font-bold">⟳</span>
          </div>
        )}

        {/* Numeric done indicator */}
        {!bulkMode && habit.evaluation_type === "numeric" && isDone && (
          <div
            className="w-9 h-9 rounded-full
            flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <span className="text-white text-sm font-bold">✓</span>
          </div>
        )}

        {/* Checklist done indicator */}
        {!bulkMode && habit.evaluation_type === "checklist" && isDone && (
          <div
            className="w-9 h-9 rounded-full
            flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <span className="text-white text-sm font-bold">✓</span>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Habit"
        message={`Delete "${habit.name}"? All completion records will also be deleted.`}
        confirmLabel="Delete"
        danger={true}
      />

      <HabitDetailDrawer
        habit={habit}
        isOpen={showDrawer}
        onClose={() => setShowDrawer(false)}
        onUpdate={onUpdate}
      />

      <PauseModal
        habit={habit}
        isOpen={showPauseModal}
        onClose={() => setShowPauseModal(false)}
        onUpdate={onUpdate}
      />

      {/* Grace Days Picker */}
      {showGracePicker && (
        <GraceDaysPicker
          habit={habit}
          onClose={() => setShowGracePicker(false)}
          onUpdate={onUpdate}
        />
      )}

            {/* Dependency Picker */}
      {showDependency && (
        <DependencyPicker
          habit={habit}
          allHabits={allHabits}
          onClose={() => setShowDependency(false)}
          onUpdate={onUpdate}
        />
      )}

      {/* Focus Mode */}
      {showFocusMode && (
        <FocusMode
          habit={habit}
          onClose={() => setShowFocusMode(false)}
          onComplete={() => {
            setShowFocusMode(false)
            onUpdate()
          }}
        />
      )}

      {/* Kaizen Streak Reflection */}
      {kaizenMilestone && (
        <KaizenReflection
          habit={habit}
          streak={kaizenMilestone}
          onClose={() => setKaizenMilestone(null)}
          onSaved={() => setKaizenMilestone(null)}
        />
      )}
    </div>
  );
}
