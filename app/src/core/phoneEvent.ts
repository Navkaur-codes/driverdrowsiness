// Possible phone-use rule. Combines two different sources of evidence:
//   YOLO      -> is a phone OBJECT visible?            (phoneDetector.ts)
//   MediaPipe -> is the driver looking away from road? (attention.ts)
// plus TIME: the evidence must last >= PHONE_USE_SECONDS.
// Evidence = phone visible AND looking away/down, OR a phone held NEAR THE FACE (at the ear, in front of
// the face): then the driver can still face the road, so looking away alone would miss it.
// A phone on the dashboard mount while the driver watches the road is not counted.
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { CONFIG } from './config'
import type { AttentionState, PhoneBox } from './signals'

// Directions that fit holding/looking at a phone ('up' does not)
const LOOKING_AWAY: AttentionState[] = ['down', 'left', 'right', 'away']

export type PhoneUseResult = {
  isPhoneUse: boolean
  phoneUseEvents: number
  phoneUseSeconds: number // duration of the current/last phone-use period
}

// Is the centre of the phone box inside the face box made bigger by PHONE_NEAR_FACE_MARGIN on every side?
// (YOLO boxes and face points both use 0–1 coordinates of the same camera frame.)
export function phoneNearFace(box: PhoneBox, landmarks: NormalizedLandmark[]): boolean {
  const xs = landmarks.map((p) => p.x)
  const ys = landmarks.map((p) => p.y)
  const left = Math.min(...xs)
  const right = Math.max(...xs)
  const top = Math.min(...ys)
  const bottom = Math.max(...ys)
  const marginX = (right - left) * CONFIG.PHONE_NEAR_FACE_MARGIN
  const marginY = (bottom - top) * CONFIG.PHONE_NEAR_FACE_MARGIN
  const centreX = box.x + box.width / 2
  const centreY = box.y + box.height / 2
  return centreX >= left - marginX && centreX <= right + marginX && centreY >= top - marginY && centreY <= bottom + marginY
}

export function createPhoneUseMonitor() {
  let since: number | null = null // time when phone + looking away started
  let eventCounted = false
  let phoneUseEvents = 0
  let phoneUseSeconds = 0

  // phoneVisible = YOLO sees a phone OR the "Simulate phone" demo switch is on.
  // nearFace = YOLO sees a phone close to the driver's face (see phoneNearFace).
  function update(phoneVisible: boolean, nearFace: boolean, attention: AttentionState, nowMs: number): PhoneUseResult {
    const evidence = (phoneVisible && LOOKING_AWAY.includes(attention)) || nearFace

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
