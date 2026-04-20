import { useState, useEffect, useRef } from 'react'
import { useAppStore } from '../../store/index'

// ─── helpers ────────────────────────────────────────────────────────────────

function parseTime(str) {
  const [h, m] = str.split(':').map(Number)
  return { h, m }
}

function getSecondsUntil(targetHHMM) {
  const now = new Date()
  const { h, m } = parseTime(targetHHMM)
  const target = new Date(now)
  target.setHours(h, m, 0, 0)
  if (target <= now) target.setDate(target.getDate() + 1)
  return Math.max(0, Math.floor((target - now) / 1000))
}

function formatCountdown(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatClock(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function getDayProgress(dayStart, dayEnd) {
  const now = new Date()
  const startT = parseTime(dayStart)
  const endT = parseTime(dayEnd)
  const startMs = startT.h * 3600 + startT.m * 60
  const endMs = endT.h * 3600 + endT.m * 60
  const nowMs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  const total = endMs - startMs
  const elapsed = Math.max(0, Math.min(total, nowMs - startMs))
  return total > 0 ? elapsed / total : 0
}

function getPhaseLabel(dayStart, dayEnd, settings) {
  const now = new Date()
  const nowMs = now.getHours() * 3600 + now.getMinutes() * 60
  const startMs = parseTime(dayStart).h * 3600 + parseTime(dayStart).m * 60
  const endMs = parseTime(dayEnd).h * 3600 + parseTime(dayEnd).m * 60

  if (nowMs < startMs) return { label: 'Day hasn\'t started', phase: 'pre', countdown: getSecondsUntil(dayStart) }
  if (nowMs >= endMs)  return { label: 'Day has ended', phase: 'post', countdown: 0 }
  
  const remaining = getSecondsUntil(dayEnd)
  const progress = getDayProgress(dayStart, dayEnd)
  
  if (progress < 0.33) return { label: 'Morning', phase: 'morning', countdown: remaining }
  if (progress < 0.66) return { label: 'Afternoon', phase: 'afternoon', countdown: remaining }
  return { label: 'Evening', phase: 'evening', countdown: remaining }
}

const PHASE_COLORS = {
  pre:       { ring: '#6366f1', glow: 'rgba(99,102,241,0.3)',  text: '#a5b4fc', bg: 'rgba(99,102,241,0.08)' },
  morning:   { ring: '#f59e0b', glow: 'rgba(245,158,11,0.3)',  text: '#fcd34d', bg: 'rgba(245,158,11,0.08)' },
  afternoon: { ring: '#10b981', glow: 'rgba(16,185,129,0.3)',  text: '#6ee7b7', bg: 'rgba(16,185,129,0.08)' },
  evening:   { ring: '#8b5cf6', glow: 'rgba(139,92,246,0.3)',  text: '#c4b5fd', bg: 'rgba(139,92,246,0.08)' },
  post:      { ring: '#64748b', glow: 'rgba(100,116,139,0.15)', text: '#94a3b8', bg: 'rgba(100,116,139,0.06)' },
}

// ─── SVG arc helper ─────────────────────────────────────────────────────────

function Arc({ progress, radius, stroke, color, glow }) {
  const cx = 60, cy = 60
  const r = radius
  const circ = 2 * Math.PI * r
  const dash = circ * Math.min(progress, 1)
  const gap  = circ - dash
  // start from top (−90°)
  const startAngle = -Math.PI / 2
  const x1 = cx + r * Math.cos(startAngle)
  const y1 = cy + r * Math.sin(startAngle)

  return (
    <circle
      cx={cx} cy={cy} r={r}
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeDasharray={`${dash} ${gap}`}
      strokeDashoffset={0}
      strokeLinecap="round"
      transform={`rotate(-90 ${cx} ${cy})`}
      style={{ filter: `drop-shadow(0 0 6px ${glow})`, transition: 'stroke-dasharray 1s linear' }}
    />
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function DayTimer() {
  const settings   = useAppStore(s => s.settings)
  const dayStart   = settings.dayStartTime  || '06:00'
  const dayEnd     = settings.dayEndTime    || '23:00'

  const [now, setNow]         = useState(new Date())
  const [collapsed, setCollapsed] = useState(false)

  // tick every second
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const progress    = getDayProgress(dayStart, dayEnd)
  const { label, phase, countdown } = getPhaseLabel(dayStart, dayEnd, settings)
  const colors      = PHASE_COLORS[phase]

  // hours ring = minutes of the hour progress
  const minuteProgress = (now.getMinutes() * 60 + now.getSeconds()) / 3600

  const isPre  = phase === 'pre'
  const isPost = phase === 'post'

  return (
    <div
      style={{
        background: `linear-gradient(135deg, #0f172a 0%, #1e293b 100%)`,
        border: `1px solid ${colors.ring}40`,
        borderRadius: 16,
        padding: collapsed ? '10px 16px' : '16px 20px',
        marginBottom: 16,
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* subtle bg glow */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 16, pointerEvents: 'none',
        background: `radial-gradient(ellipse at 30% 50%, ${colors.glow} 0%, transparent 70%)`,
        transition: 'background 1s ease',
      }} />

      {/* ── collapsed bar ── */}
      {collapsed ? (
        <div
          onClick={() => setCollapsed(false)}
          style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', position: 'relative' }}
        >
          {/* mini arc */}
          <svg width={28} height={28} viewBox="0 0 28 28">
            <circle cx={14} cy={14} r={11} fill="none" stroke="#1e293b" strokeWidth={3} />
            <circle
              cx={14} cy={14} r={11} fill="none"
              stroke={colors.ring} strokeWidth={3}
              strokeDasharray={`${2 * Math.PI * 11 * progress} ${2 * Math.PI * 11 * (1 - progress)}`}
              strokeLinecap="round"
              transform="rotate(-90 14 14)"
              style={{ filter: `drop-shadow(0 0 4px ${colors.glow})` }}
            />
          </svg>
          <span style={{ color: colors.text, fontSize: 13, fontWeight: 600, letterSpacing: '0.02em' }}>
            {label}
          </span>
          <span style={{ color: '#e2e8f0', fontSize: 13, fontFamily: 'monospace', marginLeft: 4 }}>
            {formatClock(now)}
          </span>
          {!isPost && (
            <span style={{ color: '#64748b', fontSize: 12, marginLeft: 'auto' }}>
              {isPre ? 'starts in ' : ''}{formatCountdown(countdown)} {!isPre && 'left'}
            </span>
          )}
          <span style={{ color: '#475569', fontSize: 11, marginLeft: 8 }}>▲</span>
        </div>
      ) : (
        /* ── expanded ── */
        <div style={{ position: 'relative' }}>
          {/* collapse btn */}
          <button
            onClick={() => setCollapsed(true)}
            style={{
              position: 'absolute', top: 0, right: 0,
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#475569', fontSize: 12, padding: '2px 6px',
              borderRadius: 6, lineHeight: 1,
            }}
            title="Collapse"
          >▼</button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>

            {/* ── SVG rings ── */}
            <div style={{ flexShrink: 0 }}>
              <svg width={120} height={120} viewBox="0 0 120 120">
                {/* bg rings */}
                <circle cx={60} cy={60} r={50} fill="none" stroke="#1e293b" strokeWidth={7} />
                <circle cx={60} cy={60} r={38} fill="none" stroke="#1e293b" strokeWidth={5} />

                {/* day progress (outer) */}
                <Arc progress={progress}       radius={50} stroke={7} color={colors.ring} glow={colors.glow} />
                {/* minute progress (inner) */}
                <Arc progress={minuteProgress} radius={38} stroke={5} color={colors.ring + '99'} glow={colors.glow} />

                {/* center clock */}
                <text x={60} y={55} textAnchor="middle" fill="#e2e8f0" fontSize={13} fontWeight="700" fontFamily="monospace">
                  {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </text>
                <text x={60} y={70} textAnchor="middle" fill="#64748b" fontSize={9} fontFamily="monospace">
                  {String(now.getSeconds()).padStart(2,'0')}s
                </text>
              </svg>
            </div>

            {/* ── info panel ── */}
            <div style={{ flex: 1, minWidth: 0 }}>

              {/* phase label */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: colors.bg, borderRadius: 8,
                padding: '3px 10px', marginBottom: 8,
              }}>
                <span style={{
                  width: 7, height: 7, borderRadius: '50%',
                  background: colors.ring,
                  boxShadow: `0 0 6px ${colors.glow}`,
                  display: 'inline-block',
                }} />
                <span style={{ color: colors.text, fontSize: 12, fontWeight: 600, letterSpacing: '0.04em' }}>
                  {label.toUpperCase()}
                </span>
              </div>

              {/* countdown */}
              {!isPost && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: '#64748b', fontSize: 11, marginBottom: 2 }}>
                    {isPre ? 'Day starts in' : 'Day ends in'}
                  </div>
                  <div style={{
                    color: colors.text, fontSize: 26, fontWeight: 800,
                    fontFamily: 'monospace', letterSpacing: '-0.02em',
                    textShadow: `0 0 20px ${colors.glow}`,
                    lineHeight: 1,
                  }}>
                    {formatCountdown(countdown)}
                  </div>
                </div>
              )}

              {isPost && (
                <div style={{ color: '#64748b', fontSize: 13, marginBottom: 10 }}>
                  Great work today! 🌙
                </div>
              )}

              {/* day progress bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: '#475569', fontSize: 10 }}>{dayStart}</span>
                  <span style={{ color: '#475569', fontSize: 10 }}>
                    {Math.round(progress * 100)}% through day
                  </span>
                  <span style={{ color: '#475569', fontSize: 10 }}>{dayEnd}</span>
                </div>
                <div style={{
                  height: 5, borderRadius: 99, background: '#1e293b',
                  position: 'relative', overflow: 'hidden',
                }}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0, bottom: 0,
                    width: `${progress * 100}%`,
                    background: `linear-gradient(90deg, ${colors.ring}99, ${colors.ring})`,
                    borderRadius: 99,
                    boxShadow: `0 0 8px ${colors.glow}`,
                    transition: 'width 1s linear',
                  }} />
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  )
}