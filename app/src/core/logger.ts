// Trip logger: records what happens during a trip.
//   1) samples  — one row of signals per LOG_INTERVAL_MS (time series for charts / research)
//   2) events   — each eye closure, yawn, distraction, phone use, overspeed, drowsiness episode and
//                 warning, with exact start/end times (detected on every frame)
//   3) totals   — added up every frame (time at each risk level, risk points over time, ...)
// It only READS DriverSignals, so it works with any detector or demo input.
import { CONFIG } from './config'
import type { DriverSignals, RiskFactor, RiskLevel } from './signals'
import type { CountedEventType, TripEvent, TripPerformance, TripSample, TripTotals } from './trip'

const FACTORS: RiskFactor[] = ['drowsy', 'phone', 'overspeed', 'distraction', 'yawn']
const MAX_STEP_MS = 2000 // ignore longer gaps (e.g. tab in background) when adding up time

// How each event type is detected from the signals.
//   counter  — goes up by 1 when the detector confirms a new event
//   active   — true while the event is still happening
//   lasted   — how long it has already lasted when confirmed (to find the true start time)
type Detector = {
  counter: (s: DriverSignals) => number
  active: (s: DriverSignals) => boolean
  lasted: (s: DriverSignals) => number
}
const DETECTORS: Record<Exclude<CountedEventType, 'drowsiness'>, Detector> = {
  eye_closure: { counter: (s) => s.eyeClosureEvents, active: (s) => s.eyeState === 'drowsy', lasted: (s) => s.closedSeconds },
  yawn: { counter: (s) => s.yawnCount, active: (s) => s.isYawning, lasted: (s) => s.lastYawnSeconds },
  distraction: { counter: (s) => s.distractionEvents, active: (s) => s.offRoadSeconds > 0, lasted: (s) => s.offRoadSeconds },
  phone_use: { counter: (s) => s.phoneUseEvents, active: (s) => s.isPhoneUse, lasted: (s) => s.phoneUseSeconds },
  overspeed: { counter: (s) => s.overspeedEvents, active: (s) => s.isOverspeed, lasted: (s) => s.overspeedSeconds },
}

const round = (value: number, digits: number) => Number(value.toFixed(digits))
const roundOrNull = (value: number | null, digits: number) => (value === null ? null : round(value, digits))

export type TripRecording = { samples: TripSample[]; events: TripEvent[]; totals: TripTotals }

export function createTripLogger(first: DriverSignals, startMs: number) {
  const samples: TripSample[] = []
  const events: TripEvent[] = []
  const open: Partial<Record<CountedEventType, TripEvent>> = {} // events still happening
  const warningEvents = new Map<number, TripEvent>() // warning time (ms) -> its event, for the speech delay

  // Values at trip start (so the logger works even if the counters were not reset)
  const lastCount: Record<string, number> = {}
  for (const type of Object.keys(DETECTORS) as (keyof typeof DETECTORS)[]) lastCount[type] = DETECTORS[type].counter(first)
  const startDistance = first.distanceKm
  const startOverspeedSeconds = first.totalOverspeedSeconds
  const startWarnings = first.warningsGiven
  let lastWarningTime = first.lastWarning?.time ?? null
  let perclosHigh = first.perclos >= CONFIG.DROWSINESS_EVENT_PERCLOS

  // Totals added up every frame
  const riskPointSeconds = Object.fromEntries(FACTORS.map((f) => [f, 0])) as Record<RiskFactor, number>
  const levelSeconds: Record<RiskLevel, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 }
  let riskScoreSeconds = 0
  let focusedSeconds = 0
  let countedSeconds = 0
  let maxSpeedKmh = 0

  let lastFrameMs = startMs
  let lastSampleMs = -Infinity
  const secondsSinceStart = (nowMs: number) => (nowMs - startMs) / 1000

  function openEvent(type: CountedEventType, s: DriverSignals, nowMs: number, lastedSeconds: number) {
    const event: TripEvent = {
      type,
      start: round(Math.max(0, secondsSinceStart(nowMs) - lastedSeconds), 2),
      end: null,
      duration: 0,
      speedKmh: roundOrNull(s.speedKmh, 1),
      maxRisk: round(s.riskScore, 1),
    }
    events.push(event)
    open[type] = event
  }

  function closeEvent(type: CountedEventType, nowMs: number) {
    const event = open[type]
    if (!event) return
    event.end = round(secondsSinceStart(nowMs), 2)
    event.duration = round(event.end - event.start, 2)
    delete open[type]
  }

  // Call once per frame while the trip is running.
  function update(s: DriverSignals, nowMs: number) {
    // ---- 1) totals (time-weighted) ----
    const step = (nowMs - lastFrameMs) / 1000
    lastFrameMs = nowMs
    if (step > 0 && step <= MAX_STEP_MS / 1000) {
      countedSeconds += step
      levelSeconds[s.riskLevel] += step
      riskScoreSeconds += s.riskScore * step
      for (const f of FACTORS) riskPointSeconds[f] += s.riskPoints[f] * step
      if (s.attention === 'focused') focusedSeconds += step
    }
    if (s.speedKmh !== null) maxSpeedKmh = Math.max(maxSpeedKmh, s.speedKmh)

    // ---- 2) events from the detectors' counters ----
    for (const type of Object.keys(DETECTORS) as (keyof typeof DETECTORS)[]) {
      const detector = DETECTORS[type]
      const count = detector.counter(s)
      // No double counting (same rule as the risk engine): looking away DURING phone use is part of
      // the phone-use event, not a separate distraction event.
      const partOfPhoneUse = type === 'distraction' && open.phone_use !== undefined
      if (count > lastCount[type] && !partOfPhoneUse) {
        closeEvent(type, nowMs) // a new event starts: finish any previous one of this type
        openEvent(type, s, nowMs, detector.lasted(s))
      }
      lastCount[type] = count
      if (open[type] && !detector.active(s)) closeEvent(type, nowMs)
    }

    // Drowsiness episode: PERCLOS rises to the limit (counted again only after it drops below)
    const perclosNowHigh = s.perclos >= CONFIG.DROWSINESS_EVENT_PERCLOS
    if (perclosNowHigh && !perclosHigh) openEvent('drowsiness', s, nowMs, 0)
    if (!perclosNowHigh && perclosHigh) closeEvent('drowsiness', nowMs)
    perclosHigh = perclosNowHigh

    // Highest risk while each event lasts
    for (const event of Object.values(open)) if (event) event.maxRisk = Math.max(event.maxRisk, round(s.riskScore, 1))

    // Every new spoken warning
    if (s.lastWarning && s.lastWarning.time !== lastWarningTime) {
      lastWarningTime = s.lastWarning.time
      const t = round(secondsSinceStart(nowMs), 2)
      const warningEvent: TripEvent = { type: 'warning', start: t, end: t, duration: 0, speedKmh: roundOrNull(s.speedKmh, 1), maxRisk: round(s.riskScore, 1), message: s.lastWarning.message, warningType: s.lastWarning.type }
      events.push(warningEvent)
      warningEvents.set(s.lastWarning.time, warningEvent)
    }

    // ---- 3) one sample per LOG_INTERVAL_MS ----
    if (nowMs - lastSampleMs >= CONFIG.LOG_INTERVAL_MS) {
      lastSampleMs = nowMs
      samples.push({
        t: round(secondsSinceStart(nowMs), 1),
        ear: roundOrNull(s.ear, 3),
        mar: roundOrNull(s.mar, 3),
        closedSeconds: round(s.closedSeconds, 2),
        perclos: round(s.perclos, 1),
        yawning: s.isYawning,
        yaw: roundOrNull(s.yaw, 1),
        pitch: roundOrNull(s.pitch, 1),
        attention: s.attention,
        phoneVisible: s.phoneVisible,
        phoneUse: s.isPhoneUse,
        speedKmh: roundOrNull(s.speedKmh, 1),
        overspeed: s.isOverspeed,
        riskScore: round(s.riskScore, 1),
        riskLevel: s.riskLevel,
        topFactor: s.topFactor,
        fps: s.fps,
        frameMs: round(s.frameMs, 1),
        yoloMs: roundOrNull(s.yoloMs, 1),
        numFaces: s.numFaces,
        faceX: roundOrNull(s.faceX, 3),
        driverCorrect: s.driverCorrect,
        blinkRate: round(s.blinkRate, 1),
        brightness: roundOrNull(s.brightness, 0),
      })
    }
  }

  // The voice started saying a warning (utterance onstart): store how long after the decision that was.
  function noteSpeechStart(warningTimeMs: number, nowMs: number) {
    const event = warningEvents.get(warningTimeMs)
    if (event && event.speechDelay === undefined) event.speechDelay = round((nowMs - warningTimeMs) / 1000, 3)
  }

  // Averages of the 1-per-second samples
  function performanceSummary(): TripPerformance {
    const average = (values: number[]) => (values.length > 0 ? round(values.reduce((a, b) => a + b, 0) / values.length, 1) : null)
    const yoloTimes = samples.flatMap((s) => (s.yoloMs === null || s.yoloMs === undefined ? [] : [s.yoloMs]))
    const multiFace = samples.filter((s) => (s.numFaces ?? 0) >= 2).length
    const checked = samples.filter((s) => s.driverCorrect === true || s.driverCorrect === false)
    const speechDelays = events.flatMap((e) => (e.type === 'warning' && e.speechDelay !== undefined ? [e.speechDelay] : []))
    return {
      avgFps: average(samples.map((s) => s.fps ?? 0)) ?? 0,
      avgFrameMs: average(samples.map((s) => s.frameMs ?? 0)) ?? 0,
      avgYoloMs: average(yoloTimes),
      multiFacePercent: samples.length > 0 ? round((multiFace / samples.length) * 100, 1) : 0,
      driverCorrectPercent: checked.length > 0 ? round((checked.filter((s) => s.driverCorrect).length / checked.length) * 100, 1) : null,
      avgSpeechDelayS: speechDelays.length > 0 ? round(speechDelays.reduce((a, b) => a + b, 0) / speechDelays.length, 3) : null,
    }
  }

  // End of trip: events still happening stay open (end = null) with their duration so far.
  function finish(last: DriverSignals, nowMs: number): TripRecording {
    for (const event of Object.values(open)) {
      if (event) event.duration = round(secondsSinceStart(nowMs) - event.start, 2)
    }
    const durationSeconds = secondsSinceStart(nowMs)
    const distanceKm = Math.max(0, last.distanceKm - startDistance)

    return {
      samples,
      events,
      totals: {
        durationSeconds: round(durationSeconds, 1),
        distanceKm: round(distanceKm, 3),
        avgSpeedKmh: durationSeconds > 0 ? round(distanceKm / (durationSeconds / 3600), 1) : 0,
        maxSpeedKmh: round(maxSpeedKmh, 1),
        totalOverspeedSeconds: round(Math.max(0, last.totalOverspeedSeconds - startOverspeedSeconds), 1),
        attentionScore: countedSeconds > 0 ? round((focusedSeconds / countedSeconds) * 100, 1) : 100,
        warningsGiven: last.warningsGiven - startWarnings,
        riskPointSeconds: Object.fromEntries(FACTORS.map((f) => [f, round(riskPointSeconds[f], 1)])) as Record<RiskFactor, number>,
        levelSeconds: {
          LOW: round(levelSeconds.LOW, 1),
          MEDIUM: round(levelSeconds.MEDIUM, 1),
          HIGH: round(levelSeconds.HIGH, 1),
          CRITICAL: round(levelSeconds.CRITICAL, 1),
        },
        riskScoreSeconds: round(riskScoreSeconds, 1),
        performance: performanceSummary(),
      },
    }
  }

  return { update, finish, noteSpeechStart }
}
