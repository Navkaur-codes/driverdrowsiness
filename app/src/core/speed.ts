// Speed monitoring: GPS speed (or a simulated speed) -> overspeed events, distance, average/max speed.
import { CONFIG } from './config'

// ---------- Part 1: reading the GPS ----------

const EARTH_RADIUS_KM = 6371

// Distance between two GPS points on the Earth's surface (haversine formula), in km.
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
}

// Start watching the GPS. Calls onReading(speedKmh, status) whenever there is news.
// speedKmh is smoothed (average of the last few good readings); null = no reliable speed yet.
// Returns a function that stops watching.
export function startGpsWatch(onReading: (speedKmh: number | null, status: string) => void): () => void {
  if (!('geolocation' in navigator)) {
    onReading(null, 'GPS not available on this device')
    return () => {}
  }

  let lastFix: { lat: number; lon: number; time: number } | null = null
  const recentSpeeds: number[] = []

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude, accuracy, speed } = position.coords

      // Ignore inaccurate fixes (e.g. indoors) — they make the speed jump around
      if (accuracy > CONFIG.GPS_MAX_ACCURACY_M) {
        onReading(null, `low GPS accuracy (${Math.round(accuracy)} m)`)
        return
      }

      // Speed from the GPS chip (m/s -> km/h); if missing, compute it from distance / time since the last fix
      let speedKmh: number | null = speed !== null && speed >= 0 ? speed * 3.6 : null
      if (speedKmh === null && lastFix) {
        const hours = (position.timestamp - lastFix.time) / 3_600_000
        if (hours > 0) speedKmh = haversineKm(lastFix.lat, lastFix.lon, latitude, longitude) / hours
      }
      lastFix = { lat: latitude, lon: longitude, time: position.timestamp }
      if (speedKmh === null) {
        onReading(null, 'waiting for movement')
        return
      }

      // Smooth: average of the last N readings
      recentSpeeds.push(speedKmh)
      if (recentSpeeds.length > CONFIG.SPEED_SMOOTHING_SAMPLES) recentSpeeds.shift()
      const smoothed = recentSpeeds.reduce((sum, v) => sum + v, 0) / recentSpeeds.length
      onReading(smoothed, 'ok')
    },
    (error) => {
      const messages: Record<number, string> = {
        1: 'location permission denied',
        2: 'location unavailable',
        3: 'GPS timeout — waiting',
      }
      onReading(null, messages[error.code] ?? 'GPS error')
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
  )

  return () => navigator.geolocation.clearWatch(watchId)
}

// ---------- Part 2: overspeed, distance, average/max (same for GPS and simulation) ----------

export type SpeedResult = {
  isOverspeed: boolean
  overspeedEvents: number
  overspeedSeconds: number // duration of the current/last overspeed period
  totalOverspeedSeconds: number
  distanceKm: number
  avgSpeedKmh: number
  maxSpeedKmh: number
}

// Gaps longer than this (e.g. the tab was in the background) are not used for distance
const MAX_STEP_MS = 2000

export function createSpeedMonitor() {
  let overSince: number | null = null
  let eventCounted = false
  let overspeedEvents = 0
  let overspeedSeconds = 0
  let finishedOverspeedSeconds = 0 // total of the periods that already ended
  let distanceKm = 0
  let maxSpeedKmh = 0
  let startTime: number | null = null
  let lastTime: number | null = null

  // Call once per frame with the current speed (null = unknown) and the user's speed limit.
  function update(speedKmh: number | null, nowMs: number, limitKmh: number): SpeedResult {
    startTime ??= nowMs

    // Distance = speed x time, added up every frame
    if (lastTime !== null && speedKmh !== null) {
      const step = nowMs - lastTime
      if (step > 0 && step <= MAX_STEP_MS) distanceKm += (speedKmh * step) / 3_600_000
    }
    lastTime = nowMs
    if (speedKmh !== null) maxSpeedKmh = Math.max(maxSpeedKmh, speedKmh)

    // Overspeed: above limit + tolerance continuously for >= OVERSPEED_SECONDS = one event
    const over = speedKmh !== null && speedKmh > limitKmh + CONFIG.OVERSPEED_TOLERANCE_KMH
    if (over) {
      if (overSince === null) overSince = nowMs
      const seconds = (nowMs - overSince) / 1000
      if (seconds >= CONFIG.OVERSPEED_SECONDS && !eventCounted) {
        eventCounted = true
        overspeedEvents++
      }
      if (eventCounted) overspeedSeconds = seconds
    } else {
      if (eventCounted) finishedOverspeedSeconds += overspeedSeconds // period ended: add it to the total
      overSince = null
      eventCounted = false
    }

    // Average speed = distance / time since monitoring started (includes stops, like a car's trip computer)
    const hours = (nowMs - startTime) / 3_600_000
    const avgSpeedKmh = hours > 0 ? distanceKm / hours : 0

    return {
      isOverspeed: eventCounted,
      overspeedEvents,
      overspeedSeconds,
      totalOverspeedSeconds: finishedOverspeedSeconds + (eventCounted ? overspeedSeconds : 0),
      distanceKm,
      avgSpeedKmh,
      maxSpeedKmh,
    }
  }

  return { update }
}
