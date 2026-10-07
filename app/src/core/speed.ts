// Speed monitoring: the simulated speed (speed slider on the Live page) -> overspeed events,
// distance, average/max speed. (Phone GPS was removed for now, 07 Oct; any speed source can feed update().)
import { CONFIG } from './config'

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
