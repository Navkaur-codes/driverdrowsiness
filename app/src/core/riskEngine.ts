// Multimodal risk engine: combines all detectors into ONE risk score (0–100) and level.
// Rule-based and explainable (no machine learning):
//   1) severity of each factor (0–1)  2) points = max points x severity
//   3) context rules (speed, no double counting, combinations)  4) score -> level (+ hysteresis)
import { CONFIG } from './config'
import type { DriverSignals, RiskFactor, RiskLevel } from './signals'

const FACTORS: RiskFactor[] = ['drowsy', 'phone', 'overspeed', 'distraction', 'yawn']
const LEVEL_ORDER: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

// Step 1: how serious is each factor right now? (0 = not at all, 1 = fully)
export function computeSeverities(s: DriverSignals, recentDistractions: number): Record<RiskFactor, number> {
  // Drowsy: eyes closed for 2 s, or PERCLOS 30 % = full severity. A normal blink is ignored.
  const closedSeconds = s.closedSeconds > CONFIG.BLINK_MAX_SECONDS ? s.closedSeconds : 0
  const drowsy = Math.max(closedSeconds / CONFIG.DROWSY_FULL_CLOSURE_SECONDS, s.perclos / CONFIG.DROWSY_FULL_PERCLOS)

  // Yawning: 3 yawns in 10 minutes = full severity
  const yawn = s.yawnsPer10Min / CONFIG.YAWN_FULL_PER_10MIN

  // Distraction: looking away 3 s = full; looking away again and again adds a bonus while it happens
  let distraction = s.offRoadSeconds / CONFIG.DISTRACTION_FULL_SECONDS
  if (s.offRoadSeconds > 0 && recentDistractions >= CONFIG.REPEATED_DISTRACTION_COUNT) {
    distraction += CONFIG.REPEATED_DISTRACTION_BONUS
  }

  // Phone: phone-use event = full; phone only visible = small
  const phone = s.isPhoneUse ? 1 : s.phoneVisible ? CONFIG.PHONE_VISIBLE_SEVERITY : 0

  // Overspeed: starts at 0.5 when the overspeed event begins, 1.0 when 20 % further above the limit
  let overspeed = 0
  if (s.isOverspeed && s.speedKmh !== null) {
    const excess = s.speedKmh - s.speedLimitKmh - CONFIG.OVERSPEED_TOLERANCE_KMH
    overspeed = 0.5 + 0.5 * clamp01(excess / (s.speedLimitKmh * (CONFIG.OVERSPEED_FULL_PERCENT / 100)))
  }

  return {
    drowsy: clamp01(drowsy),
    phone: clamp01(phone),
    overspeed: clamp01(overspeed),
    distraction: clamp01(distraction),
    yawn: clamp01(yawn),
  }
}

export function scoreToLevel(score: number): RiskLevel {
  if (score >= CONFIG.RISK_CRITICAL_FROM) return 'CRITICAL'
  if (score >= CONFIG.RISK_HIGH_FROM) return 'HIGH'
  if (score >= CONFIG.RISK_MEDIUM_FROM) return 'MEDIUM'
  return 'LOW'
}

export type RiskResult = {
  score: number
  level: RiskLevel // level straight from the score (before hysteresis)
  points: Record<RiskFactor, number>
  topFactor: RiskFactor | null
  combinationRule: boolean // true if "2+ serious problems at once" forced CRITICAL
}

// Steps 2–4 for one moment in time (no memory) — easy to test and explain.
export function computeRisk(s: DriverSignals, recentDistractions = 0): RiskResult {
  const severity = computeSeverities(s, recentDistractions)

  // Step 2: points = maximum points x severity
  const points = {} as Record<RiskFactor, number>
  for (const f of FACTORS) points[f] = CONFIG.RISK_POINTS[f] * severity[f]

  // Step 3a: no double counting — during phone use, looking away is CAUSED by the phone
  if (s.isPhoneUse) points.distraction = 0

  // Step 3b: speed context (only when the speed is known; unknown = treated as moving)
  if (s.speedKmh !== null) {
    let factor = 1
    if (s.speedKmh < CONFIG.STOPPED_SPEED_KMH) factor = CONFIG.STOPPED_FACTOR
    else if (s.speedKmh > CONFIG.HIGH_SPEED_KMH) factor = CONFIG.HIGH_SPEED_FACTOR
    points.phone *= factor
    points.distraction *= factor
  }

  let score = Math.min(100, FACTORS.reduce((sum, f) => sum + points[f], 0))

  // Step 3c: combination rule — 2+ factors serious at the same time -> at least CRITICAL.
  // "Serious" uses the points after the context rules, compared with that factor's maximum.
  const seriousCount = FACTORS.filter((f) => points[f] / CONFIG.RISK_POINTS[f] >= CONFIG.COMBINATION_SEVERITY).length
  const combinationRule = seriousCount >= CONFIG.COMBINATION_MIN_FACTORS
  if (combinationRule) score = Math.max(score, CONFIG.RISK_CRITICAL_FROM)

  // Step 4: top reason = the factor adding the most points
  let topFactor: RiskFactor | null = null
  for (const f of FACTORS) {
    if (points[f] > 0 && (topFactor === null || points[f] > points[topFactor])) topFactor = f
  }

  return { score, level: scoreToLevel(score), points, topFactor, combinationRule }
}

export type RiskEngineResult = RiskResult & { shownLevel: RiskLevel }

// The engine with memory: remembers recent distraction events and smooths level changes (hysteresis).
export function createRiskEngine() {
  let shownLevel: RiskLevel = 'LOW'
  let candidate: RiskLevel | null = null // a different level waiting to be shown
  let candidateSince = 0
  let lastDistractionCount = 0
  let distractionTimes: number[] = [] // when each distraction event happened

  function update(s: DriverSignals, nowMs: number): RiskEngineResult {
    // Remember the time of each new distraction event, forget old ones
    if (s.distractionEvents > lastDistractionCount) distractionTimes.push(nowMs)
    lastDistractionCount = s.distractionEvents
    const windowStart = nowMs - CONFIG.REPEATED_DISTRACTION_MINUTES * 60_000
    distractionTimes = distractionTimes.filter((t) => t >= windowStart)

    const risk = computeRisk(s, distractionTimes.length)

    // Hysteresis: a new level must last 1 s (going up) or 3 s (going down) before it is shown
    if (risk.level === shownLevel) {
      candidate = null
    } else {
      if (risk.level !== candidate) {
        candidate = risk.level
        candidateSince = nowMs
      }
      const goingUp = LEVEL_ORDER.indexOf(risk.level) > LEVEL_ORDER.indexOf(shownLevel)
      const holdMs = (goingUp ? CONFIG.RISK_RAISE_HOLD_SECONDS : CONFIG.RISK_LOWER_HOLD_SECONDS) * 1000
      if (nowMs - candidateSince >= holdMs) {
        shownLevel = risk.level
        candidate = null
      }
    }

    return { ...risk, shownLevel }
  }

  return { update }
}
