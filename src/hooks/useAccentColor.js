import { useEffect } from 'react'
import { useAppStore } from '../store/index'
import { getGlobalAccentColor } from '../utils/habitColors'

export function useAccentColor() {
  const settings = useAppStore(s => s.settings)

  useEffect(() => {
    const hex = getGlobalAccentColor(settings)

    // Set CSS variable on root
    document.documentElement.style.setProperty(
      '--accent', hex
    )

    // Also set RGB components for opacity variants
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    document.documentElement.style.setProperty(
      '--accent-rgb', `${r}, ${g}, ${b}`
    )
  }, [settings.globalAccentColor])

  return getGlobalAccentColor(settings)
}