// Data types for a recorded trip (Phase 5).
// A trip = settings used + time series (samples) + events + totals collected while driving + summary.
import type { AttentionState, CalibrationState, RiskFactor, RiskLevel } from './signals'

// Events counted in the report (each has a safety penalty in config.ts)
export type CountedEventType = 'eye_closure' | 'drowsiness' | 'yawn' | 'distraction' | 'phone_use' | 'overspeed'
export type TripEventType = CountedEventType | 'warning'

export const COUNTED_EVENT_TYPES: CountedEventType[] = ['eye_closure', 'drowsiness', 'yawn', 'distraction', 'phone_use', 'overspeed']

// One event, with exact times in seconds since the trip started
export type TripEvent = {
  type: TripEventType
  start: number
  end: number | null // null = still going when the trip ended
  duration: number // seconds
  speedKmh: number | null // speed when it started
  maxRisk: number // highest risk score while it lasted
  message?: string // for 'warning' events: what was said
}

// One row of the time series (recorded once per LOG_INTERVAL_MS)
export type TripSample = {
  t: number // seconds since trip start
  ear: number | null
  mar: number | null
  closedSeconds: number
  perclos: number
  yawning: boolean
  yaw: number | null
  pitch: number | null
  attention: AttentionState
  phoneVisible: boolean
  phoneUse: boolean
  speedKmh: number | null
  overspeed: boolean
  riskScore: number
  riskLevel: RiskLevel
  topFactor: RiskFactor | null
}

// Totals collected continuously (every frame) by the logger — more exact than the 1/s samples
export type TripTotals = {
  durationSeconds: number
  distanceKm: number
  avgSpeedKmh: number
  maxSpeedKmh: number
  totalOverspeedSeconds: number
  attentionScore: number // % of trip time looking at the road
  warningsGiven: number
  riskPointSeconds: Record<RiskFactor, number> // sum of (points x seconds) per factor
  levelSeconds: Record<RiskLevel, number> // seconds spent at each risk level
  riskScoreSeconds: number // sum of (risk score x seconds), for the average
}

// Everything the Trip Report shows (computed by tripStats.ts)
export type TripSummary = {
  durationSeconds: number
  distanceKm: number
  avgSpeedKmh: number
  maxSpeedKmh: number
  totalOverspeedSeconds: number
  counts: Record<CountedEventType, number>
  warningsGiven: number
  attentionScore: number
  averageRisk: number // time-weighted average risk score (0–100)
  levelPercent: Record<RiskLevel, number> // % of trip time at each level
  mostSignificantFactor: RiskFactor | null
  eventPenalty: number // total points removed for events
  safetyScore: number // 0–100
}

export type Trip = {
  id: string
  startedAt: string // ISO date-time
  endedAt: string
  settings: { speedLimitKmh: number } // older saved trips may also contain speedSource (ignored)
  calibration: { state: CalibrationState; earThreshold: number; marThreshold: number }
  samples: TripSample[]
  events: TripEvent[]
  totals: TripTotals
  summary: TripSummary
}
