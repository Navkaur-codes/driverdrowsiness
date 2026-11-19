// Tones made with the Web Audio API (the browser version of winsound.Beep(1000, 500) in the minor project).
// playBeep() is a single short tone; startAlarm()/stopAlarm() run the continuous loud alarm used at CRITICAL risk.
import { CONFIG } from './config'

let audioContext: AudioContext | null = null

// volume 0–1 (0.3 = not full volume). type 'square' sounds harsher and louder than 'sine'.
export function playBeep(frequency = 1000, durationMs = 400, volume = 0.3, type: OscillatorType = 'sine') {
  audioContext ??= new AudioContext()
  // Browsers start audio "suspended" until the user has interacted with the page
  if (audioContext.state === 'suspended') audioContext.resume()

  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  oscillator.type = type
  oscillator.frequency.value = frequency
  gain.gain.value = volume
  oscillator.connect(gain).connect(audioContext.destination)

  oscillator.start()
  oscillator.stop(audioContext.currentTime + durationMs / 1000)
}

// ---------- Continuous alarm (CRITICAL risk) ----------

let alarmTimer: number | null = null // null = alarm is not running
let alarmHigh = true // alternates high / low tone like a siren

// Starts the alarm. Safe to call every frame: does nothing if it is already running.
export function startAlarm() {
  if (alarmTimer !== null) return

  const beepOnce = () => {
    const frequency = alarmHigh ? CONFIG.CRITICAL_ALARM_HIGH_HZ : CONFIG.CRITICAL_ALARM_LOW_HZ
    alarmHigh = !alarmHigh
    playBeep(frequency, CONFIG.CRITICAL_ALARM_ON_MS, CONFIG.CRITICAL_ALARM_VOLUME, 'square')
  }

  beepOnce() // first beep straight away, not after one interval
  alarmTimer = window.setInterval(beepOnce, CONFIG.CRITICAL_ALARM_ON_MS + CONFIG.CRITICAL_ALARM_OFF_MS)
}

// Stops the alarm. Safe to call when it is not running.
export function stopAlarm() {
  if (alarmTimer === null) return
  clearInterval(alarmTimer)
  alarmTimer = null
  alarmHigh = true
}
