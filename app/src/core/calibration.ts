// Calibration: for the first few seconds the driver looks at the road normally.
// We average their EAR, MAR and head angles to get PERSONAL thresholds and a "road" head position.
// If calibration fails, the fixed values from config.ts are used (same as Phase 1).
import { CONFIG } from './config'
import type { HeadPose } from './headPose'
import type { CalibrationState } from './signals'

export type CalibrationResult = {
  earThreshold: number
  marThreshold: number
  neutralPose: HeadPose | null // null = no head-position correction
}

// Values used when calibration is not available
export const DEFAULT_CALIBRATION: CalibrationResult = {
  earThreshold: CONFIG.EAR_THRESHOLD,
  marThreshold: CONFIG.MAR_THRESHOLD,
  neutralPose: null,
}

const MIN_SAMPLES = 10 // need at least this many face frames to trust the averages
// Sanity range for a normal open-eye EAR; outside it something went wrong (eyes closed, bad angle)
const MIN_OPEN_EAR = 0.15
const MAX_OPEN_EAR = 0.5

type Sample = { ear: number; mar: number; pose: HeadPose }

const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length

export function createCalibrator() {
  let state: CalibrationState = 'waiting'
  let startTime = 0
  let samples: Sample[] = []
  let result: CalibrationResult = DEFAULT_CALIBRATION

  // Start (or restart) calibration
  function start(nowMs: number) {
    state = 'calibrating'
    startTime = nowMs
    samples = []
  }

  // Call once per frame while calibrating. sample = null when no face.
  function update(sample: Sample | null, nowMs: number) {
    if (state !== 'calibrating') return
    if (sample) samples.push(sample)

    if (nowMs - startTime >= CONFIG.CALIBRATION_SECONDS * 1000) finish()
  }

  function finish() {
    const baselineEar = samples.length > 0 ? average(samples.map((s) => s.ear)) : 0
    const valid = samples.length >= MIN_SAMPLES && baselineEar >= MIN_OPEN_EAR && baselineEar <= MAX_OPEN_EAR

    if (!valid) {
      // Fallback: fixed thresholds, no head correction
      state = 'failed'
      result = DEFAULT_CALIBRATION
      return
    }

    const baselineMar = average(samples.map((s) => s.mar))
    result = {
      earThreshold: baselineEar * CONFIG.CALIBRATED_EAR_RATIO,
      marThreshold: Math.max(baselineMar + CONFIG.MAR_CALIBRATION_MARGIN, CONFIG.MAR_THRESHOLD_MIN),
      neutralPose: {
        yaw: average(samples.map((s) => s.pose.yaw)),
        pitch: average(samples.map((s) => s.pose.pitch)),
        roll: average(samples.map((s) => s.pose.roll)),
      },
    }
    state = 'done'
  }

  return {
    start,
    update,
    getState: () => state,
    getResult: () => result,
  }
}
