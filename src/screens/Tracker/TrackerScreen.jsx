import { useState, useEffect, useCallback, useMemo } from "react";
import BulkEditBar from "./BulkEditBar";
import {
  bulkUpdateSection,
  bulkUpdatePriority,
  bulkArchiveHabits,
  bulkDeleteHabits,
} from "../../db/habits.db";
import TimeGroupContainer from "./TimeGroupContainer";
import { groupHabitsByTime } from "../../utils/timeGrouping";
import {
  TIME_GROUPS,
  TIME_GROUP_LABELS,
  TIME_GROUP_COLORS,
} from "../../utils/constants";
import HistoryPanel from "./HistoryViews/HistoryPanel";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { useAppStore } from "../../store/index";
import {
  getHabitsForDate,
  getAllHabits,
  updateHabitOrder,
  resumeHabit,
} from "../../db/habits.db";
import { getCompletionsForDate } from "../../db/completions.db";
import { db } from "../../db/database";
import { SECTIONS } from "../../utils/constants";
import TimelineBar from "./TimelineBar";
import SectionContainer from "./SectionContainer";
import DateNavigator from "./DateNavigator";
import ProgressRing from "./ProgressRing";
import DailyNote from "./DailyNote";
import QuickAddButton from "./QuickAddButton";
import { getGlobalAccentColor } from "../../utils/habitColors";
import DashboardWidget from './DashboardWidget'
import SearchFilterBar from './SearchFilterBar'
import DailyChallengeCard from '../Gamification/DailyChallengeCard'
import EatTheFrogCard from './EatTheFrogCard'
import RuleOfThreeCard from './RuleOfThreeCard'
import FocusBrainChecklist from './FocusBrainChecklist'
import DayTimer from './DayTimer'

function DragPreviewCard({ habit }) {
  if (!habit) return null;
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl
      bg-slate-700 border border-indigo-500 shadow-2xl
      opacity-95 max-w-sm"
    >
      <span className="text-2xl">{habit.icon || "📌"}</span>
      <span className="font-medium text-white text-sm truncate">
        {habit.name}
      </span>
    </div>
  );
}

export default function TrackerScreen() {
  const { selectedDate, settings, addToast } = useAppStore();
  const navigate = useNavigate();
  const accent = getGlobalAccentColor(settings);

  const [habits, setHabits] = useState([]);
  const [pausedHabits, setPausedHabits] = useState([]);
  const [completions, setCompletions] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [activeHabit, setActiveHabit] = useState(null);

  const [activeTab, setActiveTab] = useState("today");
  const [groupMode, setGroupMode] = useState("section");

  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
 
  const [filters, setFilters] = useState({
    search:   '',
    section:  '',
    priority: '',
    status:   '',
  })

  // Apply search and filters
  const filteredHabits = useMemo(() => {
    return habits.filter(habit => {
      // Search by name
      if (filters.search) {
        const q = filters.search.toLowerCase()
        if (!habit.name.toLowerCase().includes(q)) return false
      }

      // Filter by section
      if (filters.section && habit.section !== filters.section)
        return false

      // Filter by priority
      if (filters.priority && habit.priority !== filters.priority)
        return false

      // Filter by status
      if (filters.status) {
        const comp   = completions[habit.id]
        const status = comp?.status || 'pending'
        if (status !== filters.status) return false
      }

      return true
    })
  }, [habits, filters, completions])

  const isFiltering = filters.search   !== '' ||
                      filters.section  !== '' ||
                      filters.priority !== '' ||
                      filters.status   !== ''

  const completedToday = useMemo(() => {
    const map = {}
    Object.entries(completions).forEach(([id, c]) => {
      map[id] = c?.status === 'completed'
    })
    return map
  }, [completions])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [habitList, completionList, allHabits] = await Promise.all([
        getHabitsForDate(selectedDate),
        getCompletionsForDate(selectedDate),
        getAllHabits(),
      ]);

      const sorted = habitList.sort(
        (a, b) => (a.display_order || 0) - (b.display_order || 0),
      );

      const cMap = {};
      completionList.forEach((c) => {
        cMap[c.habit_id] = c;
      });

      setHabits(sorted);
      setPausedHabits(
        allHabits.filter((h) => h.is_paused && h.paused_until >= selectedDate),
      );
      setCompletions(cMap);
    } catch (err) {
      console.error("Error loading tracker data:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function findSection(id) {
    const habit = habits.find((h) => h.id === id);
    if (habit) return habit.section;
    if (Object.values(SECTIONS).includes(id)) return id;
    return null;
  }

  function handleDragStart(event) {
    const { active } = event;
    setActiveId(active.id);
    setActiveHabit(habits.find((h) => h.id === active.id) || null);
  }

  async function handleDragEnd(event) {
    const { active, over } = event;
    setActiveId(null);
    setActiveHabit(null);

    if (!over) return;

    const activeHabitItem = habits.find((h) => h.id === active.id);
    if (!activeHabitItem) return;

    const overHabit = habits.find((h) => h.id === over.id);
    const targetSection = overHabit
      ? overHabit.section
      : Object.values(SECTIONS).includes(over.id)
        ? over.id
        : activeHabitItem.section;

    const sourceSection = activeHabitItem.section;
    const isSameSection = sourceSection === targetSection;

    if (isSameSection) {
      const sectionHabits = habits
        .filter((h) => h.section === sourceSection)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

      const oldIndex = sectionHabits.findIndex((h) => h.id === active.id);
      const newIndex = sectionHabits.findIndex((h) => h.id === over.id);

      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

      const reordered = arrayMove(sectionHabits, oldIndex, newIndex);
      const updates = reordered.map((h, i) => ({
        id: h.id,
        display_order: i,
        section: h.section,
      }));

      setHabits((prev) => {
        const others = prev.filter((h) => h.section !== sourceSection);
        return [...others, ...reordered];
      });

      await updateHabitOrder(updates);
    } else {
      const targetSectionHabits = habits.filter(
        (h) => h.section === targetSection,
      );

      setHabits((prev) =>
        prev.map((h) =>
          h.id === active.id
            ? {
                ...h,
                section: targetSection,
                display_order: targetSectionHabits.length,
              }
            : h,
        ),
      );

      await db.habits.update(active.id, {
        section: targetSection,
        display_order: targetSectionHabits.length,
        updated_at: new Date().toISOString(),
      });
    }
  }

  function handleDragCancel() {
    setActiveId(null);
    setActiveHabit(null);
  }

  function toggleSelected(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitBulkMode() {
    setBulkMode(false);
    setSelectedIds(new Set());
  }

  async function handleBulkSection(section) {
    await bulkUpdateSection([...selectedIds], section);
    addToast({
      type: "success",
      message: `📋 ${selectedIds.size} habits moved`,
      icon: "📋",
    });
    exitBulkMode();
    loadData();
  }

  async function handleBulkPriority(priority) {
    await bulkUpdatePriority([...selectedIds], priority);
    addToast({
      type: "success",
      message: `🎯 Priority updated for ${selectedIds.size} habits`,
      icon: "🎯",
    });
    exitBulkMode();
    loadData();
  }

  async function handleBulkArchive() {
    await bulkArchiveHabits([...selectedIds]);
    addToast({
      type: "success",
      message: `📦 ${selectedIds.size} habits archived`,
      icon: "📦",
    });
    exitBulkMode();
    loadData();
  }

  async function handleBulkDelete() {
    await bulkDeleteHabits([...selectedIds]);
    addToast({
      type: "success",
      message: `🗑️ ${selectedIds.size} habits deleted`,
      icon: "🗑️",
    });
    exitBulkMode();
    loadData();
  }

  const totalHabits     = habits.length;
  const completedHabits = habits.filter(
    (h) => completions[h.id]?.status === "completed",
  ).length;
  const skippedHabits = habits.filter(
    (h) => completions[h.id]?.status === "skipped",
  ).length;
  const activeHabits = totalHabits - skippedHabits;

  const sectionList = [
    SECTIONS.HAVE_TO_DO,
    SECTIONS.NEED_TO_DO,
    SECTIONS.WOULD_DO,
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-4xl mb-3">⏳</div>
          <p className="text-slate-400">Loading your habits...</p>
        </div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="space-y-5 w-full">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <ProgressRing
              completed={completedHabits}
              total={totalHabits}
              skipped={skippedHabits}
              size={72}
            />
            <div>
              <h1 className="text-2xl font-bold text-white">
                Daily Tracker
              </h1>
              <p className="text-slate-400 text-sm">
                {completedHabits === activeHabits && activeHabits > 0
                  ? "🎉 All done for today!"
                  : `${completedHabits} of ${activeHabits} completed`}
                {skippedHabits > 0 && (
                  <span className="text-amber-600 ml-2 text-xs">
                    {skippedHabits} skipped
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DateNavigator />
            <button
              onClick={() => {
                setBulkMode((b) => !b);
                setSelectedIds(new Set());
              }}
              style={bulkMode ? { backgroundColor: accent } : {}}
              className={`text-sm px-3 py-2 rounded-xl
                font-medium transition-colors
                ${bulkMode
                  ? "text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
            >
              {bulkMode ? "✕ Cancel" : "☑️ Bulk Edit"}
            </button>
            <button
              onClick={() => navigate("/add-habit")}
              className="btn-primary text-sm px-3 py-2"
            >
              ➕ Add Habit
            </button>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 bg-slate-900 rounded-xl p-1">
          {[
            { value: "today",   label: "📋 Today"   },
            { value: "history", label: "📅 History" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              style={activeTab === tab.value
                ? { backgroundColor: accent }
                : {}
              }
              className={`flex-1 py-2 rounded-lg text-sm
                font-medium transition-colors
                ${activeTab === tab.value
                  ? "text-white"
                  : "text-slate-400 hover:text-white"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Group mode toggle */}
        {activeTab === "today" && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Group by:</span>
            <div className="flex gap-1 bg-slate-900 rounded-lg p-1">
              {[
                { value: "section", label: "📋 Section" },
                { value: "time",    label: "⏰ Time"    },
              ].map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => setGroupMode(mode.value)}
                  style={groupMode === mode.value
                    ? { backgroundColor: accent }
                    : {}
                  }
                  className={`px-3 py-1.5 rounded-md text-xs
                    font-medium transition-colors
                    ${groupMode === mode.value
                      ? "text-white"
                      : "text-slate-400 hover:text-white"
                    }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Today View */}
        {activeTab === "today" && (
          <>
            <div className='grid grid-cols-1 xl:grid-cols-[1fr_380px]
              gap-5 items-start'>

            {/* Left column */}
            <div className='space-y-5 min-w-0'>

            {/* Dashboard Widget */}
            <DashboardWidget
              habits={habits}
              completions={completions}
            />

            {/* Search and Filter Bar */}
            <SearchFilterBar
              filters={filters}
              onChange={setFilters}
              resultCount={filteredHabits.length}
              totalCount={habits.length}
            />

            <TimelineBar
              habits={habits}
              completions={completions}
              dayStart={settings.dayStartTime}
              dayEnd={settings.dayEndTime}
              onUpdate={loadData}
            />

            <DailyNote selectedDate={selectedDate} />
<DayTimer />

            

            {totalHabits === 0 && (
              <div className="card text-center py-16">
                <div className="text-6xl mb-4">🌱</div>
                <h2 className="text-xl font-bold text-white mb-2">
                  No habits for this day
                </h2>
                <p className="text-slate-400 mb-6">
                  Start building your routine by adding your first habit
                </p>
                <button
                  onClick={() => navigate("/add-habit")}
                  className="btn-primary"
                >
                  ➕ Add Your First Habit
                </button>
              </div>
            )}

            {totalHabits > 0 &&
             isFiltering &&
             filteredHabits.length === 0 && (
              <div className='card text-center py-10'>
                <div className='text-4xl mb-3'>🔍</div>
                <p className='text-white font-bold text-sm'>
                  No habits match your search
                </p>
                <p className='text-slate-400 text-xs mt-1'>
                  Try different keywords or clear the filters
                </p>
                <button
                  onClick={() => setFilters({
                    search: '', section: '',
                    priority: '', status: '',
                  })}
                  className='mt-4 text-xs px-4 py-2
                    bg-slate-800 hover:bg-slate-700
                    text-slate-300 rounded-xl
                    transition-colors'
                >
                  Clear filters
                </button>
              </div>
            )}
            
            {/* Section View */}
            {totalHabits > 0 && groupMode === 'section' &&
              sectionList.map(section => (
                <SectionContainer
                  key={section}
                  section={section}
                  habits={filteredHabits
                    .filter(h => h.section === section)
                    .sort((a, b) =>
                      (a.display_order || 0) - (b.display_order || 0)
                    )}
                  completions={completions}
                  onUpdate={loadData}
                  activeId={activeId}
                  bulkMode={bulkMode}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelected}
                  completedToday={completedToday}
                  allHabits={habits}
                />
              ))
            }

            {/* Time Group View */}
            {totalHabits > 0 && groupMode === 'time' && (() => {
              const grouped = groupHabitsByTime(filteredHabits)
              return Object.values(TIME_GROUPS).map(group => (
                <TimeGroupContainer
                  key={group}
                  group={group}
                  habits={grouped[group].sort((a, b) =>
                    (a.display_order || 0) - (b.display_order || 0)
                  )}
                  completions={completions}
                  onUpdate={loadData}
                  activeId={activeId}
                  bulkMode={bulkMode}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelected}
                  completedToday={completedToday}
                  allHabits={habits}
                />
              ))
            })()}

            </div>{/* end left column */}

            {/* Right column — cards */}
            <div className='space-y-5 min-w-0'>
              <RuleOfThreeCard selectedDate={selectedDate} />
              <EatTheFrogCard
                habits={habits}
                completions={completions}
                onUpdate={loadData}
              />
              <FocusBrainChecklist />
              {totalHabits > 0 && (
                <DailyChallengeCard
                  habits={habits}
                  completions={completions}
                  onXPAwarded={() =>
                    window.dispatchEvent(new Event('xp-updated'))
                  }
                />
              )}
            </div>
            </div>{/* end 2-col grid */}

            {/* Paused Habits */}
            {pausedHabits.length > 0 && (
              <div className="rounded-xl border border-amber-900/30
                bg-amber-950/10 p-4">
                <p className="text-amber-500 font-bold text-sm mb-3
                  flex items-center gap-2">
                  ⏸️ Paused Habits
                  <span className="text-xs bg-amber-900/30
                    text-amber-400 px-2 py-0.5 rounded-full">
                    {pausedHabits.length}
                  </span>
                </p>
                <div className="space-y-2">
                  {pausedHabits.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center gap-3 py-2 px-3
                        bg-slate-800/50 rounded-xl"
                    >
                      <span className="text-xl">{h.icon || "📌"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-400 truncate">
                          {h.name}
                        </p>
                        {h.paused_until && (
                          <p className="text-xs text-amber-600 mt-0.5">
                            Resumes{" "}
                            {format(
                              new Date(h.paused_until + "T00:00:00"),
                              "MMM d, yyyy",
                            )}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={async () => {
                          await resumeHabit(h.id);
                          addToast({
                            type:    "success",
                            message: `▶️ ${h.name} resumed!`,
                            icon:    "▶️",
                          });
                          loadData();
                        }}
                        className="text-xs text-green-400
                          hover:text-green-300 transition-colors
                          bg-green-900/20 px-3 py-1.5 rounded-lg"
                      >
                        ▶ Resume
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* History View */}
        {activeTab === "history" && <HistoryPanel />}
      </div>

      <DragOverlay>
        <DragPreviewCard habit={activeHabit} />
      </DragOverlay>

      {!bulkMode && <QuickAddButton onAdd={loadData} />}

      {bulkMode && (
        <BulkEditBar
          selectedCount={selectedIds.size}
          totalCount={habits.length}
          onSelectAll={() => setSelectedIds(
            new Set(habits.map(h => h.id))
          )}
          onDeselectAll={() => setSelectedIds(new Set())}
          onChangeSection={handleBulkSection}
          onChangePriority={handleBulkPriority}
          onArchive={handleBulkArchive}
          onDelete={handleBulkDelete}
          onExit={exitBulkMode}
        />
      )}
    </DndContext>
  );
}