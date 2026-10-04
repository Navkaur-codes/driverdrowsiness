// Attention / distraction: is the driver looking at the road?
// Input: head angles RELATIVE to the calibrated "looking at the road" position (headPose.ts).
import { CONFIG } from './config'
import type { HeadPose } from './headPose'
import type { AttentionState } from './signals'

// Decide where the driver is looking from the head angles.
// pose = null means no face is visible -> 'away'.
// "Down" is checked first because looking down is typical for phone use (Phase 3).
export function classifyAttention(pose: HeadPose | null): AttentionState {
  if (!pose) return 'away'
  if (pose.pitch < -CONFIG.PITCH_DOWN_LIMIT_DEG) return 'down'
  if (pose.yaw > CONFIG.YAW_LIMIT_DEG) return 'right'
  if (pose.yaw < -CONFIG.YAW_LIMIT_DEG) return 'left'
  if (pose.pitch > CONFIG.PITCH_UP_LIMIT_DEG) return 'up'
  return 'focused'
}

export type AttentionResult = {
  attention: AttentionState
  offRoadSeconds: number
  distractionEvents: number
  longestGlanceSeconds: number
  attentionScore: number // 0–100 %
}

// Keeps track of looking-away time.
// Distraction event = not focused continuously for >= DISTRACTION_SECONDS (counted once).
export function createAttentionMonitor() {
  let offRoadSince: number | null = null // time when the driver looked away (null = focused)
  let eventCounted = false
  let distractionEvents = 0
  let longestGlanceSeconds = 0
  let focusedMs = 0 // for the attention score
  let totalMs = 0
  let lastTime: number | null = null

  // Call once per frame with the relative head pose (or null when no face).
  function update(pose: HeadPose | null, nowMs: number): AttentionResult {
    const attention = classifyAttention(pose)
    const focused = attention === 'focused'

    // Attention score = focused time / total time (time-based, so FPS does not matter)
    if (lastTime !== null) {
      const dt = nowMs - lastTime
      totalMs += dt
      if (focused) focusedMs += dt
    }
    lastTime = nowMs

    // Continuous off-road timer
    if (focused) {
      offRoadSince = null
      eventCounted = false
    } else if (offRoadSince === null) {
      offRoadSince = nowMs
    }
    const offRoadSeconds = offRoadSince === null ? 0 : (nowMs - offRoadSince) / 1000

    // Count each long glance once, and remember the longest
    if (offRoadSeconds >= CONFIG.DISTRACTION_SECONDS && !eventCounted) {
      distractionEvents++
      eventCounted = true
    }
    longestGlanceSeconds = Math.max(longestGlanceSeconds, offRoadSeconds)

    const attentionScore = totalMs === 0 ? 100 : (focusedMs / totalMs) * 100
    return { attention, offRoadSeconds, distractionEvents, longestGlanceSeconds, attentionScore }
  }

  return { update }
}
