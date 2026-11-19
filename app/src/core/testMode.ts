// Test mode (Final plan Step 5): a scripted test session for the Objective 3 evaluation.
// The app speaks a cue ("Close your eyes for three seconds"), the participant acts it out, and the
// app records when each cue started and ended. Step 6 then compares these windows with the
// detected events to count TP / FP / FN / TN — so no video has to be labelled by hand.
import { CONFIG } from './config'
import { createTripId } from './tripStore'
import { speechAvailable } from './warnings'
import type { ParticipantRow, SessionRow, TestTrialRow } from './db'

export type TestDetector = 'drowsiness' | 'yawning' | 'attention' | 'phone' | 'overspeed' | 'risk'

export type ScriptTrial = {
  trial: string // short name, saved in test_trials.trial
  detector: TestDetector
  expected: 'yes' | 'no' | 'HIGH' // 'HIGH' = risk level HIGH or CRITICAL expected (combined trials)
  cue: string // spoken and shown on screen
  seconds: number // length of the trial window
  overspeed?: boolean // the app raises the simulated speed above the limit during this trial
}

// The behaviour script (FINAL_PLAN Section 7.3). Same order in every session.
export const TEST_SCRIPT: ScriptTrial[] = [
  { trial: 'normal blinking 20 s', detector: 'drowsiness', expected: 'no', cue: 'Look at the road and blink normally.', seconds: 20 },
  { trial: 'eyes closed 1 s', detector: 'drowsiness', expected: 'no', cue: 'Close your eyes for one second, then open them.', seconds: 6 },
  { trial: 'eyes closed 3 s', detector: 'drowsiness', expected: 'yes', cue: 'Close your eyes for three seconds.', seconds: 8 },
  { trial: 'eyes closed 5 s', detector: 'drowsiness', expected: 'yes', cue: 'Close your eyes for five seconds.', seconds: 10 },
  { trial: 'yawn 1', detector: 'yawning', expected: 'yes', cue: 'Yawn now.', seconds: 8 },
  { trial: 'yawn 2', detector: 'yawning', expected: 'yes', cue: 'Yawn again.', seconds: 8 },
  { trial: 'yawn 3', detector: 'yawning', expected: 'yes', cue: 'One more yawn.', seconds: 8 },
  { trial: 'talk or laugh 15 s', detector: 'yawning', expected: 'no', cue: 'Talk or laugh for fifteen seconds.', seconds: 15 },
  { trial: 'short glance', detector: 'attention', expected: 'no', cue: 'Glance quickly at the mirror and look back.', seconds: 6 },
  { trial: 'look left 4 s', detector: 'attention', expected: 'yes', cue: 'Look to the left for four seconds.', seconds: 8 },
  { trial: 'look right 4 s', detector: 'attention', expected: 'yes', cue: 'Look to the right for four seconds.', seconds: 8 },
  { trial: 'look down 4 s', detector: 'attention', expected: 'yes', cue: 'Look down for four seconds.', seconds: 8 },
  { trial: 'phone on the mount', detector: 'phone', expected: 'no', cue: 'Put the phone on the mount and look at the road.', seconds: 10 },
  { trial: 'phone in hand, looking down 4 s', detector: 'phone', expected: 'yes', cue: 'Hold the phone in your hand and look down at it for four seconds.', seconds: 10 },
  { trial: 'phone at the ear', detector: 'phone', expected: 'yes', cue: 'Hold the phone at your ear for four seconds.', seconds: 10 },
  { trial: 'speed above limit', detector: 'overspeed', expected: 'yes', cue: 'The speed now goes above the limit. Keep looking at the road.', seconds: 10, overspeed: true },
  { trial: 'speed below limit', detector: 'overspeed', expected: 'no', cue: 'The speed stays below the limit. Keep looking at the road.', seconds: 10 },
  { trial: 'eyes closed + overspeed', detector: 'risk', expected: 'HIGH', cue: 'The speed goes above the limit. Close your eyes for four seconds.', seconds: 12, overspeed: true },
  { trial: 'phone + looking away', detector: 'risk', expected: 'HIGH', cue: 'Hold the phone in your hand and look down at it for five seconds.', seconds: 12 },
]

// Before every trial: a short rest ("look at the road") so one trial's events end before the next cue
export const REST_SECONDS = 5

// Fixed timeline: rest, trial 1, rest, trial 2, ... (seconds from the start of the script)
const TIMELINE = (() => {
  let t = 0
  return TEST_SCRIPT.map((trial) => {
    const startS = t + REST_SECONDS
    t = startS + trial.seconds
    return { trial, startS, endS: t }
  })
})()
export const SCRIPT_SECONDS = TIMELINE[TIMELINE.length - 1].endS + REST_SECONDS

// One trial as it actually happened (times in seconds since the TRIP started, like the events)
export type TrialRecord = { index: number; trial: ScriptTrial; cueT: number; endT: number | null }

export type TestStatus = {
  index: number // trial running now (-1 = rest)
  nextIndex: number // next trial (for "Get ready" during a rest)
  trial: ScriptTrial | null
  newCue: ScriptTrial | null // a trial started on THIS tick → speak its cue
  secondsLeft: number // until the current trial / rest ends
  done: boolean
}

// Runs the script on a fixed timeline. Pure logic (no sound, no screen), so it is easy to test.
// update() is called on every tick of the Live page loop.
export function createTestRunner() {
  const records: TrialRecord[] = []
  let beginMs: number | null = null
  let activeIndex = -1

  function update(nowMs: number, tripStartMs: number): TestStatus {
    if (beginMs === null) beginMs = nowMs
    const t = (nowMs - beginMs) / 1000
    const tripSeconds = Number(((nowMs - tripStartMs) / 1000).toFixed(2))
    const index = TIMELINE.findIndex((item) => t >= item.startS && t < item.endS)

    let newCue: ScriptTrial | null = null
    if (index !== activeIndex) {
      if (activeIndex !== -1) records[records.length - 1].endT = tripSeconds // trial window ended
      if (index !== -1) {
        records.push({ index, trial: TIMELINE[index].trial, cueT: tripSeconds, endT: null })
        newCue = TIMELINE[index].trial
      }
      activeIndex = index
    }

    const nextIndex = TIMELINE.findIndex((item) => item.startS > t)
    const boundary = index !== -1 ? TIMELINE[index].endS : nextIndex !== -1 ? TIMELINE[nextIndex].startS : SCRIPT_SECONDS
    return {
      index,
      nextIndex,
      trial: index !== -1 ? TIMELINE[index].trial : null,
      newCue,
      secondsLeft: Math.max(0, boundary - t),
      done: t >= SCRIPT_SECONDS,
    }
  }

  // The trials so far (a session stopped early keeps the trials it reached)
  function finish(nowMs: number, tripStartMs: number): TrialRecord[] {
    const last = records[records.length - 1]
    if (last && last.endT === null) last.endT = Number(((nowMs - tripStartMs) / 1000).toFixed(2))
    return records
  }

  return { update, finish }
}

// Simulated speed during a test session: above the limit in overspeed trials, otherwise clearly below
// it (but not "stopped", so phone and distraction warnings are still given).
export function testSpeedKmh(trial: ScriptTrial | null, speedLimitKmh: number): number {
  if (trial?.overspeed) return speedLimitKmh + CONFIG.OVERSPEED_TOLERANCE_KMH + 15
  return Math.max(CONFIG.STOPPED_SPEED_KMH + 10, speedLimitKmh - 20)
}

// Speak a cue. It interrupts any warning still being spoken, so the cue starts at once
// (the cue time is then the real start of the instruction).
export function speakCue(text: string) {
  if (!speechAvailable()) return // the cue is still shown on screen
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))
}

// Trials as test_trials rows. detected / event_t / delays are filled in by scoreTrial (testMetrics.ts).
export function testTrialRows(sessionId: string, records: TrialRecord[]): TestTrialRow[] {
  return records.map((record) => ({
    id: `${sessionId}-${record.index}`,
    session_id: sessionId,
    trial: record.trial.trial,
    detector: record.trial.detector,
    expected: record.trial.expected,
    detected: null,
    cue_t: record.cueT,
    end_t: record.endT,
    event_t: null,
    delay_s: null,
    warning_delay_s: null,
  }))
}

// ---------- The prepared session (chosen on the Settings page, used on the Live page) ----------

export type SessionConditions = {
  device: 'laptop' | 'phone'
  lighting: 'normal' | 'low' | 'bright'
  lux: number | null
  eyewear: 'none' | 'glasses' | 'sunglasses'
  passenger: boolean
  driverSide: 'left' | 'right' // driver's seat as seen on screen (used when a passenger is visible)
}

export type PreparedSession = {
  enabled: boolean // Settings → Test mode switch
  participant: ParticipantRow | null
  conditions: SessionConditions
}

const PREPARED_KEY = 'drivesafe-test-session'

export function defaultPreparedSession(): PreparedSession {
  const isPhone = typeof navigator !== 'undefined' && /Mobi|Android|iPhone/i.test(navigator.userAgent)
  return {
    enabled: false,
    participant: null,
    conditions: { device: isPhone ? 'phone' : 'laptop', lighting: 'normal', lux: null, eyewear: 'none', passenger: false, driverSide: 'right' },
  }
}

export function loadPreparedSession(): PreparedSession {
  try {
    const saved = JSON.parse(localStorage.getItem(PREPARED_KEY) ?? 'null')
    if (!saved || typeof saved !== 'object') return defaultPreparedSession()
    const defaults = defaultPreparedSession()
    return { ...defaults, ...saved, conditions: { ...defaults.conditions, ...saved.conditions } }
  } catch {
    return defaultPreparedSession()
  }
}

export function savePreparedSession(prepared: PreparedSession) {
  try {
    localStorage.setItem(PREPARED_KEY, JSON.stringify(prepared))
  } catch {
    // storage blocked: the choice works on this page only
  }
}

// A new sessions row for a test session that is starting now
export function createSessionRow(participant: ParticipantRow, conditions: SessionConditions): SessionRow {
  return {
    id: createTripId(),
    participant_id: participant.id,
    device: conditions.device,
    lighting: conditions.lighting,
    lux: conditions.lux,
    eyewear: conditions.eyewear,
    passenger: conditions.passenger,
    driver_side: conditions.passenger ? conditions.driverSide : null,
    created_at: new Date().toISOString(),
  }
}
