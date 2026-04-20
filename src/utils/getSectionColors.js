/**
 * getSectionColors.js
 *
 * Returns the effective SECTION_COLORS object, merging any
 * custom colors saved in settings over the defaults.
 *
 * Usage:
 *   import { getSectionColors, getSectionColor } from '../../utils/getSectionColors'
 *
 *   // Get all section colors (as an object like SECTION_COLORS)
 *   const colors = getSectionColors(settings)
 *
 *   // Get one section color
 *   const color = getSectionColor(settings, 'have_to_do')
 */

import { SECTION_COLORS } from './constants'

/**
 * Returns merged section colors object
 * @param {object} settings — from useAppStore
 * @returns {{ have_to_do: string, need_to_do: string, would_do: string }}
 */
export function getSectionColors(settings) {
  const custom = settings?.sectionColors || {}
  return {
    ...SECTION_COLORS,
    ...custom,
  }
}

/**
 * Returns color for a single section key
 * @param {object} settings — from useAppStore
 * @param {string} sectionKey — 'have_to_do' | 'need_to_do' | 'would_do'
 * @returns {string} hex color
 */
export function getSectionColor(settings, sectionKey) {
  return (
    settings?.sectionColors?.[sectionKey] ||
    SECTION_COLORS[sectionKey] ||
    '#6366f1'
  )
}