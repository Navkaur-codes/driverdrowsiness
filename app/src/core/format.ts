// Small helpers for showing times in the Trip Report and History.

// Seconds -> "m:ss" (e.g. 75 -> "1:15"), used on chart time axes and the event list
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Seconds -> readable duration (e.g. 45 -> "45 s", 754 -> "12 min 34 s", 3900 -> "1 h 5 min")
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`
}

// ISO date-time -> local "6 Oct 2026, 14:30"
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
