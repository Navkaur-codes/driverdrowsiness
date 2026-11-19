// Final plan Step 4: a test session's log saved as files.
//   session.json  participant, session conditions, trip settings / calibration / totals / summary
//   trials.csv    one row per spoken cue (test_trials)
//   events.csv    the trip's events (trip_events)
//   samples.csv   the 1-per-second time series (same columns as the trip CSV export)
//   results.csv   TP / FP / FN / TN and the metrics per detector (test_results)
// On the dev server the files are written to evaluation/results/<participant>/<session-id>/
// (see saveLogEndpoint() in vite.config.ts). Without it (deployed app) they are downloaded.
import type { Trip } from './trip'
import { csvCell, downloadFile, tripToCsv } from './tripStore'
import { tripEventRows, type ParticipantRow, type SessionRow, type TestResultRow, type TestTrialRow } from './db'

export type SessionLog = {
  participant: ParticipantRow
  session: SessionRow
  trip: Trip | null // null if the session ended before a trip was recorded
  trials: TestTrialRow[]
  results: TestResultRow[]
}

// Rows of objects → CSV text, with the given columns in that order
function rowsToCsv<Row extends object>(rows: Row[], columns: (keyof Row)[]): string {
  const lines = rows.map((row) => columns.map((column) => csvCell(row[column])).join(','))
  return [columns.join(','), ...lines].join('\n')
}

// The 5 files as { file name: text }
export function buildSessionLogFiles(log: SessionLog): Record<string, string> {
  const { participant, session, trip, trials, results } = log
  const sessionInfo = {
    participant,
    session,
    trip: trip && {
      id: trip.id,
      startedAt: trip.startedAt,
      endedAt: trip.endedAt,
      settings: trip.settings,
      calibration: trip.calibration,
      totals: trip.totals,
      summary: trip.summary,
    },
  }
  return {
    'session.json': JSON.stringify(sessionInfo, null, 2),
    'trials.csv': rowsToCsv(trials, ['id', 'session_id', 'trial', 'detector', 'expected', 'detected', 'cue_t', 'end_t', 'event_t', 'delay_s', 'warning_delay_s']),
    'events.csv': rowsToCsv(trip ? tripEventRows(trip) : [], [
      'id', 'trip_id', 'type', 'start_s', 'end_s', 'duration_s', 'speed_kmh', 'max_risk', 'message', 'speech_delay_s',
    ]),
    'samples.csv': trip ? tripToCsv(trip) : '',
    'results.csv': rowsToCsv(results, [
      'id', 'session_id', 'condition', 'detector', 'tp', 'fp', 'fn', 'tn',
      'accuracy', 'precision', 'recall', 'f1', 'mean_delay',
    ]),
  }
}

// Folder names on the laptop may only use letters, digits, - and _
function safeName(text: string): string {
  return text.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64) || 'unknown'
}

// Saves the files into the project (dev server) or, if that is not possible, downloads them.
// Returns where they went, so the page can tell the user.
export async function saveSessionLog(log: SessionLog): Promise<'project' | 'download'> {
  const files = buildSessionLogFiles(log)
  const participant = safeName(log.participant.code)
  const sessionId = safeName(log.session.id)
  try {
    const response = await fetch('/api/save-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participant, sessionId, files }),
    })
    const answer = await response.json() // the deployed app has no endpoint → not JSON → catch
    if (response.ok && answer.ok) return 'project'
    console.warn('Session log: the dev server refused the files:', answer.error)
  } catch {
    // no dev server (deployed app) or no connection to the laptop
  }
  for (const [name, content] of Object.entries(files)) {
    const type = name.endsWith('.json') ? 'application/json' : 'text/csv'
    downloadFile(`drivesafe-${participant}-${sessionId}-${name}`, content, type)
  }
  return 'download'
}

// Results page tables (Final plan Step 6) → evaluation/results/summary/<name>.csv on the dev server,
// otherwise downloaded. files = { 'per-detector.csv': text, ... }
export async function saveResultFiles(files: Record<string, string>): Promise<'project' | 'download'> {
  try {
    const response = await fetch('/api/save-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files }),
    })
    const answer = await response.json()
    if (response.ok && answer.ok) return 'project'
  } catch {
    // no dev server (deployed app)
  }
  for (const [name, content] of Object.entries(files)) downloadFile(`drivesafe-results-${name}`, content, 'text/csv')
  return 'download'
}
