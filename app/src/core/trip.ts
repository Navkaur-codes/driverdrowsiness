// Data types for a recorded trip (Phase 5).
// A trip = settings used + time series (samples) + events + totals collected while driving + summary.
import type { AttentionState, CalibrationState, RiskFactor, RiskLevel, WarningType } from './signals'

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
  speechDelay?: number // for 'warning' events: seconds from the warning decision to the start of speech
  warningType?: WarningType // for 'warning' events: which warning (older trips do not have it)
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
  // Final plan Step 5 (optional: older saved trips do not have them)
  fps?: number
  frameMs?: number
  yoloMs?: number | null
  numFaces?: number
  faceX?: number | null
  driverCorrect?: boolean | null
  // Final plan Step 8
  blinkRate?: number
  brightness?: number | null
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
  performance?: TripPerformance // Final plan Step 5 (older saved trips do not have it)
}

// How fast the app ran during the trip (averages of the 1-per-second samples)
export type TripPerformance = {
  avgFps: number
  avgFrameMs: number
  avgYoloMs: number | null // null = YOLO never ran
  multiFacePercent: number // % of samples with 2 or more faces (passenger visible)
  driverCorrectPercent?: number | null // of the samples with 2+ faces in a passenger session: % with the driver followed
  avgSpeechDelayS?: number | null // warnings: average decision -> voice start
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
