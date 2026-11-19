// Eye Aspect Ratio (EAR) + drowsiness logic.
// The EAR formula and eye points are ported exactly from the minor project (drowsyfinal.py).
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { CONFIG, LEFT_EYE, RIGHT_EYE } from './config'
import type { EyeState } from './signals'

// Straight-line distance between two landmarks (x, y only, like the minor project).
function distance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// EAR = (|p2 - p6| + |p3 - p5|) / (2 * |p1 - p4|)
// eyeIndices = [p1, p2, p3, p4, p5, p6]
export function eyeAspectRatio(landmarks: NormalizedLandmark[], eyeIndices: number[]): number {
  const [p1, p2, p3, p4, p5, p6] = eyeIndices.map((i) => landmarks[i])
  const horizontal = distance(p1, p4)
  const vertical1 = distance(p2, p6)
  const vertical2 = distance(p3, p5)
  return (vertical1 + vertical2) / (2.0 * horizontal)
}

// Average EAR of both eyes (same as the minor project).
export function averageEAR(landmarks: NormalizedLandmark[]): number {
  return (eyeAspectRatio(landmarks, LEFT_EYE) + eyeAspectRatio(landmarks, RIGHT_EYE)) / 2.0
}

export type EyeResult = {
  eyeState: EyeState
  closedSeconds: number
  perclos: number // 0–100 %
  eyeClosureEvents: number
  blinkCount: number // blinks so far (closures up to BLINK_MAX_SECONDS)
  blinkRate: number // blinks per minute (last BLINK_RATE_WINDOW_SECONDS)
}

// Keeps track of eye closure over time.
// Minor project: "EAR < 0.3 for 15 frames in a row -> DROWSY".
// Here:          "EAR < threshold for 1.5 SECONDS in a row -> DROWSY" (works the same at any FPS),
//                plus PERCLOS and a count of drowsy events.
export function createEyeMonitor() {
  let closedSince: number | null = null // time when the eyes closed (null = open)
  let eventCounted = false // so one long closure counts as ONE event
  let eyeClosureEvents = 0
  let samples: { time: number; closed: boolean }[] = [] // history for PERCLOS
  let blinkCount = 0
  let blinkTimes: number[] = [] // times of recent blinks, for the blink rate

  // Call once per frame. ear = null when no face is visible. nowMs = current time in ms.
  // threshold = personal EAR limit from calibration (Phase 2); defaults to the fixed config value.
  function update(ear: number | null, nowMs: number, threshold = CONFIG.EAR_THRESHOLD): EyeResult {
    // No face: reset the closure timer (same as the minor project)
    if (ear === null) {
      closedSince = null
      eventCounted = false
      return { eyeState: 'open', closedSeconds: 0, perclos: perclosPercent(), eyeClosureEvents, blinkCount, blinkRate: blinkRate(nowMs) }
    }

    const closed = ear < threshold

    // 1) Continuous closure timer
    if (closed) {
      if (closedSince === null) closedSince = nowMs
    } else {
      // Eyes open again: a short closure was a blink (Final plan Step 8)
      if (closedSince !== null && (nowMs - closedSince) / 1000 <= CONFIG.BLINK_MAX_SECONDS) {
        blinkCount++
        blinkTimes.push(nowMs)
      }
      closedSince = null
      eventCounted = false
    }
    const closedSeconds = closedSince === null ? 0 : (nowMs - closedSince) / 1000

    // 2) Eye state + count each prolonged closure once
    let eyeState: EyeState = 'open'
    if (closed) eyeState = closedSeconds >= CONFIG.CLOSURE_SECONDS ? 'drowsy' : 'closed'
    if (eyeState === 'drowsy' && !eventCounted) {
      eyeClosureEvents++
      eventCounted = true
    }

    // 3) PERCLOS: remember this sample, forget samples older than the window.
    //    Normal blinks are left out: a closure only counts once it lasts longer than a blink,
    //    and then its whole duration counts (the samples since it began are marked closed).
    const longClosure = closed && closedSeconds > CONFIG.BLINK_MAX_SECONDS
    samples.push({ time: nowMs, closed: longClosure })
    if (longClosure) {
      for (const s of samples) if (s.time >= closedSince!) s.closed = true
    }
    const windowStart = nowMs - CONFIG.PERCLOS_WINDOW_SECONDS * 1000
    samples = samples.filter((s) => s.time >= windowStart)

    return { eyeState, closedSeconds, perclos: perclosPercent(), eyeClosureEvents, blinkCount, blinkRate: blinkRate(nowMs) }
  }

  // Blinks per minute in the last BLINK_RATE_WINDOW_SECONDS
  function blinkRate(nowMs: number): number {
    blinkTimes = blinkTimes.filter((t) => t >= nowMs - CONFIG.BLINK_RATE_WINDOW_SECONDS * 1000)
    return (blinkTimes.length * 60) / CONFIG.BLINK_RATE_WINDOW_SECONDS
  }

  // PERCLOS = closed samples / all samples in the window x 100
  // (0 until there are at least PERCLOS_MIN_SECONDS of data, so it is not misleading at the start)
  function perclosPercent(): number {
    if (samples.length === 0) return 0
    const coveredSeconds = (samples[samples.length - 1].time - samples[0].time) / 1000
    if (coveredSeconds < CONFIG.PERCLOS_MIN_SECONDS) return 0
    const closedCount = samples.filter((s) => s.closed).length
    return (closedCount / samples.length) * 100
  }

  return { update }
}
