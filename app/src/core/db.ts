// Supabase database (Final plan Step 3): save / load participants, sessions, trips,
// trip events, test trials and test results.
//
// How saving works (so nothing is lost when offline):
//   1. every row is first put in a queue in localStorage ('drivesafe-db-queue');
//   2. syncQueue() uploads the queue in order, oldest first;
//   3. a row is removed from the queue only after Supabase has accepted it.
// If the internet is down, the rows simply wait and are sent when the browser
// fires the 'online' event (or on the next save / app start).
// Trip History still uses tripStore.ts (localStorage) and keeps working without Supabase.
import { createClient } from '@supabase/supabase-js'
import type { Trip } from './trip'

// ---------- Row types (same columns as supabase/schema.sql) ----------

export type ParticipantRow = {
  id: string
  code: string // e.g. "P01" — never a real name
  glasses: boolean
  beard: boolean
  head_covering: boolean
  notes: string | null
}

export type SessionRow = {
  id: string
  participant_id: string
  device: string | null
  lighting: string | null
  lux: number | null
  eyewear: string | null
  passenger: boolean
  driver_side: 'left' | 'right' | null // passenger sessions: the driver's seat (truth for driver selection)
  created_at: string // ISO date-time
}

export type TripRow = {
  id: string
  session_id: string | null // null = a normal drive, not a test session
  started_at: string
  ended_at: string
  totals: Trip['totals']
  summary: Trip['summary']
}

export type TripEventRow = {
  id: string // trip id + "-" + event index
  trip_id: string
  type: string
  start_s: number
  end_s: number | null
  duration_s: number
  speed_kmh: number | null
  max_risk: number
  message: string | null
  speech_delay_s: number | null // warnings: decision -> voice start
}

export type TestTrialRow = {
  id: string
  session_id: string
  trial: string
  detector: string
  expected: string
  detected: string | null
  cue_t: number
  end_t: number | null // end of the trial window
  event_t: number | null
  delay_s: number | null
  warning_delay_s: number | null // voice start − event start (true positives)
}

export type TestResultRow = {
  id: string
  session_id: string | null
  condition: string | null
  detector: string
  tp: number
  fp: number
  fn: number
  tn: number
  accuracy: number | null
  precision: number | null
  recall: number | null
  f1: number | null
  mean_delay: number | null
}

type TableName = 'participants' | 'sessions' | 'trips' | 'trip_events' | 'test_trials' | 'test_results'
type QueueItem = { table: TableName; row: { id: string } }

// ---------- Supabase client ----------

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

// Only created when both keys are in app/.env; otherwise the app works offline-only.
const supabase =
  SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
    : null

export function isDbConfigured(): boolean {
  return supabase !== null
}

// ---------- Local queue (localStorage) ----------

const QUEUE_KEY = 'drivesafe-db-queue'
// Rows the database refused because the row itself is wrong (e.g. its participant is missing).
// Kept here so the data is not lost, and so one bad row cannot block the whole queue forever.
const REJECTED_KEY = 'drivesafe-db-rejected'

function readList(key: string): QueueItem[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeList(key: string, list: QueueItem[]): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(list))
    return true
  } catch {
    return false // storage full or blocked
  }
}

export function loadQueue(): QueueItem[] {
  return readList(QUEUE_KEY)
}

// Number of rows still waiting to be uploaded
export function queuedCount(): number {
  return loadQueue().length
}

function addToQueue(items: QueueItem[]): boolean {
  const saved = writeList(QUEUE_KEY, [...loadQueue(), ...items])
  if (!saved) console.warn('Database queue: could not save to localStorage (storage full or blocked)')
  return saved
}

// ---------- Upload ----------

let syncing = false

// Uploads the queue in order. Stops at the first temporary failure (no internet,
// wrong key, missing table or column, server error), so a child row (e.g. a trip event) is never
// sent before its parent row (the trip). Returns how many rows were uploaded.
export async function syncQueue(): Promise<number> {
  if (!supabase || syncing || !navigator.onLine) return 0
  syncing = true
  let uploaded = 0
  try {
    while (true) {
      const queue = loadQueue()
      if (queue.length === 0) break
      const item = queue[0]

      // ignoreDuplicates: a row whose id is already in the table is skipped, not changed,
      // so sending the same row twice (e.g. after a lost reply) is harmless.
      const { error, status } = await supabase
        .from(item.table)
        .upsert(item.row, { onConflict: 'id', ignoreDuplicates: true })

      if (error) {
        // PostgreSQL error classes: 22 = invalid data, 23 = a rule broken (e.g. missing participant).
        // Then the row itself is wrong and will never be accepted: move it aside (not deleted)
        // and carry on. (A missing table or column is a setup problem: the row waits instead.)
        if (/^2[23]/.test(error.code ?? '')) {
          console.warn(`Database: ${item.table} row ${item.row.id} was refused and set aside:`, error.message)
          writeList(REJECTED_KEY, [...readList(REJECTED_KEY), item])
        } else {
          // Anything else is temporary or a setup problem: keep the row and try later.
          console.warn(`Database: upload paused (status ${status}): ${error.message}`)
          break
        }
      } else {
        uploaded++
      }
      // Saves only add to the end of the queue, so the first item is still the one just sent.
      writeList(QUEUE_KEY, loadQueue().slice(1))
    }
  } finally {
    syncing = false
  }
  return uploaded
}

// Called once from main.tsx: upload anything left from before, and again whenever
// the internet comes back.
export function startDbSync() {
  if (!supabase) return
  void syncQueue()
  window.addEventListener('online', () => void syncQueue())
}

// ---------- Save helpers ----------
// Each one queues the rows (instant, works offline) and then tries to upload in the background.
// They return false only if the rows could not even be stored locally.

function saveRows(table: TableName, rows: { id: string }[]): boolean {
  const queued = addToQueue(rows.map((row) => ({ table, row })))
  void syncQueue()
  return queued
}

export function saveParticipant(participant: ParticipantRow): boolean {
  return saveRows('participants', [participant])
}

export function saveSession(session: SessionRow): boolean {
  return saveRows('sessions', [session])
}

// A trip's events as trip_events rows (also used for events.csv in sessionLog.ts)
export function tripEventRows(trip: Trip): TripEventRow[] {
  return trip.events.map((event, index) => ({
    id: `${trip.id}-${index}`,
    trip_id: trip.id,
    type: event.type,
    start_s: event.start,
    end_s: event.end,
    duration_s: event.duration,
    speed_kmh: event.speedKmh,
    max_risk: event.maxRisk,
    message: event.message ?? null,
    speech_delay_s: event.speechDelay ?? null,
  }))
}

// A trip and its events. The 1-per-second samples are not uploaded (too big);
// they stay in History and in the CSV / JSON export.
export function saveTripToDb(trip: Trip, sessionId: string | null): boolean {
  const tripRow: TripRow = {
    id: trip.id,
    session_id: sessionId,
    started_at: trip.startedAt,
    ended_at: trip.endedAt,
    totals: trip.totals,
    summary: trip.summary,
  }
  const eventRows = tripEventRows(trip)
  // The trip goes first: its events can only be stored once the trip exists.
  const queued = addToQueue([
    { table: 'trips', row: tripRow },
    ...eventRows.map((row): QueueItem => ({ table: 'trip_events', row })),
  ])
  void syncQueue()
  return queued
}

export function saveTestTrials(trials: TestTrialRow[]): boolean {
  return saveRows('test_trials', trials)
}

export function saveTestResults(results: TestResultRow[]): boolean {
  return saveRows('test_results', results)
}

// ---------- Load helpers ----------
// Rows from Supabase + rows still waiting in the local queue (not uploaded yet).
// Offline or not configured → only the queued rows, so the app can still show what it saved.

async function loadRows<Row extends { id: string }>(
  table: TableName,
  filter?: { column: string; value: string },
): Promise<Row[]> {
  const queued = loadQueue()
    .filter((item) => item.table === table)
    .map((item) => item.row as Row)
    .filter((row) => !filter || (row as Record<string, unknown>)[filter.column] === filter.value)

  if (!supabase) return queued
  let query = supabase.from(table).select('*')
  if (filter) query = query.eq(filter.column, filter.value)
  const { data, error } = await query
  if (error) {
    console.warn(`Database: could not load ${table}, showing local rows only:`, error.message)
    return queued
  }
  const cloud = (data ?? []) as Row[]
  const cloudIds = new Set(cloud.map((row) => row.id))
  return [...cloud, ...queued.filter((row) => !cloudIds.has(row.id))]
}

export function loadParticipants(): Promise<ParticipantRow[]> {
  return loadRows<ParticipantRow>('participants')
}

export function loadSessions(participantId?: string): Promise<SessionRow[]> {
  return loadRows<SessionRow>('sessions', participantId ? { column: 'participant_id', value: participantId } : undefined)
}

export function loadDbTrips(sessionId?: string): Promise<TripRow[]> {
  return loadRows<TripRow>('trips', sessionId ? { column: 'session_id', value: sessionId } : undefined)
}

export function loadTripEvents(tripId: string): Promise<TripEventRow[]> {
  return loadRows<TripEventRow>('trip_events', { column: 'trip_id', value: tripId })
}

export function loadTestTrials(sessionId?: string): Promise<TestTrialRow[]> {
  return loadRows<TestTrialRow>('test_trials', sessionId ? { column: 'session_id', value: sessionId } : undefined)
}

export function loadTestResults(sessionId?: string): Promise<TestResultRow[]> {
  return loadRows<TestResultRow>('test_results', sessionId ? { column: 'session_id', value: sessionId } : undefined)
}
