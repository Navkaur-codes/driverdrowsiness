// Placeholder alarm for Phase 1: a short beep made with the Web Audio API
// (the browser version of winsound.Beep(1000, 500) in the minor project).
// Phase 4 replaces this with adaptive voice warnings.

let audioContext: AudioContext | null = null

export function playBeep(frequency = 1000, durationMs = 400) {
  audioContext ??= new AudioContext()
  // Browsers start audio "suspended" until the user has interacted with the page
  if (audioContext.state === 'suspended') audioContext.resume()

  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  oscillator.frequency.value = frequency
  gain.gain.value = 0.3 // not full volume
  oscillator.connect(gain).connect(audioContext.destination)

  oscillator.start()
  oscillator.stop(audioContext.currentTime + durationMs / 1000)
}
