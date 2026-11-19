// Test metrics (Final plan Step 6). Pure functions: no screen, no storage, so they are easy to test.
//   1) scoreTrial  — at the end of a test session: did the app detect what the cue asked for?
//   2) metricsFor  — TP / FP / FN / TN → accuracy, precision, recall, F1, FPR, FNR, delays
//   3) small helpers for the Results page (mean ± SD, risk table, CSV)
import { CONFIG } from './config'
import type { RiskLevel, WarningType } from './signals'
import type { CountedEventType, Trip } from './trip'
import type { TestResultRow, TestTrialRow } from './db'
import type { TestDetector } from './testMode'

// Which logged event counts as a detection for each detector
export const DETECTOR_EVENT: Record<Exclude<TestDetector, 'risk'>, CountedEventType> = {
  drowsiness: 'eye_closure', // eyes closed for CLOSURE_SECONDS
  yawning: 'yawn',
  attention: 'distraction',
  phone: 'phone_use',
  overspeed: 'overspeed',
}
export const DETECTORS: TestDetector[] = ['drowsiness', 'yawning', 'attention', 'phone', 'overspeed', 'risk']

// Which warnings answer each detector's event. 'critical' is included because at CRITICAL the critical
// message is spoken instead of the specific one. Yawns have no own warning: 'mild' ("stay alert") is the
// fatigue warning that yawns lead to.
export const DETECTOR_WARNINGS: Record<Exclude<TestDetector, 'risk'>, WarningType[]> = {
  drowsiness: ['drowsy', 'critical'],
  yawning: ['mild', 'critical'],
  attention: ['distraction', 'critical'],
  phone: ['phone', 'critical'],
  overspeed: ['overspeed', 'critical'],
}
export const LEVELS: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

const round = (value: number, digits = 2) => Number(value.toFixed(digits))
const levelIndex = (level: string | null) => LEVELS.indexOf(level as RiskLevel)

// ---------- 1) Scoring one trial ----------

// A trial is positive when something SHOULD be detected ('yes', or 'HIGH' for combined risk trials)
export function isPositive(trial: TestTrialRow): boolean {
  return trial.expected !== 'no'
}

// Did the app detect it? Risk trials: the shown level reached HIGH or CRITICAL.
export function wasDetected(trial: TestTrialRow): boolean {
  return trial.detector === 'risk' ? levelIndex(trial.detected) >= levelIndex('HIGH') : trial.detected === 'yes'
}

// Fills detected / event_t / delay_s / warning_delay_s from the trip.
// Window = from the cue to the end of the trial + TEST_MATCH_TOLERANCE_SECONDS (a detection may need
// a moment after the participant stops, e.g. the eyes-closed timer). All times = seconds since trip start.
export function scoreTrial(trial: TestTrialRow, trip: Pick<Trip, 'events' | 'samples'>): TestTrialRow {
  const windowEnd = (trial.end_t ?? trial.cue_t) + CONFIG.TEST_MATCH_TOLERANCE_SECONDS
  const inWindow = (t: number) => t >= trial.cue_t && t <= windowEnd

  if (trial.detector === 'risk') {
    // Highest SHOWN level during the window (from the 1-per-second samples)
    const samples = trip.samples.filter((s) => inWindow(s.t))
    const highest = samples.reduce((best, s) => Math.max(best, levelIndex(s.riskLevel)), 0)
    const firstHigh = samples.find((s) => levelIndex(s.riskLevel) >= levelIndex('HIGH'))
    return {
      ...trial,
      detected: LEVELS[highest],
      event_t: firstHigh ? firstHigh.t : null,
      delay_s: firstHigh ? round(firstHigh.t - trial.cue_t) : null,
      warning_delay_s: null,
    }
  }

  const detector = trial.detector as Exclude<TestDetector, 'risk'>
  const type = DETECTOR_EVENT[detector]
  const event = trip.events.find((e) => e.type === type && inWindow(e.start))
  if (!event) return { ...trial, detected: 'no', event_t: null, delay_s: null, warning_delay_s: null }

  // Warning delay = when the voice started (or the tone, if no speech) − when the event started.
  // The first warning OF THE RIGHT TYPE given after the event inside the window is used (e.g. not a camera
  // warning during an overspeed trial). Older trips without warningType accept any warning.
  const warning = trip.events.find(
    (e) =>
      e.type === 'warning' &&
      e.start >= event.start &&
      e.start <= windowEnd &&
      (e.warningType === undefined || DETECTOR_WARNINGS[detector].includes(e.warningType)),
  )
  return {
    ...trial,
    detected: 'yes',
    event_t: event.start,
    delay_s: round(event.start - trial.cue_t),
    warning_delay_s: warning ? round(warning.start + (warning.speechDelay ?? 0) - event.start) : null,
  }
}

// ---------- 2) Metrics ----------

export type Metrics = {
  trials: number
  tp: number
  fp: number
  fn: number
  tn: number
  accuracy: number | null // null = cannot be calculated (division by 0)
  precision: number | null
  recall: number | null
  f1: number | null
  fpr: number | null
  fnr: number | null
  delay: MeanSd | null // detection delay of the true positives (s)
  warningDelay: MeanSd | null // warning delay of the true positives (s)
}

export type MeanSd = { mean: number; sd: number; n: number }

// Mean and (sample) standard deviation. SD = 0 when there is only one value.
export function meanSd(values: number[]): MeanSd | null {
  if (values.length === 0) return null
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance = values.length > 1 ? values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (values.length - 1) : 0
  return { mean, sd: Math.sqrt(variance), n: values.length }
}

const ratio = (a: number, b: number) => (b > 0 ? a / b : null)

export function metricsFor(trials: TestTrialRow[]): Metrics {
  let tp = 0, fp = 0, fn = 0, tn = 0
  const delays: number[] = []
  const warningDelays: number[] = []
  for (const trial of trials) {
    const positive = isPositive(trial)
    const detected = wasDetected(trial)
    if (positive && detected) {
      tp++
      if (trial.delay_s !== null) delays.push(trial.delay_s)
      if (trial.warning_delay_s !== null) warningDelays.push(trial.warning_delay_s)
    } else if (positive) fn++
    else if (detected) fp++
    else tn++
  }
  const precision = ratio(tp, tp + fp)
  const recall = ratio(tp, tp + fn)
  return {
    trials: trials.length,
    tp, fp, fn, tn,
    accuracy: ratio(tp + tn, trials.length),
    precision,
    recall,
    // F1 = 2·P·R / (P + R), written as 2·TP / (2·TP + FP + FN): the same value, but it is also 0 (not unknown)
    // when nothing was detected although it should have been
    f1: ratio(2 * tp, 2 * tp + fp + fn),
    fpr: ratio(fp, fp + tn),
    fnr: ratio(fn, fn + tp),
    delay: meanSd(delays),
    warningDelay: meanSd(warningDelays),
  }
}

// Per-detector results of one session, as test_results rows (saved when the session ends)
export function sessionResultRows(sessionId: string, trials: TestTrialRow[]): TestResultRow[] {
  return DETECTORS.flatMap((detector) => {
    const rows = trials.filter((t) => t.detector === detector)
    if (rows.length === 0) return []
    const m = metricsFor(rows)
    const r = (v: number | null) => (v === null ? null : round(v, 4))
    return [{
      id: `${sessionId}-${detector}`,
      session_id: sessionId,
      condition: null,
      detector,
      tp: m.tp, fp: m.fp, fn: m.fn, tn: m.tn,
      accuracy: r(m.accuracy), precision: r(m.precision), recall: r(m.recall), f1: r(m.f1),
      mean_delay: m.delay ? round(m.delay.mean, 3) : null,
    }]
  })
}

// ---------- 3) Results page helpers ----------

// Risk correctness: expected level (rows) × highest shown level (columns), counting trials
export function riskTable(trials: TestTrialRow[]): { expected: string; counts: Record<RiskLevel, number> }[] {
  const risk = trials.filter((t) => t.detector === 'risk')
  const expectedValues = [...new Set(risk.map((t) => t.expected))]
  return expectedValues.map((expected) => {
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 }
    for (const t of risk) if (t.expected === expected && levelIndex(t.detected) >= 0) counts[t.detected as RiskLevel]++
    return { expected, counts }
  })
}

// Number for a table: 0.8571 → "85.7 %", null → "–"
export function percent(value: number | null): string {
  return value === null ? '–' : `${(value * 100).toFixed(1)} %`
}

export function formatMeanSd(value: MeanSd | null, unit = 's'): string {
  return value === null ? '–' : `${value.mean.toFixed(2)} ± ${value.sd.toFixed(2)} ${unit}`
}
