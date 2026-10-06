// Keeps the screen on while the Live page is open (Screen Wake Lock API, built into the browser).
// Why: on a dashboard nobody touches the phone, so it would go to sleep after a short time,
// the camera would stop, and so would all detection.
// The browser drops the lock whenever the page is hidden (other app, screen off by hand),
// so we ask for it again each time the page becomes visible.

export function wakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator
}

// Starts keeping the screen on. Returns a function that stops it (call it when leaving the page).
export function keepScreenOn(): () => void {
  if (!wakeLockSupported()) return () => {}

  let lock: WakeLockSentinel | null = null
  let stopped = false

  async function request() {
    if (stopped || document.visibilityState !== 'visible') return
    try {
      const newLock = await navigator.wakeLock.request('screen')
      if (stopped) newLock.release() // the page was left while waiting
      else lock = newLock
    } catch {
      // Refused (e.g. battery saver). Monitoring still works; the screen may just turn off.
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') request()
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  request()

  return () => {
    stopped = true
    document.removeEventListener('visibilitychange', onVisibilityChange)
    lock?.release().catch(() => {})
    lock = null
  }
}
