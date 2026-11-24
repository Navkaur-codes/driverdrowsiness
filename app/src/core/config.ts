// All thresholds and timings in ONE place.
// Logic files import from here instead of using hard-coded numbers,
// so every value is easy to find, explain and tune.
// New phases add their own section below.

// ---------- Phase 1: Face tracking + EAR (drowsiness) ----------

// Same eye landmark indices as the minor project (drowsyfinal.py).
// Order per eye: [p1, p2, p3, p4, p5, p6] -> p1/p4 = corners, p2-p6 and p3-p5 = vertical pairs.
export const LEFT_EYE = [362, 385, 387, 263, 373, 380]
export const RIGHT_EYE = [33, 160, 158, 133, 153, 144]

export const CONFIG = {
  // How many faces MediaPipe looks for (driver + front passenger + one more, e.g. in the back).
  // The driver is then chosen by the "Driver's seat" setting (pickDriverIndex in faceTracker.ts).
  MAX_FACES: 3,

  // EAR below this value = eye closed.
  // Starts at the minor project's value (0.3); tune after checking real values from the web model.
  EAR_THRESHOLD: 0.3,

  // Eyes closed continuously for this many seconds = drowsy.
  // Replaces the minor project's FRAME_LIMIT = 15 frames, so it works the same at any FPS.
  CLOSURE_SECONDS: 1.5,

  // PERCLOS = % of time the eyes were closed within this window.
  PERCLOS_WINDOW_SECONDS: 60,
  // PERCLOS is only reported once this much eye data exists (before that it shows 0).
  // Otherwise, at the start one long blink in a few seconds of data looks like severe fatigue.
  PERCLOS_MIN_SECONDS: 30,

  // How often the screen numbers are refreshed (per second).
  // Detection runs every frame; React only re-renders this often to stay smooth.
  UI_UPDATES_PER_SECOND: 10,

  // ---------- Phase 2: Yawning (MAR) ----------

  // MAR above this value = mouth wide open. Fixed fallback, used when calibration is not available.
  MAR_THRESHOLD: 0.6,
  // Calibrated MAR threshold = normal (closed-mouth) MAR + this margin, but never below MAR_THRESHOLD_MIN.
  MAR_CALIBRATION_MARGIN: 0.3,
  MAR_THRESHOLD_MIN: 0.4,
  // Mouth wide open continuously for this long = 1 yawn (so talking does not count).
  YAWN_SECONDS: 1.5,
  // "Yawns per 10 minutes" window (used later by the risk engine).
  YAWN_RATE_WINDOW_MINUTES: 10,

  // ---------- Phase 2: Calibration ----------

  // Driver looks at the road this long at start; averages become their personal baseline.
  CALIBRATION_SECONDS: 3,
  // Personal EAR threshold = baseline (open-eye) EAR x this ratio.
  CALIBRATED_EAR_RATIO: 0.75,

  // ---------- Phase 2: Head pose + attention ----------

  // Head turned more than this (left/right), compared with the calibrated "road" position = looking away.
  YAW_LIMIT_DEG: 25,
  // Eyes are judged (EAR) only while the head is turned less than this. Further turned, the far eye
  // is hidden behind the nose, MediaPipe guesses its points and EAR drops as if the eyes were closed.
  EYE_CHECK_MAX_YAW_DEG: 25,
  // Final plan Step 8: eyes are also not judged while the head is tilted down more than this.
  // Looking down lowers the eyelids (EAR drops) without the eyes being closed; it counts as looking down instead.
  EYE_CHECK_MAX_DOWN_PITCH_DEG: 20,
  // Final plan Step 8: blink rate = blinks (closures up to BLINK_MAX_SECONDS) in this window, per minute
  BLINK_RATE_WINDOW_SECONDS: 60,
  // Final plan Step 8: "Face not visible / camera too dark" alert
  DARK_BRIGHTNESS_LIMIT: 40, // average frame brightness (0 = black, 255 = white) below this = too dark
  BRIGHTNESS_CHECK_MS: 500, // how often the brightness is measured
  FACE_LOST_ALERT_SECONDS: 3, // no face for this long = alert
  // Head tilted down more than this = looking down (lap / phone).
  PITCH_DOWN_LIMIT_DEG: 20,
  // Head tilted up more than this = looking up.
  PITCH_UP_LIMIT_DEG: 20,
  // Not looking at the road continuously for this long = 1 distraction event (short mirror checks are fine).
  DISTRACTION_SECONDS: 2,

  // ---------- Phase 3: Phone detection (pretrained YOLO) ----------

  // COCO dataset class number for "cell phone" (YOLO detects 80 classes; we keep only this one).
  PHONE_CLASS_ID: 67,
  // Minimum YOLO confidence to accept a phone box. 0.25 = Ultralytics' default; far-away or tilted
  // phones often score only 0.25–0.4. A false phone alone gives no warning (phone use also needs looking away).
  PHONE_CONFIDENCE: 0.25,
  // Boxes overlapping more than this are duplicates of the same phone (Non-Maximum Suppression).
  PHONE_NMS_IOU: 0.45,
  // Run YOLO about 4 times per second (not every frame) so face tracking stays smooth.
  PHONE_DETECT_INTERVAL_MS: 250,
  // After YOLO sees a phone, it still counts as visible for this long. One missed YOLO run (blur, tilt)
  // then does not restart the phone-use timer.
  PHONE_HOLD_MS: 1000,
  // A phone box whose centre is within this many face sizes around the face counts as "near the face"
  // (phone at the ear, phone held in front of the face). A phone on the mount is further away.
  PHONE_NEAR_FACE_MARGIN: 0.75,
  // (Phone visible + looking away/down) OR phone near the face, continuously this long = 1 phone-use event.
  PHONE_USE_SECONDS: 1.5,

  // ---------- Phase 3: Speed (simulated with the speed slider) ----------

  // Default speed limit set by the user (changeable in Settings).
  DEFAULT_SPEED_LIMIT_KMH: 60,
  // Small margin allowed above the limit before it counts as overspeed.
  OVERSPEED_TOLERANCE_KMH: 5,
  // Above limit + tolerance continuously this long = 1 overspeed event.
  OVERSPEED_SECONDS: 3,

  // ---------- Phase 4: Risk engine ----------

  // Maximum risk points for each factor (score = sum of points x severity, capped at 100).
  // Order of danger: eyes closed > phone / overspeed > looking away > yawning.
  RISK_POINTS: {
    drowsy: 60,
    phone: 50,
    overspeed: 50,
    distraction: 40,
    yawn: 20,
  },

  // When each factor's severity reaches 1.0 (full points)
  DROWSY_FULL_CLOSURE_SECONDS: 2, // eyes closed this long
  // A normal blink lasts ~0.1–0.4 s: closures up to this long add no drowsy risk
  // and are not counted in PERCLOS (ear.ts)
  BLINK_MAX_SECONDS: 0.5,
  DROWSY_FULL_PERCLOS: 30, // or PERCLOS this high (%)
  YAWN_FULL_PER_10MIN: 3, // or this many yawns in 10 minutes
  DISTRACTION_FULL_SECONDS: 3, // looking away this long
  OVERSPEED_FULL_PERCENT: 20, // speed this % above limit + tolerance

  // Extra distraction severity when the driver keeps looking away again and again
  REPEATED_DISTRACTION_COUNT: 3, // this many distraction events...
  REPEATED_DISTRACTION_MINUTES: 5, // ...within this many minutes
  REPEATED_DISTRACTION_BONUS: 0.2,

  // A phone that is only visible (not in use) is a small risk
  PHONE_VISIBLE_SEVERITY: 0.3,

  // Speed context: phone/distraction matter less when stopped, more at high speed
  STOPPED_SPEED_KMH: 5,
  STOPPED_FACTOR: 0.3,
  HIGH_SPEED_KMH: 60,
  HIGH_SPEED_FACTOR: 1.2,

  // Combination rule: this many factors at this severity at the same time = CRITICAL
  COMBINATION_MIN_FACTORS: 2,
  COMBINATION_SEVERITY: 0.7,

  // Risk level limits (score 0–100): LOW < 25 <= MEDIUM < 50 <= HIGH < 75 <= CRITICAL
  RISK_MEDIUM_FROM: 25,
  RISK_HIGH_FROM: 50,
  RISK_CRITICAL_FROM: 75,

  // Hysteresis: a new level must hold this long before it is shown (stops flickering)
  RISK_RAISE_HOLD_SECONDS: 1,
  RISK_LOWER_HOLD_SECONDS: 3,

  // ---------- Phase 4: Voice warnings ----------

  // The same warning type is not repeated within this time
  WARNING_COOLDOWN_SECONDS: 20,
  CRITICAL_WARNING_COOLDOWN_SECONDS: 8,
  // Same warning again within this time -> stronger wording + tone
  ESCALATION_WINDOW_MINUTES: 5,
  // "Mild fatigue" warning when yawns in the last 10 min or PERCLOS reach these
  MILD_FATIGUE_YAWNS_PER_10MIN: 2,
  MILD_FATIGUE_PERCLOS: 15,

  // ---------- Final fixes: continuous loud alarm while the shown risk level is CRITICAL ----------
  // Square-wave beeps alternating high / low (siren-like), ON ms of sound then OFF ms of silence
  CRITICAL_ALARM_HIGH_HZ: 1400,
  CRITICAL_ALARM_LOW_HZ: 1000,
  CRITICAL_ALARM_ON_MS: 250,
  CRITICAL_ALARM_OFF_MS: 150,
  CRITICAL_ALARM_VOLUME: 0.6, // 0–1 (normal warning beeps use 0.3)

  // ---------- Phase 5: Trip logging, report, history ----------

  // One sample of all signals every second (events keep their exact times).
  // 1/s keeps a 1-hour trip at ~0.9 MB, so it fits in browser storage (~5 MB).
  LOG_INTERVAL_MS: 1000,
  // A "drowsiness event" = PERCLOS rising to this % (a sustained fatigue episode)
  DROWSINESS_EVENT_PERCLOS: 15,
  // Safety score = 100 - average risk score - event penalties (clamped 0–100).
  // Points removed for each event in the trip:
  SAFETY_PENALTIES: {
    eye_closure: 8,
    phone_use: 8,
    drowsiness: 6,
    overspeed: 5,
    distraction: 4,
    yawn: 2,
  },
  // Keep only the most recent trips in History (browser storage is small)
  MAX_SAVED_TRIPS: 10,
  // Final plan Step 6: a detection counts for a test trial if its event starts between the cue and
  // the end of the trial + this tolerance (e.g. the eyes-closed timer needs a moment after the cue)
  TEST_MATCH_TOLERANCE_SECONDS: 2,
  // Speech: when a new message cuts off one being spoken, wait this long after cancel() before speaking.
  // (Speaking straight after cancel() can make the browser drop the new message silently.)
  SPEECH_RESTART_DELAY_MS: 150,
  // A test cue counts as "being spoken" for at most this long (safety, in case the end is never reported)
  CUE_MAX_SPEAK_SECONDS: 8,
}
