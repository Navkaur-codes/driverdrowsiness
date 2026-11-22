// Adaptive voice warnings (replace the minor project's fixed beep).
// The message depends on the TYPE of problem, its SEVERITY (risk level), PERSISTENCE (events already
// require 1.5–3 s) and REPETITION (stronger wording if it happens again), with cooldowns so it does not nag.
import { CONFIG } from './config'
import { playBeep } from './beep'
import type { DriverSignals, RiskLevel, Warning, WarningType } from './signals'

// Most important first
const PRIORITY: WarningType[] = ['critical', 'drowsy', 'camera', 'phone', 'distraction', 'overspeed', 'mild']

const MESSAGES: Record<WarningType, { normal: string; escalated: string }> = {
  critical: {
    normal: 'High risk detected. Please slow down and stay alert.',
    escalated: 'Danger. High risk again. Slow down and stop safely as soon as possible.',
  },
  drowsy: {
    normal: 'Warning. You appear drowsy.',
    escalated: 'Warning again. You appear drowsy. Please take a break.',
  },
  // Final plan Step 8: monitoring cannot work (no face for FACE_LOST_ALERT_SECONDS, or the picture is too dark)
  camera: {
    normal: 'Face not visible or the camera is too dark. Please check the camera.',
    escalated: 'Monitoring is not working. Check the camera position and the light.',
  },
  phone: {
    normal: 'Please avoid using your phone while driving.',
    escalated: 'Put the phone away now. Keep your hands and eyes on driving.',
  },
  distraction: {
    normal: 'Please keep your eyes on the road.',
    escalated: 'Eyes on the road. You keep looking away.',
  },
  overspeed: {
    normal: 'You are exceeding the speed limit.',
    escalated: 'Slow down. You are still over the speed limit.',
  },
  mild: {
    normal: 'Please stay alert.',
    escalated: 'You seem tired. Consider taking a short break.',
  },
}

// Which warning types are active right now (in priority order)?
export function activeWarningTypes(s: DriverSignals, shownLevel: RiskLevel): WarningType[] {
  // Stopped (e.g. at a red light): looking away or at the phone is not warned about.
  // Unknown speed counts as moving, to stay on the safe side.
  const stopped = s.speedKmh !== null && s.speedKmh < CONFIG.STOPPED_SPEED_KMH

  const active: Record<WarningType, boolean> = {
    critical: shownLevel === 'CRITICAL',
    drowsy: s.faceDetected && s.eyeState === 'drowsy',
    camera: s.cameraProblem !== null,
    phone: s.isPhoneUse && !stopped,
    distraction: s.offRoadSeconds >= CONFIG.DISTRACTION_SECONDS && !stopped,
    overspeed: s.isOverspeed,
    mild: s.yawnsPer10Min >= CONFIG.MILD_FATIGUE_YAWNS_PER_10MIN || s.perclos >= CONFIG.MILD_FATIGUE_PERCLOS,
  }
  return PRIORITY.filter((type) => active[type])
}

// Problems that come as separate EPISODES (each one is also counted as a new event).
// A new episode is always warned about, even inside the cooldown — the cooldown only stops
// repeats while ONE episode continues. ('mild' and 'critical' keep the plain cooldown.)
const EPISODE_TYPES: WarningType[] = ['drowsy', 'camera', 'phone', 'distraction', 'overspeed']

// Decides WHEN and WHAT to warn. Pure logic (no sound), so it is easy to test.
export function createWarningManager() {
  const lastSaid: Partial<Record<WarningType, number>> = {} // time each type was last spoken
  let activeBefore: WarningType[] = [] // active types on the previous update

  // Returns a new Warning if one should be given now, otherwise null.
  function update(s: DriverSignals, shownLevel: RiskLevel, nowMs: number): Warning | null {
    const types = activeWarningTypes(s, shownLevel)
    const wasActive = activeBefore
    activeBefore = types

    const type = types[0] // most important active problem
    if (!type) return null

    // Cooldown: same type not repeated too soon. If the most important problem is cooling down,
    // stay silent (do not fall back to a less important message — that would nag the driver).
    const cooldownMs = (type === 'critical' ? CONFIG.CRITICAL_WARNING_COOLDOWN_SECONDS : CONFIG.WARNING_COOLDOWN_SECONDS) * 1000
    const previous = lastSaid[type]
    const newEpisode = EPISODE_TYPES.includes(type) && !wasActive.includes(type)
    if (previous !== undefined && nowMs - previous < cooldownMs && !newEpisode) return null

    // Escalation: the same problem was already warned about recently -> stronger wording
    const escalated = previous !== undefined && nowMs - previous < CONFIG.ESCALATION_WINDOW_MINUTES * 60_000
    lastSaid[type] = nowMs

    return { type, message: escalated ? MESSAGES[type].escalated : MESSAGES[type].normal, escalated, time: nowMs }
  }

  return { update }
}

// ---------- Output: voice + tone ----------

// "Test warnings" (Settings page): plays each warning once, a few seconds apart, through the same
// announce() used while driving. onMessage reports the text being played (null = finished).
// Returns a function that stops the test.
export function playTestWarnings(voiceEnabled: boolean, onMessage: (text: string | null) => void): () => void {
  const GAP_MS = 4000
  const timers = PRIORITY.map((type, i) =>
    window.setTimeout(() => {
      const message = MESSAGES[type].normal
      announce({ type, message, escalated: false, time: 0 }, voiceEnabled)
      onMessage(message)
    }, i * GAP_MS),
  )
  timers.push(window.setTimeout(() => onMessage(null), PRIORITY.length * GAP_MS))

  return () => {
    timers.forEach(clearTimeout)
    stopSpeech()
    onMessage(null)
  }
}

export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

// Play a warning. Voice when enabled and available; a tone for urgent ones; tone-only fallback otherwise.
// (The on-screen banner text is shown by the Live page from DriverSignals.lastWarning.)
// onSpeechStart is called when the voice really starts (used to log the warning delay).
export function announce(warning: Warning, voiceEnabled: boolean, onSpeechStart?: () => void) {
  const urgent = warning.type === 'critical' || warning.type === 'drowsy' || warning.escalated
  const useVoice = voiceEnabled && speechAvailable()

  // Critical risk has no beep here: the Live page plays a continuous loud alarm (startAlarm in beep.ts)
  // for as long as the shown level is CRITICAL, even with voice turned off.
  if (warning.type !== 'critical' && (urgent || !useVoice)) {
    playBeep(1000, 400) // urgent warnings, or the only sound when voice is off
  }

  if (useVoice) {
    const utterance = new SpeechSynthesisUtterance(warning.message)
    utterance.rate = 1.05
    utterance.onstart = () => onSpeechStart?.()
    // While a test cue is being spoken, the warning waits until the cue ends (the participant must hear
    // the instruction). Otherwise the newest warning replaces any warning still being spoken.
    if (cueSpeaking) speakAfterCurrent(utterance)
    else speakInterrupting(utterance)
  }
}

// ---------- Speech: one place that talks, so cues and warnings never cut each other off by mistake ----------

let cueSpeaking = false // a test-mode cue is being spoken (warnings wait for it)
let cueSafetyTimer = 0
let restartTimer: number | null = null // a message waiting for the short pause after cancel()
let waiting: SpeechSynthesisUtterance[] = [] // spoken in order once that pause is over

// Add to the end of what is being said (the browser speaks it afterwards)
function speakAfterCurrent(utterance: SpeechSynthesisUtterance) {
  if (restartTimer !== null) waiting.push(utterance) // keep the order: after the message still waiting
  else window.speechSynthesis.speak(utterance)
}

// Stop what is being said and say this instead. Speaking straight after cancel() can make the browser
// drop the new message silently, so it is spoken after SPEECH_RESTART_DELAY_MS.
function speakInterrupting(utterance: SpeechSynthesisUtterance) {
  const synth = window.speechSynthesis
  if (!synth.speaking && !synth.pending && restartTimer === null) {
    synth.speak(utterance) // nothing to interrupt
    return
  }
  synth.cancel()
  waiting = [utterance] // anything else still waiting is replaced by this newer message
  if (restartTimer !== null) clearTimeout(restartTimer)
  restartTimer = window.setTimeout(() => {
    restartTimer = null
    const list = waiting
    waiting = []
    list.forEach((u) => synth.speak(u))
  }, CONFIG.SPEECH_RESTART_DELAY_MS)
}

// Test mode: speak a cue. It interrupts a warning (the instruction comes first), and warnings given
// while it is spoken wait until it ends.
export function speakCueText(text: string) {
  if (!speechAvailable()) return // the cue is still shown on screen
  const utterance = new SpeechSynthesisUtterance(text)
  const cueDone = () => {
    cueSpeaking = false
    clearTimeout(cueSafetyTimer)
  }
  utterance.onend = cueDone
  utterance.onerror = cueDone
  cueSpeaking = true
  clearTimeout(cueSafetyTimer)
  cueSafetyTimer = window.setTimeout(cueDone, CONFIG.CUE_MAX_SPEAK_SECONDS * 1000) // never wait forever
  speakInterrupting(utterance)
}

// Stop all speech now (leaving the Live page, stopping the warning test)
export function stopSpeech() {
  if (restartTimer !== null) clearTimeout(restartTimer)
  restartTimer = null
  waiting = []
  cueSpeaking = false
  clearTimeout(cueSafetyTimer)
  if (speechAvailable()) window.speechSynthesis.cancel()
}
