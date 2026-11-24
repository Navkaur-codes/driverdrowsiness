// DriverSignals = the shared "notice board" of the app.
// Every detector writes what it found here. Later, the risk engine, voice warnings
// and the trip logger read ONLY from this object, so any detector can be replaced
// by a fallback or a demo/simulated value without changing the rest of the app.
// Each phase adds its own fields.
import { CONFIG } from './config'

export type EyeState = 'open' | 'closed' | 'drowsy'

// Where the driver is looking (Phase 2)
export type AttentionState = 'focused' | 'left' | 'right' | 'down' | 'up' | 'away'

export type CalibrationState = 'waiting' | 'calibrating' | 'done' | 'failed'

// Phase 3
export type PhoneDetectorState = 'loading' | 'ready' | 'off' // off = model failed to load

// A phone box from YOLO, in normalised video coordinates (0–1)
export type PhoneBox = { x: number; y: number; width: number; height: number; confidence: number }

// Phase 4
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type RiskFactor = 'drowsy' | 'phone' | 'overspeed' | 'distraction' | 'yawn'
export type WarningType = 'critical' | 'drowsy' | 'camera' | 'phone' | 'distraction' | 'overspeed' | 'mild'
export type Warning = { type: WarningType; message: string; escalated: boolean; time: number }

export type DriverSignals = {
  // ---------- Phase 1 ----------
  faceDetected: boolean
  ear: number | null // average Eye Aspect Ratio of both eyes (null when no face)
  eyeState: EyeState
  closedSeconds: number // how long the eyes have been closed continuously
  perclos: number // % of time eyes were closed in the last PERCLOS window (0–100)
  eyeClosureEvents: number // number of prolonged-closure (drowsy) events so far
  fps: number // detection frames per second
  // Final plan Step 5 (logged for the evaluation): speed of the app and which face is followed
  frameMs: number // time to process the last camera frame (face, detectors, risk, warnings)
  yoloMs: number | null // time of the last YOLO phone run (null = not run yet)
  numFaces: number // faces in the camera picture (2+ = a passenger is visible)
  faceX: number | null // nose x (0–1, camera image, not mirrored) of the face followed as the driver
  driverCorrect: boolean | null // test sessions with a passenger: the followed face is on the driver's side (null = not checked)
  // Final plan Step 8
  blinkCount: number
  blinkRate: number // blinks per minute (last BLINK_RATE_WINDOW_SECONDS)
  brightness: number | null // average frame brightness 0–255 (null = not measured yet)
  cameraProblem: 'dark' | 'no_face' | null // monitoring cannot work (the 'camera' warning)

  // ---------- Phase 2 ----------
  // Calibration
  calibration: CalibrationState
  earThreshold: number // threshold actually in use (personal or fixed fallback)
  marThreshold: number

  // Yawning
  mar: number | null // Mouth Aspect Ratio (null when no face)
  isYawning: boolean
  yawnCount: number
  lastYawnSeconds: number // duration of the most recent yawn
  yawnsPer10Min: number

  // Head pose (degrees, relative to the calibrated "looking at the road" position)
  yaw: number | null // + = turned right, - = turned left
  pitch: number | null // + = up, - = down
  roll: number | null

  // Attention
  attention: AttentionState
  offRoadSeconds: number // how long the driver has been looking away (continuous)
  distractionEvents: number
  longestGlanceSeconds: number
  attentionScore: number // % of time focused (0–100)

  // ---------- Phase 3 ----------
  // Phone (YOLO finds the object; phoneEvent.ts decides "possible phone use")
  phoneDetector: PhoneDetectorState
  phoneVisible: boolean // YOLO sees a phone (or "Simulate phone" is on)
  phoneBox: PhoneBox | null // best phone box, for drawing
  phoneSimulated: boolean
  isPhoneUse: boolean // (phone + looking away/down) or phone near the face, for >= PHONE_USE_SECONDS
  phoneUseEvents: number
  phoneUseSeconds: number // duration of the current/last phone-use period

  // Speed (from the speed slider)
  speedKmh: number | null
  speedLimitKmh: number
  isOverspeed: boolean
  overspeedEvents: number
  overspeedSeconds: number // duration of the current/last overspeed period
  totalOverspeedSeconds: number
  distanceKm: number
  avgSpeedKmh: number
  maxSpeedKmh: number

  // ---------- Phase 4 ----------
  // Risk engine
  riskScore: number // 0–100
  riskLevel: RiskLevel // shown level (after hysteresis)
  topFactor: RiskFactor | null // factor adding the most points right now (null = no risk)
  riskPoints: Record<RiskFactor, number> // points from each factor (for the breakdown)

  // Warnings
  lastWarning: Warning | null
  warningsGiven: number
}

// Starting values, before the camera and detection begin.
export function createEmptySignals(): DriverSignals {
  return {
    faceDetected: false,
    ear: null,
    eyeState: 'open',
    closedSeconds: 0,
    perclos: 0,
    eyeClosureEvents: 0,
    fps: 0,
    frameMs: 0,
    yoloMs: null,
    numFaces: 0,
    faceX: null,
    driverCorrect: null,
    blinkCount: 0,
    blinkRate: 0,
    brightness: null,
    cameraProblem: null,

    calibration: 'waiting',
    earThreshold: CONFIG.EAR_THRESHOLD,
    marThreshold: CONFIG.MAR_THRESHOLD,

    mar: null,
    isYawning: false,
    yawnCount: 0,
    lastYawnSeconds: 0,
    yawnsPer10Min: 0,

    yaw: null,
    pitch: null,
    roll: null,

    attention: 'focused',
    offRoadSeconds: 0,
    distractionEvents: 0,
    longestGlanceSeconds: 0,
    attentionScore: 100,

    phoneDetector: 'loading',
    phoneVisible: false,
    phoneBox: null,
    phoneSimulated: false,
    isPhoneUse: false,
    phoneUseEvents: 0,
    phoneUseSeconds: 0,

    speedKmh: null,
    speedLimitKmh: CONFIG.DEFAULT_SPEED_LIMIT_KMH,
    isOverspeed: false,
    overspeedEvents: 0,
    overspeedSeconds: 0,
    totalOverspeedSeconds: 0,
    distanceKm: 0,
    avgSpeedKmh: 0,
    maxSpeedKmh: 0,

    riskScore: 0,
    riskLevel: 'LOW',
    topFactor: null,
    riskPoints: { drowsy: 0, phone: 0, overspeed: 0, distraction: 0, yawn: 0 },

    lastWarning: null,
    warningsGiven: 0,
  }
}
