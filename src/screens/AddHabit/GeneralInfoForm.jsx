import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/database";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import {
  SECTION_LABELS,
  SECTION_COLORS,
  PRIORITIES,
  DURATION_PRESETS,
} from "../../utils/constants";
import { formatReminderTime } from '../../utils/notifications'

const PRIORITY_OPTIONS = Object.values(PRIORITIES).map((v) => ({
  value: v,
  label: v.charAt(0).toUpperCase() + v.slice(1),
}));

const ICONS = [
  "📌",
  "💪",
  "🧘",
  "📚",
  "💼",
  "🏃",
  "💧",
  "🥗",
  "😴",
  "✍️",
  "🎯",
  "🎨",
  "🎵",
  "💰",
  "🏠",
  "👥",
  "⚡",
  "🌱",
  "🔥",
  "⭐",
  "🎮",
  "📝",
  "🚴",
  "🏋️",
  "🤸",
  "🧹",
  "💊",
  "🛁",
  "☕",
  "🍎",
];

export default function GeneralInfoForm({ form, errors, onChange }) {
  const categories = useLiveQuery(() => db.categories.toArray(), []) || [];

  const catOptions = [
    { value: "", label: "No Category" },
    ...categories.map((c) => ({
      value: c.id,
      label: `${c.icon} ${c.name}`,
    })),
  ];

  return (
    <div className="card space-y-5">
      <h2 className="font-bold text-white">General Information</h2>

      {/* Name */}
      <Input
        label="Habit Name *"
        value={form.name}
        error={errors.name}
        onChange={(e) => onChange("name", e.target.value)}
        placeholder="e.g. Morning meditation, Drink water..."
      />

      {/* Description */}
      <div>
        <label className="label">Description</label>
        <textarea
          value={form.description || ""}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Optional — what is this habit about?"
          className="input-field resize-none h-16 text-sm"
        />
      </div>

      {/* Section Selector */}
      <div>
        <p className="label">Section *</p>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(SECTION_LABELS).map(([val, label]) => (
            <button
              key={val}
              onClick={() => onChange("section", val)}
              className={`p-3 rounded-xl border-2 text-sm
                font-medium transition-all`}
              style={
                form.section === val
                  ? {
                      borderColor: SECTION_COLORS[val],
                      color: SECTION_COLORS[val],
                      backgroundColor: SECTION_COLORS[val] + "20",
                    }
                  : {
                      borderColor: "#334155",
                      color: "#94A3B8",
                    }
              }
            >
              {label}
            </button>
          ))}
        </div>
        {errors.section && (
          <p className="text-xs text-red-400 mt-1">{errors.section}</p>
        )}
      </div>

      {/* Duration */}
      <div>
        <p className="label">Estimated Duration</p>
        <div className="flex flex-wrap gap-2 mb-2">
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.value}
              onClick={() => onChange("duration_minutes", p.value)}
              className={`px-3 py-1.5 rounded-lg text-sm
                transition-colors font-medium
                ${
                  form.duration_minutes === p.value
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Input
          type="number"
          value={form.duration_minutes || ""}
          min={1}
          max={480}
          onChange={(e) => onChange("duration_minutes", Number(e.target.value))}
          placeholder="Custom minutes (e.g. 25)"
        />
      </div>

      {/* Icon Picker */}
      <div>
        <p className="label">Icon</p>
        <div className="flex flex-wrap gap-1.5">
          {ICONS.map((icon) => (
            <button
              key={icon}
              onClick={() => onChange("icon", icon)}
              className={`text-2xl p-1.5 rounded-lg transition-all
                ${
                  form.icon === icon
                    ? "bg-indigo-900 ring-2 ring-indigo-500 scale-110"
                    : "hover:bg-slate-800"
                }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* Color Picker */}
      <div>
        <p className="label">Color</p>
        <div className="flex gap-2 flex-wrap">
          {[
            "#EF4444",
            "#F97316",
            "#EAB308",
            "#22C55E",
            "#10B981",
            "#3B82F6",
            "#6366F1",
            "#8B5CF6",
            "#EC4899",
            "#14B8A6",
            "#F59E0B",
            "#64748B",
          ].map((c) => (
            <button
              key={c}
              onClick={() => onChange("color", c)}
              className={`w-8 h-8 rounded-full transition-transform
                ${
                  form.color === c
                    ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110"
                    : "hover:scale-105"
                }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {/* Category and Priority */}
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Category"
          value={form.category_id || ""}
          options={catOptions}
          onChange={(e) => onChange("category_id", e.target.value || null)}
        />
        <Select
          label="Priority"
          value={form.priority}
          options={PRIORITY_OPTIONS}
          onChange={(e) => onChange("priority", e.target.value)}
        />
      </div>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Start Date *"
          type="date"
          value={form.start_date}
          error={errors.start_date}
          onChange={(e) => onChange("start_date", e.target.value)}
        />
        <Input
          label="End Date (optional)"
          type="date"
          value={form.end_date || ""}
          onChange={(e) => onChange("end_date", e.target.value)}
        />
      </div>

      {/* Times */}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Reminder Time"
          type="time"
          value={form.reminder_time || ""}
          onChange={(e) => onChange("reminder_time", e.target.value)}
        />
        <Input
          label="Scheduled Time (timeline)"
          type="time"
          value={form.scheduled_time || ""}
          onChange={(e) => onChange("scheduled_time", e.target.value)}
        />
      </div>

      {/* Reminder Time */}
      <div>
        <label className="label">⏰ Reminder Time (optional)</label>
        <input
          type="time"
          value={form.reminder_time || ""}
          onChange={(e) => onChange("reminder_time", e.target.value)}
          className="input-field w-full"
        />
        {form.reminder_time && (
          <p className="text-xs text-slate-400 mt-1">
            You will be reminded at {formatReminderTime(form.reminder_time)} if
            not yet completed
          </p>
        )}
      </div>

      {/* Tags */}
      <Input
        label="Tags (comma separated)"
        value={(form.tags || []).join(", ")}
        onChange={(e) =>
          onChange(
            "tags",
            e.target.value
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          )
        }
        placeholder="e.g. morning, health, focus"
      />
    </div>
  );
}
