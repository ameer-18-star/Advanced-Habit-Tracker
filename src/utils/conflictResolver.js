import { differenceInSeconds } from 'date-fns'

/**
 * Compare two backup datasets and return a conflict report.
 * 
 * For each table we produce three buckets:
 *   conflicts     — same id exists in both but data differs
 *   incomingOnly  — id exists only in the backup being imported
 *   currentOnly   — id exists only in the current DB
 *   clean         — identical in both, no action needed
 */

const COMPARABLE_TABLES = [
  'habits',
  'completions',
  'categories',
  'timer_sessions',
]

function recordsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function getLabel(record, table) {
  if (table === 'habits')        return record.name      || record.id
  if (table === 'completions')   return `${record.habit_id?.slice(0,6)} — ${record.scheduled_date}`
  if (table === 'categories')    return record.name      || record.id
  if (table === 'timer_sessions') return `${record.session_type} — ${record.started_at?.slice(0,10)}`
  return record.id
}

export function analyzeConflicts(currentData, incomingData) {
  const report = {}
  let totalConflicts = 0

  for (const table of COMPARABLE_TABLES) {
    const currentArr  = currentData[table]  || []
    const incomingArr = incomingData[table] || []

    const currentMap  = new Map(currentArr.map(r  => [r.id, r]))
    const incomingMap = new Map(incomingArr.map(r => [r.id, r]))

    const conflicts    = []
    const incomingOnly = []
    const currentOnly  = []

    // Check all incoming records
    for (const [id, incomingRecord] of incomingMap) {
      if (currentMap.has(id)) {
        const currentRecord = currentMap.get(id)
        if (!recordsEqual(currentRecord, incomingRecord)) {
          conflicts.push({
            id,
            label:    getLabel(incomingRecord, table),
            current:  currentRecord,
            incoming: incomingRecord,
            // Default resolution — prefer current
            resolution: 'current',
          })
          totalConflicts++
        }
        // else identical — clean, skip
      } else {
        incomingOnly.push({
          id,
          label:   getLabel(incomingRecord, table),
          record:  incomingRecord,
          // Default — include new records from backup
          include: true,
        })
      }
    }

    // Check what current has that incoming doesn't
    for (const [id, currentRecord] of currentMap) {
      if (!incomingMap.has(id)) {
        currentOnly.push({
          id,
          label:  getLabel(currentRecord, table),
          record: currentRecord,
          // Default — keep existing records
          keep: true,
        })
      }
    }

    report[table] = { conflicts, incomingOnly, currentOnly }
  }

  // Settings is always a merge — include both
  report.settings  = {
    current:  currentData.settings  || {},
    incoming: incomingData.settings || {},
    // Default — keep current settings
    resolution: 'current',
  }

  report.templates = {
    incoming: incomingData.templates || [],
    current:  currentData.templates  || [],
  }

  report.totalConflicts = totalConflicts
  return report
}

/**
 * Apply user resolutions to produce the final merged dataset
 * that will be written to the DB.
 */
export function applyResolutions(currentData, incomingData, report) {
  const merged = {}

  for (const table of COMPARABLE_TABLES) {
    const currentArr  = currentData[table]  || []
    const incomingArr = incomingData[table] || []
    const tableReport = report[table]

    const currentMap  = new Map(currentArr.map(r  => [r.id, r]))
    const incomingMap = new Map(incomingArr.map(r => [r.id, r]))

    const result = []

    // 1. All records identical in both — keep as-is
    for (const [id, currentRecord] of currentMap) {
      const incomingRecord = incomingMap.get(id)
      if (incomingRecord && recordsEqual(currentRecord, incomingRecord)) {
        result.push(currentRecord)
      }
    }

    // 2. Conflicts — apply per-record resolution
    for (const conflict of tableReport.conflicts) {
      if (conflict.resolution === 'incoming') {
        result.push(conflict.incoming)
      } else {
        result.push(conflict.current)
      }
    }

    // 3. Incoming only — include if flagged
    for (const item of tableReport.incomingOnly) {
      if (item.include) result.push(item.record)
    }

    // 4. Current only — keep if flagged
    for (const item of tableReport.currentOnly) {
      if (item.keep) result.push(item.record)
    }

    merged[table] = result
  }

  // Settings — apply resolution
  merged.settings = report.settings.resolution === 'incoming'
    ? report.settings.incoming
    : report.settings.current

  // Templates — always merge both, deduplicate by id
  const tMap = new Map()
  ;[
    ...(currentData.templates  || []),
    ...(incomingData.templates || []),
  ].forEach(t => tMap.set(t.id, t))
  merged.templates = Array.from(tMap.values())

  return merged
}