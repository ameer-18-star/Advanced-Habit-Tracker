/**
 * Timer sounds using Web Audio API only — no external files.
 * Each sound is synthesized from oscillators and gain nodes.
 */

function getAudioContext() {
  if (typeof window === 'undefined') return null
  return new (window.AudioContext || window.webkitAudioContext)()
}

// ── Bell ─────────────────────────────────────────────────
function playBell(ctx) {
  const oscillator = ctx.createOscillator()
  const gainNode   = ctx.createGain()

  oscillator.connect(gainNode)
  gainNode.connect(ctx.destination)

  oscillator.type      = 'sine'
  oscillator.frequency.setValueAtTime(880, ctx.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(
    440, ctx.currentTime + 1.5
  )

  gainNode.gain.setValueAtTime(0.8, ctx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(
    0.001, ctx.currentTime + 2
  )

  oscillator.start(ctx.currentTime)
  oscillator.stop(ctx.currentTime + 2)
}

// ── Chime ────────────────────────────────────────────────
function playChime(ctx) {
  const notes    = [523, 659, 784, 1047]
  const spacing  = 0.18

  notes.forEach((freq, i) => {
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, ctx.currentTime)

    const start = ctx.currentTime + i * spacing
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.6, start + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.8)

    osc.start(start)
    osc.stop(start + 0.8)
  })
}

// ── Gong ─────────────────────────────────────────────────
function playGong(ctx) {
  const frequencies = [110, 220, 330]

  frequencies.forEach((freq, i) => {
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.type = i === 0 ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(freq, ctx.currentTime)

    gain.gain.setValueAtTime(0.5 - i * 0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(
      0.001, ctx.currentTime + 3
    )

    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 3)
  })
}

// ── Soft Beep ────────────────────────────────────────────
function playSoftBeep(ctx) {
  const times = [0, 0.3, 0.6]

  times.forEach(offset => {
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, ctx.currentTime + offset)

    const t = ctx.currentTime + offset
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.4, t + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25)

    osc.start(t)
    osc.stop(t + 0.25)
  })
}

// ── Fanfare ──────────────────────────────────────────────
function playFanfare(ctx) {
  const melody = [
    { freq: 523, start: 0,    dur: 0.15 },
    { freq: 659, start: 0.15, dur: 0.15 },
    { freq: 784, start: 0.3,  dur: 0.15 },
    { freq: 784, start: 0.45, dur: 0.15 },
    { freq: 1047, start: 0.6, dur: 0.4  },
  ]

  melody.forEach(note => {
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.type = 'square'
    osc.frequency.setValueAtTime(
      note.freq, ctx.currentTime + note.start
    )

    const t = ctx.currentTime + note.start
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.3, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(
      0.001, t + note.dur
    )

    osc.start(t)
    osc.stop(t + note.dur)
  })
}

// ── Main play function ────────────────────────────────────
export function playTimerSound(soundId) {
  if (soundId === 'silent') return

  try {
    const ctx = getAudioContext()
    if (!ctx) return

    // Resume context if suspended (browser autoplay policy)
    const resume = ctx.state === 'suspended'
      ? ctx.resume()
      : Promise.resolve()

    resume.then(() => {
      switch (soundId) {
        case 'bell':      playBell(ctx);     break
        case 'chime':     playChime(ctx);    break
        case 'gong':      playGong(ctx);     break
        case 'soft_beep': playSoftBeep(ctx); break
        case 'fanfare':   playFanfare(ctx);  break
        default:          playBell(ctx);     break
      }
    })
  } catch (err) {
    console.warn('Timer sound error:', err)
  }
}

export const TIMER_SOUNDS = [
  {
    id:    'bell',
    label: 'Bell',
    icon:  '🔔',
    desc:  'Classic single bell tone',
  },
  {
    id:    'chime',
    label: 'Chime',
    icon:  '🎵',
    desc:  'Ascending four-note chime',
  },
  {
    id:    'gong',
    label: 'Gong',
    icon:  '🥁',
    desc:  'Deep resonant gong strike',
  },
  {
    id:    'soft_beep',
    label: 'Soft Beep',
    icon:  '📳',
    desc:  'Three gentle beeps',
  },
  {
    id:    'fanfare',
    label: 'Fanfare',
    icon:  '🎺',
    desc:  'Short victory melody',
  },
  {
    id:    'silent',
    label: 'Silent',
    icon:  '🔇',
    desc:  'No sound on completion',
  },
]