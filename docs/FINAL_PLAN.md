# FINAL PLAN — Driver Drowsiness Detection System 2.0 (Major Project)

> **Status of this file:** the single approved plan for finishing the major project, as agreed with the user on **2026-11-19**. It adds to [PLAN.md](PLAN.md) (the original Phases 0–6 plan, all built) and replaces nothing that already works.
> When a task is done, tick it here and also update [progress.md](progress.md), [CLAUDE.md](CLAUDE.md), [VIVA_NOTES.md](VIVA_NOTES.md) and, for user-visible changes, [USER_GUIDE.md](USER_GUIDE.md).

---

## 1. Project in one paragraph
**Driver Drowsiness Detection System 2.0** is a browser-based (React + TypeScript) multimodal driver-safety system for a phone mounted on the dashboard or a laptop. It:
- detects **drowsiness and fatigue**: EAR, eye closure ≥ 1.5 s, PERCLOS, blink rate, yawning via MAR;
- detects **distraction** from head pose;
- detects **mobile-phone use** with a pretrained YOLO11n phone detector plus looking away plus persistence;
- detects **overspeed** against a user-set limit.

All factors are combined in an **explainable rule-based risk engine** (score 0–100 → LOW / MEDIUM / HIGH / CRITICAL), which gives **adaptive voice warnings** and a **continuous loud alarm at CRITICAL**. Trips are logged, reported and stored in a **Supabase** database. The system is **evaluated** with volunteers under four conditions using a built-in **test mode and Results page**.

## 2. Official objectives → how they are met
| Objective | Met by | Evidence |
|---|---|---|
| **O1** Analyse existing vision-based approaches and their limitations | `docs/Objective1_Literature_Analysis.pdf` (P1 EAR paper, P2 MediaPipe, P3 MobileYOLO, minor project) + limitation → solution table | Report Chapter 2 |
| **O2** Develop a multimodal monitoring and risk system with adaptive voice warnings | The app (Phases 1–6, all built) + final fixes and enhancements (Section 5) | Report Chapters 3–6, output screens |
| **O3** Evaluate under different driving conditions | Test mode + Results page + Supabase + data collection (Sections 6–7) | Report Chapter 8, results tables |

## 3. Final decisions (approved by the user)
| # | Decision |
|---|---|
| D1 | **No comparison with the minor project** in the evaluation. The minor project is only the starting point in Objective 1. |
| D2 | **Speed:** speed slider only. **GPS is not included**; it appears only in *Future Scope*. No special speed/GPS content is added anywhere else. |
| D3 | **Evaluation conditions (only 4):** C1 lighting, C2 eyewear, C3 different drivers, C4 passenger in frame. |
| D4 | **Metrics are calculated inside the app** (pure functions + Results page), not in Excel or Python. |
| D5 | **Database: Supabase** (cloud PostgreSQL via `@supabase/supabase-js`), with localStorage as the offline fallback. New dependency approved by the user on 2026-11-19. |
| D6 | **Test-session data is also saved as project files** (`evaluation/results/`) through a dev-server endpoint; if that isn't available, the files are downloaded instead. |
| D7 | **Only 3 enhancements:** (1) "face not visible / camera too dark" alert, (2) ignore eye closure while the head is tilted down, (3) blink rate. |
| D8 | **Two fixes first:** (A) continuous loud alarm while the risk is CRITICAL, (B) the risk ring must match the shown risk level. |
| D9 | **Safety:** all tests at a desk setup or in a parked car with the engine off, **never while driving**. Participants give consent; only codes (P01…) are stored, never names, video or images. |
| D10 | **Git:** Claude does not commit, push or create branches. The user does git and the Vercel deployment. |

## 4. Approved technology stack (final)
- **App:** React + TypeScript + Vite + Tailwind CSS + lucide-react + react-router-dom
- **Face:** `@mediapipe/tasks-vision` FaceLandmarker (local model files)
- **Phone:** pretrained YOLO11n → ONNX (320 px) → `onnxruntime-web` (WASM), class 67 "cell phone" only
- **Speed:** speed slider vs. user-set limit
- **Voice / sound:** Web Speech API + Web Audio API (tones, continuous alarm)
- **Storage:** **Supabase** + localStorage fallback + CSV/JSON export + session files
- **Charts / animation:** Recharts; GSAP (polish only)
- **Dev:** `@vitejs/plugin-basic-ssl` + `vite --host` (HTTPS for phone testing)

Nothing else is added without asking the user.

---

## 5. Remaining build work (in order — one task at a time)

### Step 1 — Fix A: continuous loud alarm at CRITICAL
- **Problem:** at CRITICAL, `announce()` (`warnings.ts`) plays only two short, quiet beeps (gain 0.3) plus speech. That isn't noticeable enough, and the critical voice repeats only every 8 s.
- **Changes:**
  - `core/beep.ts`:
    - `playBeep(frequency, durationMs, volume = 0.3, type = 'sine')`; existing calls are unchanged.
    - New `startAlarm()` / `stopAlarm()`: repeating loud square-wave beeps, alternating ~1400 / 1000 Hz, ~250 ms on / ~150 ms off, volume ~0.6. `startAlarm()` does nothing if the alarm is already running.
  - `core/config.ts`: add `CRITICAL_ALARM_ON_MS`, `CRITICAL_ALARM_OFF_MS`, `CRITICAL_ALARM_VOLUME` and the two frequencies.
  - `pages/LiveMonitor.tsx`, after the risk engine: `shownLevel === 'CRITICAL' ? startAlarm() : stopAlarm()`. Also call `stopAlarm()` in the effect cleanup (page left / stopped).
  - `core/warnings.ts`: remove the two short critical beeps. The critical voice and the red banner stay.
- **Rules:**
  - The alarm plays even with voice turned off.
  - It uses the shown (hysteresis) level: it starts after CRITICAL holds 1 s and stops after 3 s below it, so it doesn't stutter.
- **Verify:** `npm run build`; reach CRITICAL (slider over the limit + simulate phone + look away) → the alarm starts; the risk drops → it stops; leave the page → it stops; voice off → the alarm still plays.

### Step 2 — Fix B: the risk ring matches the level
- **Cause:** the ring and number use the instant `risk.score`, while the level uses `risk.shownLevel` (hysteresis: 1 s up / 3 s down), so "HIGH" could show with a nearly empty ring.
- **Change (display only):** in `components/RiskRing.tsx`, `shownScore` = the score clamped into the shown level's band (LOW 0–24, MEDIUM 25–49, HIGH 50–74, CRITICAL 75–100, from `CONFIG.RISK_*_FROM`). Use it for the arc, the centre number and the aria-label. Logs and trip charts keep the real score.
- **Verify:** at HIGH, the number is 50–74 and the ring is ½–¾ full; the ring and number change together with the level.

### Step 3 — Supabase database
- **User does:**
  - create a free Supabase project;
  - paste `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` into `app/.env` (git-ignored).
  - Claude never enters credentials.
- **Claude does:**
  - `npm install @supabase/supabase-js`;
  - new `core/db.ts`: save/load participants, sessions, trips, events, trials and results; local queue + sync when back online;
  - existing `tripStore.ts` keeps working as the fallback;
  - an SQL script for the tables, with Row Level Security on.
- **Tables:**
  | Table | Columns |
  |---|---|
  | `participants` | id, code, glasses, beard, head_covering, notes |
  | `sessions` | id, participant_id, device, lighting, lux, eyewear, passenger, created_at |
  | `trips` | id, session_id, started_at, ended_at, totals (JSON), summary (JSON) |
  | `trip_events` | id, trip_id, type, start, end, duration, speed, max_risk, message |
  | `test_trials` | id, session_id, trial, detector, expected, detected, cue_t, event_t, delay_s |
  | `test_results` | id, session_id / condition, detector, tp, fp, fn, tn, accuracy, precision, recall, f1, mean_delay |
- **Privacy:** no video, images or names.
- **Verify:** create a participant on the phone → visible on the laptop and in the Supabase table viewer; offline save → uploaded after reconnecting.

### Step 4 — Session logs saved as project files
- `app/vite.config.ts`: a small dev-server plugin (`configureServer`, no new package) with `POST /api/save-log`. It writes to `evaluation/results/<participant>/<session-id>/`:
  - `session.json`
  - `trials.csv`
  - `events.csv`
  - `samples.csv`
  - `results.csv`
- The phone uses the laptop's HTTPS dev server, so phone sessions are also saved on the laptop.
- **Fallback:** if the endpoint isn't reachable (production build) → the same files are downloaded.
- **Verify:** end a test session → the files appear in `evaluation/results/`.

### Step 5 — Test mode
- New `core/testMode.ts`; changes to `pages/LiveMonitor.tsx` and `pages/Settings.tsx`.
- Choose or add a **participant** (code), then the **session conditions**: lighting (+ lux), eyewear, passenger in frame, device.
- **Scripted cues:** the existing Web Speech speaks each cue (see Section 7.3) and the app logs cue start/end times.
- The logger (`core/logger.ts`, `core/trip.ts`) also records:
  - FPS;
  - frame processing ms and YOLO ms;
  - detection → speech delay (utterance `onstart`);
  - `numFaces` and the selected face's centre x (for driver selection).
- **Verify:** cue times and events appear in `test_trials` and in the session files.

### Step 6 — Metrics + Results page
- **`core/testMetrics.ts`** (pure functions, unit-tested):
  - match each trial with the events in its cue window + a tolerance → TP / FP / FN / TN;
  - Accuracy, Precision, Recall, F1, FPR, FNR;
  - detection delay, warning delay;
  - driver-selection accuracy;
  - risk-level confusion table.
- **`pages/TestResults.tsx`**, route `/results`, added to `App.tsx` + `NavBar.tsx` next to History:
  - **Filters:** participant, lighting, eyewear, passenger, device, all sessions.
  - **Summary cards:** overall accuracy, mean F1, mean detection delay, mean warning delay, average FPS, number of sessions / participants.
  - **Per-detector table:** drowsiness, yawning, attention, phone, overspeed, risk level → TP, FP, FN, TN, Accuracy, Precision, Recall, F1, FPR, FNR, mean ± SD delay.
  - **Per-condition table:** F1 per detector × lighting / eyewear / passenger.
  - **Per-participant table:** F1 per participant + mean ± SD.
  - **Performance:** FPS, frame ms, YOLO ms, detection → voice delay.
  - **Driver selection:** % of frames with the correct driver, alone vs. with a passenger.
  - **Risk correctness:** 4×4 expected vs. shown level.
  - **Charts (Recharts):** F1 bars per condition, delay bars per detector.
  - **Export:** CSV per table, also saved to `evaluation/results/`.
- **Verify:** unit tests on hand-made trials with known TP/FP/FN/TN; `npm run build` passes.

### Step 7 — Pilot test (1–2 people)
- Run the full script once under normal conditions.
- Check cue timing, tolerance windows and whether every detector gets a result.
- Adjust the script or timing if needed.

### Step 8 — The 3 enhancements
1. **"Face not visible / camera too dark" alert:**
   - measure the average frame brightness;
   - if it is below `DARK_BRIGHTNESS_LIMIT`, or there is no face for longer than `FACE_LOST_ALERT_SECONDS`, show and speak "Face not visible / camera too dark";
   - files: `faceTracker.ts` / `signals.ts` / `config.ts` + `AlertBanner`;
   - this means monitoring never stops silently.
2. **Head-tilt check:**
   - no drowsy decision while the head pitch is below the down limit (−20°), because looking down lowers EAR;
   - it is reported as looking down instead;
   - files: `ear.ts` / `attention.ts` / `LiveMonitor.tsx` (same idea as the existing ±25° yaw check).
3. **Blink rate:**
   - blink = a closure ≤ 0.5 s (`BLINK_MAX_SECONDS`);
   - blinks per minute over a sliding window, in `ear.ts`;
   - shown as a tile and logged in samples.
- **Verify:** dark room / covered camera → alert; look down at the phone → no false DROWSY; blink count rises with normal blinking. All checked in the pilot conditions.

### Step 9 — Full data collection
- All participants × the session matrix (Section 7.2), using test mode.
- Data goes to Supabase + `evaluation/results/`.

### Step 10 — Results, report, poster
- Read the final numbers from the Results page and fill them into:
  - `docs/report/FINAL_REPORT_CONTENT.md` (all `__` values);
  - `docs/poster/POSTER_CONTENT.md`.
- Insert the figures and screenshots: new screenshots of the Results page, test mode, CRITICAL alarm, dark alert.
- Update the midterm/final report wording so it matches the app (no GPS except Future Scope).

---

## 6. Objective 3 — what is measured

| Metric | Formula / meaning |
|---|---|
| Accuracy | (TP + TN) / (TP + TN + FP + FN) |
| Precision | TP / (TP + FP) |
| Recall | TP / (TP + FN) |
| F1 | 2·P·R / (P + R) |
| False-positive rate | FP / (FP + TN) |
| False-negative rate | FN / (FN + TP) |
| Detection delay | event start − cue time |
| Warning delay | voice/alarm start − event time |
| FPS, frame ms, YOLO ms | real-time performance |
| Driver-selection accuracy | % of frames tracking the driver (passenger sessions) |
| Risk correctness | expected vs. shown level (combined trials) |

**Ground truth.** Each spoken cue is a **trial** with an expected outcome: positive (e.g. eyes closed 3 s) or negative (talking, a short glance, the phone on the mount). This gives automatic ground truth with no video labelling.

## 7. Objective 3 — test design

### 7.1 Conditions (vary one at a time; others normal)
| # | Condition | Levels | Shows |
|---|---|---|---|
| C1 | Lighting | Normal, Low, Bright/backlit (note lux) | Robustness to light |
| C2 | Eyewear | None, Clear glasses, Sunglasses | Eye detection with glasses |
| C3 | Different drivers | 5–8 participants (code, glasses, beard, head covering noted) | Works for different people; calibration |
| C4 | Passenger in frame | Driver alone, Passenger visible | Correct driver tracked |

### 7.2 Session matrix per participant
- normal (normal light, no eyewear, alone)
- low light
- bright light
- glasses (if owned)
- sunglasses
- passenger visible

That is about **6 sessions × ~8 min** per participant.

### 7.3 Behaviour script (spoken cues, same every session)
| Trial | Expected | Detector |
|---|---|---|
| Normal blinking 20 s | No event (negative) | Drowsiness |
| Eyes closed 1 s | No drowsy event (negative) | Drowsiness |
| Eyes closed 3 s, 5 s | Drowsy (positive) | Drowsiness |
| Yawn ×3 | Yawn (positive) | Yawning |
| Talk / laugh 15 s | No yawn (negative) | Yawning |
| Short glance < 1.5 s | No distraction (negative) | Attention |
| Look left / right / down 4 s | Distraction (positive) | Attention |
| Phone on the mount | No phone use (negative) | Phone |
| Phone in hand looking down 4 s; phone at the ear | Phone use (positive) | Phone |
| Speed above limit 5 s / below limit | Overspeed yes / no | Overspeed |
| Combined: eyes closed + overspeed; phone + looking away | Expected HIGH / CRITICAL | Risk engine |

In passenger sessions a second person sits on the other side. `numFaces` and the selected face x are logged for driver-selection accuracy.

### 7.4 Results tables / charts for the report and poster
1. F1 per detector × lighting (C1)
2. F1 per detector × eyewear (C2)
3. Per-participant F1 + mean ± SD (C3)
4. Driver-selection accuracy + F1, alone vs. passenger (C4)
5. Detection and warning delay; FPS laptop vs. phone
6. Risk-level correctness (4×4)
7. Warnings per scenario

---

## 8. Already built (Phases 0–6, for reference)
| Area | Built features |
|---|---|
| Camera / face | MediaPipe FaceLandmarker, up to 3 faces, driver's seat (Right / Left / Auto), landmark overlay |
| Calibration | 3 s personal EAR (×0.75), MAR, neutral head pose; default fallback; Recalibrate |
| Drowsiness | EAR (same formula / points as the minor project), closure ≥ 1.5 s, PERCLOS 60 s (after 30 s of data), blinks ≤ 0.5 s ignored, eyes not judged beyond ±25° yaw |
| Yawning | MAR, yawn ≥ 1.5 s, yawns per 10 min |
| Attention | Yaw / pitch / roll from the face matrix, focused / left / right / down / up / away, distraction ≥ 2 s, attention score |
| Phone | YOLO11n ONNX every 250 ms, conf 0.25, NMS 0.45, phone use = phone + looking away ≥ 1.5 s, simulate-phone demo switch |
| Speed | Speed slider, overspeed > limit + 5 km/h for 3 s, distance, avg / max |
| Risk engine | Points (drowsy 60, phone 50, overspeed 50, distraction 40, yawn 20), no double counting, speed context (×0.3 stopped, ×1.2 > 60 km/h), combination rule → CRITICAL, hysteresis 1 s / 3 s, top factor |
| Warnings | Messages per type, priority, cooldown 20 s (critical 8 s), escalation within 5 min, new episode always warned, red-light rule, voice on/off, test warnings |
| Trips | Start / End Trip, logger (1 sample/s + exact events), report (safety score = 100 − avg risk − penalties), charts, history (last 10), CSV / JSON export, auto-save on page leave |
| UI | Light "paper and ink" theme, mobile-first, GSAP polish with reduced-motion support, keep screen on, your-data card |

## 9. Deliverables checklist
- [x] Step 1 Fix A — continuous CRITICAL alarm (2026-11-19; user live check pending)
- [x] Step 2 Fix B — risk ring matches the level (2026-11-19; user live check pending)
- [x] Step 3 Supabase database
- [x] Step 4 Session log files
- [x] Step 5 Test mode
- [x] Step 6 Metrics + Results page
- [ ] Step 7 Pilot test
- [x] Step 8 Enhancements: dark/no-face alert · head-tilt check · blink rate
- [ ] Step 9 Full data collection (all participants × conditions)
- [ ] Step 10 Results filled into the report + poster
- [x] Poster content + flowcharts (A3 / A4) — `docs/poster/`
- [x] Final report content — `docs/report/FINAL_REPORT_CONTENT.md`
- [x] Objective 1 literature analysis — `docs/Objective1_Literature_Analysis.pdf`

## 10. Risks and fallbacks
| Risk | Fallback |
|---|---|
| Supabase unavailable / no internet | localStorage + session files; sync later |
| Dev endpoint not available | Download the session files |
| Too few participants | Minimum 5; report it as a limitation |
| Sunglasses / very low light break eye detection | Report it honestly per condition; the dark/no-face alert shows the limitation |
| Phone missed by YOLO (far / tilted) | Report per phone position; fine-tuning is future scope |
| Acted drowsiness ≠ real fatigue | State it as a threat to validity |
| Time pressure | Order of priority: Fixes → DB → Test mode → Results page → Pilot → Enhancements → Data collection |

## 11. Future scope (not built)
- GPS-based live speed
- IR camera for night driving
- Fine-tuned phone detector
- Larger study / driving simulator
- Data-driven risk model
- Hindi / Punjabi voice warnings
- Fleet dashboard

## 12. Working rules (from the project CLAUDE.md files)
- One task at a time.
- Smallest reasonable change; don't rewrite working code.
- All thresholds go in `config.ts`.
- Detectors write to `DriverSignals`; the risk engine, warnings and logger only read from it.
- Never claim something works without testing it. State clearly what was verified, what wasn't tested, and what needs a user test.
- After each task, update progress.md, CLAUDE.md, VIVA_NOTES.md and USER_GUIDE.md.
- No git actions by Claude.
