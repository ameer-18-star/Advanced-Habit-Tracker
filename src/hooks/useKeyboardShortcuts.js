import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/index'

export function useKeyboardShortcuts({ onToggleHelp }) {
  const navigate      = useNavigate()
  const setSelectedDate = useAppStore(s => s.setSelectedDate)
  const selectedDate    = useAppStore(s => s.selectedDate)

  useEffect(() => {
    function handleKeyDown(e) {
      // Ignore when typing in inputs, textareas, selects
      const tag = e.target.tagName.toLowerCase()
      if (
        tag === 'input'    ||
        tag === 'textarea' ||
        tag === 'select'   ||
        e.target.isContentEditable
      ) return

      // Ignore modifier combos except shift
      if (e.ctrlKey || e.metaKey || e.altKey) return

      switch (e.key) {
        // ── Navigation ──────────────────────────────
        case 'n':
        case 'N':
          e.preventDefault()
          navigate('/add-habit')
          break

        case 't':
        case 'T':
          e.preventDefault()
          navigate('/')
          break

        case 's':
        case 'S':
          e.preventDefault()
          navigate('/statistics')
          break

        case 'm':
        case 'M':
          e.preventDefault()
          navigate('/timer')
          break

        case 'g':
        case 'G':
          e.preventDefault()
          navigate('/settings')
          break

        // ── Date navigation ──────────────────────────
        case 'ArrowLeft': {
          e.preventDefault()
          const prev = new Date(selectedDate + 'T00:00:00')
          prev.setDate(prev.getDate() - 1)
          setSelectedDate(prev.toISOString().split('T')[0])
          break
        }

        case 'ArrowRight': {
          e.preventDefault()
          const next = new Date(selectedDate + 'T00:00:00')
          next.setDate(next.getDate() + 1)
          // Don't go past today
          const today = new Date().toISOString().split('T')[0]
          const nextStr = next.toISOString().split('T')[0]
          if (nextStr <= today) setSelectedDate(nextStr)
          break
        }

        // ── Go to today ──────────────────────────────
        case 'ArrowUp':
        case 'Home': {
          e.preventDefault()
          const today = new Date().toISOString().split('T')[0]
          setSelectedDate(today)
          navigate('/')
          break
        }

        // ── Escape — close modals ────────────────────
        case 'Escape':
          // Modals listen for their own escape — this is
          // a fallback that blurs any focused element
          e.preventDefault()
          document.activeElement?.blur()
          break

        // ── Help overlay ─────────────────────────────
        case '?':
          e.preventDefault()
          onToggleHelp?.()
          break

        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [navigate, selectedDate, setSelectedDate, onToggleHelp])
}