// Mouth Aspect Ratio (MAR) + yawn detection.
// Same idea as EAR (ear.ts), but for the inner lips: open mouth = high MAR.
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { CONFIG } from './config'

// Inner-lip landmark pairs (MediaPipe face mesh numbering)
const MOUTH_VERTICAL_PAIRS = [
  [13, 14], // middle: upper inner lip - lower inner lip
  [81, 178], // left side
  [311, 402], // right side
]
const MOUTH_CORNERS = [78, 308] // inner mouth corners

function distance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// MAR = (|13-14| + |81-178| + |311-402|) / (3 * |78-308|)
export function mouthAspectRatio(landmarks: NormalizedLandmark[]): number {
  const verticalSum = MOUTH_VERTICAL_PAIRS.reduce((sum, [a, b]) => sum + distance(landmarks[a], landmarks[b]), 0)
  const horizontal = distance(landmarks[MOUTH_CORNERS[0]], landmarks[MOUTH_CORNERS[1]])
  return verticalSum / (3 * horizontal)
}

export type YawnResult = {
  isYawning: boolean
  yawnCount: number
  lastYawnSeconds: number
  yawnsPer10Min: number
}

// Keeps track of yawns over time.
// Yawn = MAR above the threshold continuously for >= YAWN_SECONDS (so talking does not count).
export function createYawnMonitor() {
  let openSince: number | null = null // time when the mouth opened wide (null = not open)
  let currentIsYawn = false // the current open-mouth period already counted as a yawn
  let yawnCount = 0
  let lastYawnSeconds = 0
  let yawnTimes: number[] = [] // start times of yawns, for "yawns per 10 min"

  // Call once per frame. mar = null when no face. threshold = MAR limit (personal or fixed).
  function update(mar: number | null, nowMs: number, threshold: number): YawnResult {
    const mouthOpen = mar !== null && mar > threshold

    if (mouthOpen) {
      if (openSince === null) openSince = nowMs
      const openSeconds = (nowMs - openSince) / 1000

      // Open long enough -> count ONE yawn for this open-mouth period
      if (openSeconds >= CONFIG.YAWN_SECONDS && !currentIsYawn) {
        currentIsYawn = true
        yawnCount++
        yawnTimes.push(openSince)
      }
      if (currentIsYawn) lastYawnSeconds = openSeconds // keeps growing until the mouth closes
    } else {
      // Mouth closed (or no face): reset for the next yawn
      openSince = null
      currentIsYawn = false
    }

    // Yawns per 10 minutes: forget yawns older than the window
    const windowStart = nowMs - CONFIG.YAWN_RATE_WINDOW_MINUTES * 60 * 1000
    yawnTimes = yawnTimes.filter((t) => t >= windowStart)

    return { isYawning: currentIsYawn, yawnCount, lastYawnSeconds, yawnsPer10Min: yawnTimes.length }
  }

  return { update }
}
