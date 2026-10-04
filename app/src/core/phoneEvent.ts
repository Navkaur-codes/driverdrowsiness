// Possible phone-use rule. Combines two different sources of evidence:
//   YOLO      -> is a phone OBJECT visible?            (phoneDetector.ts)
//   MediaPipe -> is the driver looking away from road? (attention.ts)
// plus TIME: both must last >= PHONE_USE_SECONDS.
// YOLO alone never decides "usage": a phone on the dashboard while the driver watches the road is not counted.
import { CONFIG } from './config'
import type { AttentionState } from './signals'

// Directions that fit holding/looking at a phone ('up' does not)
const LOOKING_AWAY: AttentionState[] = ['down', 'left', 'right', 'away']

export type PhoneUseResult = {
  isPhoneUse: boolean
  phoneUseEvents: number
  phoneUseSeconds: number // duration of the current/last phone-use period
}

export function createPhoneUseMonitor() {
  let since: number | null = null // time when phone + looking away started
  let eventCounted = false
  let phoneUseEvents = 0
  let phoneUseSeconds = 0

  // phoneVisible = YOLO sees a phone OR the "Simulate phone" demo switch is on.
  function update(phoneVisible: boolean, attention: AttentionState, nowMs: number): PhoneUseResult {
    const evidence = phoneVisible && LOOKING_AWAY.includes(attention)

    if (evidence) {
      if (since === null) since = nowMs
      const seconds = (nowMs - since) / 1000

      // Lasted long enough -> count ONE possible phone-use event for this period
      if (seconds >= CONFIG.PHONE_USE_SECONDS && !eventCounted) {
        eventCounted = true
        phoneUseEvents++
      }
      if (eventCounted) phoneUseSeconds = seconds // keeps growing while it continues
    } else {
      since = null
      eventCounted = false
    }

    return { isPhoneUse: eventCounted, phoneUseEvents, phoneUseSeconds }
  }

  return { update }
}
