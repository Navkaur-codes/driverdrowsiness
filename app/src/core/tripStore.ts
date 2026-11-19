// Trip History (saved in the browser's localStorage) and CSV / JSON export.
import { CONFIG } from './config'
import type { Trip, TripSample } from './trip'

const STORAGE_KEY = 'drivesafe-trips'

// Short unique id, e.g. "mfx3k2a9-4fz1"
export function createTripId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

// All saved trips, newest first. Broken or blocked storage -> empty list.
export function loadTrips(): Trip[] {
  try {
    const trips = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(trips) ? trips : []
  } catch {
    return []
  }
}

export function getTrip(id: string): Trip | null {
  return loadTrips().find((trip) => trip.id === id) ?? null
}

// Save a trip at the top of History, keeping only the last MAX_SAVED_TRIPS.
// If the browser says the storage is full, the oldest trips are dropped until it fits.
// Returns false if even this trip alone cannot be saved (the report and export still work).
export function saveTrip(trip: Trip): boolean {
  let trips = [trip, ...loadTrips().filter((t) => t.id !== trip.id)].slice(0, CONFIG.MAX_SAVED_TRIPS)
  while (trips.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trips))
      return true
    } catch {
      if (trips.length === 1) return false // even the new trip alone does not fit
      trips = trips.slice(0, -1) // drop the oldest and try again
    }
  }
  return false
}

export function deleteTrip(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loadTrips().filter((trip) => trip.id !== id)))
  } catch {
    // storage blocked: nothing to delete
  }
}

// Removes every saved trip (Settings → Your data → Delete all trips)
export function deleteAllTrips() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // storage blocked: nothing to delete
  }
}

// How much browser storage the saved trips use, in kB (one character ≈ 1 byte for this JSON)
export function tripsStorageKb(): number {
  try {
    return Math.round((localStorage.getItem(STORAGE_KEY)?.length ?? 0) / 1024)
  } catch {
    return 0
  }
}

// ---------- Export ----------

const CSV_COLUMNS: (keyof TripSample)[] = [
  't', 'ear', 'mar', 'closedSeconds', 'perclos', 'yawning', 'yaw', 'pitch', 'attention',
  'phoneVisible', 'phoneUse', 'speedKmh', 'overspeed', 'riskScore', 'riskLevel', 'topFactor',
  'fps', 'frameMs', 'yoloMs', 'numFaces', 'faceX', 'driverCorrect', 'blinkRate', 'brightness',
]

// One CSV cell: empty for null, quoted if it contains a comma or quote
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// Time series as CSV: one row per sample (opens in Excel / Google Sheets / Python pandas)
export function tripToCsv(trip: Trip): string {
  const rows = trip.samples.map((sample) => CSV_COLUMNS.map((column) => csvCell(sample[column])).join(','))
  return [CSV_COLUMNS.join(','), ...rows].join('\n')
}

// Whole trip (settings, calibration, summary, events, samples) as JSON
export function tripToJson(trip: Trip): string {
  return JSON.stringify(trip, null, 2)
}

// All saved trips in one JSON file (an array of trips, newest first) — the whole dataset at once
export function allTripsToJson(trips: Trip[]): string {
  return JSON.stringify(trips, null, 2)
}

// e.g. "drivesafe-all-trips-2026-10-07.json"
export function allTripsFileName(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `drivesafe-all-trips-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`
}

// e.g. "drivesafe-trip-2026-10-06-1430.csv"
export function tripFileName(trip: Trip, extension: 'csv' | 'json' | 'pdf'): string {
  const d = new Date(trip.startedAt)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `drivesafe-trip-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${extension}`
}

// Let the browser save a text file
export function downloadFile(fileName: string, content: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
