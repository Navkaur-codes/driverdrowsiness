# DriveSafe — Revised Major-Project Plan (v3: complete system by tomorrow)

**Driver Drowsiness Detection System 2.0** *(renamed from "DriveSafe AI" on 2026-10-07)*

> **Note (07 Oct 2026):** this is the original approved plan. Phone GPS speed was built in Phase 3 but **removed on 07 Oct for the time being** (user decision); speed now comes only from the speed slider. GPS-specific rows below are marked *(removed 07 Oct)*. Current state: [progress.md](progress.md).

## Context
The minor project, `D:\driverdrowsiness\drowsyfinal.py`, is a desktop Python script:
- **Stack:** Python + OpenCV + MediaPipe Face Mesh.
- **EAR:** EAR = (|p2−p6| + |p3−p5|) / (2|p1−p4|), with `LEFT_EYE=[362,385,387,263,373,380]` and `RIGHT_EYE=[33,160,158,133,153,144]`.
- **Detection:** fixed threshold 0.3; an alert fires after 15 consecutive closed frames (`FRAME_LIMIT`).
- **Alarm:** fixed `winsound` beep.
- **Face selection:** the LEFT/RIGHT face is chosen by nose x-position.

The major project is the **natural evolution** of this baseline into a multimodal driver-safety monitor. It is mobile-first, also works on a laptop, and is demo-ready.

**⏱ Deadline: the complete system with ALL must-have features working by tomorrow (2026-10-04).**
- The research/evaluation part is **future work only**.
- The app only logs data (CSV/JSON), so research can start later without code changes.
- Reliability and completion come before extras.

**Positioning statement:** *"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, GPS-based speed monitoring, multimodal risk assessment, and adaptive voice warnings."* *(07 Oct: "GPS-based speed monitoring" is now "speed monitoring against a user-set limit".)*

None of the components is claimed to be novel. The contribution is the **integration of multiple indicators into one transparent risk engine, plus adaptive warnings**. A formal evaluation against the EAR baseline is future work.

---

## 1. Final Project Scope
- A **responsive web app** that runs in Chrome/Edge on an Android phone (dashboard mount) and on a laptop (webcam). All processing happens on the device and no video is uploaded.
- **MediaPipe stays the facial backbone**, used for EAR, eye closure, MAR, yawning, head pose and attention.
- A **pretrained YOLO** model detects the "cell phone" object only. There is no training.
- **GPS speed** is compared against a **user-configured speed limit** for overspeed detection. A **simulated speed slider** covers the laptop and indoor demos. *(GPS removed 07 Oct; slider only.)*
- A **transparent rule-based multimodal risk engine** outputs LOW / MEDIUM / HIGH / CRITICAL.
- **Adaptive voice warnings** with cooldowns replace the fixed beep.
- Live dashboard, trip report, trip history, and **CSV/JSON log export**.
- The Python minor project stays unchanged in `baseline/` for the minor-vs-major comparison in the viva.

## 2. Final Architecture
```
                        DRIVER SAFETY SYSTEM (browser, on-device)
                                     |
          +--------------------------+--------------------------+
          |                          |                          |
     MEDIAPIPE                     YOLO (pretrained)          GPS / Sim
   Face Landmarker              Object detection            Speed source
          |                          |                          |
   +------+-------+                  |                          |
   |      |       |                  |                          |
  EAR    MAR   HEAD POSE        "cell phone" box          speed vs user limit
   |      |    (yaw/pitch)           |                          |
   v      v       v                  v                          v
 DROWSY  YAWN  ATTENTION /     PHONE EVIDENCE             OVERSPEED
 (eye    (freq, DISTRACTION    (+ looking down from        (duration)
 closure) dur.)  (off-road time) MediaPipe, persistence)
   |      |       |                  |                          |
   +------+-------+------------------+--------------------------+
                                     |
                         MULTIMODAL RISK ENGINE (rule-based, weighted)
                                     |
                    LOW  ---  MEDIUM  ---  HIGH  ---  CRITICAL
                                     |
                    ADAPTIVE WARNINGS (voice + tone, cooldown, escalation)
                                     |
                    LIVE DASHBOARD (GSAP state transitions)
                                     |
                    EVENT/TIME-SERIES LOGGER --> TRIP REPORT + CSV/JSON export
                                                  (input for future research)
```
**Phone-use reasoning:**
- **YOLO** detects the *object* "cell phone".
- **MediaPipe** gives the driver's *head pitch/yaw*.
- The **risk engine** raises a *possible phone-use event* only when all of these hold: phone detected + looking down/away + persistence ≥ 1.5 s.
- YOLO alone never claims "usage".

## 3. Final Tech Stack (free, lightweight)
| Purpose | Choice | Note |
|---|---|---|
| App | **React + TypeScript + Vite** | Same code for phone and laptop |
| Styling | **Tailwind CSS**, dark dashboard theme | — |
| Icons | **lucide-react** | — |
| Animation | **GSAP + @gsap/react** (free) | UI polish only; never touches the CV loop |
| Charts | **Recharts** | Trip report / history |
| Face analysis | **@mediapipe/tasks-vision FaceLandmarker** | Web version of the same Face Mesh landmarks as the minor project, plus the facial transformation matrix used for head pose |
| Object detection | **Ultralytics YOLO11n (or YOLOv8n), pretrained on COCO → exported once to ONNX (imgsz 320)**, run with **onnxruntime-web (WASM)** | Runs on the main thread, throttled to ~3–5 Hz |
| Speed | Browser **Geolocation API** (`watchPosition`, `coords.speed`) + simulation slider *(Geolocation removed 07 Oct)* | No OSM/Overpass |
| Voice | **Web Speech API (SpeechSynthesis)** + Web Audio tone | No library |
| Storage | **localStorage** for settings + trip summaries; full logs downloaded as CSV/JSON | No database |
| Phone testing | **@vitejs/plugin-basic-ssl** + `vite --host`, so the phone on the same Wi-Fi opens `https://<laptop-ip>:5173` | HTTPS is required for camera/GPS on phones *(GPS removed 07 Oct)* |
| Hosting | **Vercel (free)** | Only if time is left |
| YOLO export | Python + `ultralytics`, used **once** to produce the `.onnx` file | — |

## 4. Module List (`app/src/core/` = pure logic, `config.ts` holds all thresholds)
| Module | Responsibility |
|---|---|
| `camera.ts` | Front camera / webcam stream (mirrored) |
| `faceTracker.ts` | Runs FaceLandmarker and selects the driver's face (largest face; left/right option kept from the minor project) |
| `ear.ts` | EAR (ported exactly from the minor project) + time-based prolonged closure (≥ 1.5 s) + PERCLOS (rolling 60 s) + eye-closure event count |
| `mar.ts` | MAR (vertical 13–14, 81–178, 311–402 / horizontal 78–308); yawn = MAR > threshold for ≥ 1.5 s; count, duration, yawns per 10 min |
| `headPose.ts` | Yaw/pitch/roll from the transformation matrix, relative to a 3 s auto-calibration at trip start (this also calibrates the EAR baseline) |
| `attention.ts` | Focused / Left / Right / Down / Away; off-road timer; distraction event if ≥ 2 s; attention score |
| `phoneDetector.ts` | YOLO ONNX: resize/letterbox → infer → NMS → class 67 "cell phone" boxes |
| `phoneEvent.ts` | Phone (conf ≥ 0.4; changed to 0.25 + 1 s hold on 07 Oct) + looking down/away + ≥ 1.5 s → possible phone-use event |
| `speed.ts` | GPS or simulated speed, smoothing, haversine distance, overspeed if > limit + 5 km/h for ≥ 3 s (with duration) *(GPS, smoothing, haversine removed 07 Oct)* |
| `riskEngine.ts` | Weighted rules → LOW/MEDIUM/HIGH/CRITICAL + top contributing factor |
| `warnings.ts` | Voice message choice, priority, cooldown, escalation |
| `logger.ts` | ~5 Hz samples + event list → CSV/JSON (timestamp, EAR, MAR, closure duration, yawn, yaw/pitch, attention, phone detected, phone event, speed, overspeed, risk, warning) |
| `tripStats.ts` | Trip summary, attention score, safety score, most significant risk factor |

**Pages (5):** Home · Live Monitoring · Trip Report · History · Settings.

**Live Monitoring screen:**
- Camera feed with a light landmark overlay and the phone box.
- Large GSAP-animated risk ring (LOW→CRITICAL).
- Status chip: Focused / Distracted / Drowsy / Phone detected / High Risk.
- Metric tiles: EAR, MAR, yaw/pitch, attention, phone, speed vs limit (with the simulation slider), FPS.
- Start/Stop Trip button.
- The theme tint follows the risk level.

## 5. Minor → Major Progression
| Aspect | Minor (Baseline) | Major (Proposed) |
|---|---|---|
| Landmarks | MediaPipe Face Mesh | MediaPipe Face Landmarker (same landmark set) |
| Fatigue | EAR, fixed 0.3, 15 consecutive frames | EAR + **time-based** prolonged closure + PERCLOS + MAR/yawning (calibrated thresholds) |
| Attention | — | Head pose → attention state + distraction duration |
| Phone | — | Pretrained YOLO object detection + MediaPipe head orientation + persistence |
| Speed | — | GPS speed + user limit → overspeed *(removed 07 Oct: slider speed)* |
| Decision | Single rule | **Multimodal rule-based risk engine** (4 levels) |
| Warning | Fixed beep, repeats | **Adaptive voice warnings**, cooldown + escalation |
| Output | OpenCV window | Responsive dashboard + trip report + data log |
| Platform | Windows laptop | Phone + laptop (browser) |

## Execution Rules (apply to every phase)
1. **A complete working system comes first.** If a feature becomes a blocker, **simplify it** using the fallback below. Never delay the remaining phases.
2. **Priority order:** functionality → reliability → optimisation → UI polish. GSAP and charts are the first things cut if time runs short.
3. **Every major feature has a basic fallback or demo mode** (table below). A **Demo Panel** on the Live page (toggled in Settings) holds the simulation controls, so every part of the pipeline can be demonstrated indoors.
4. **No new technologies or features outside this plan without asking the user first.**
5. Each detector writes its output into one shared `DriverSignals` object. The risk engine, warnings and logger read only that object, so a detector can be swapped for its fallback or a simulated value without touching anything downstream.

## Fallback / Demo Mode per Feature
| Feature | Primary | Fallback if it blocks | Demo mode |
|---|---|---|---|
| Camera | Front camera, 640×480 | Any available camera at default resolution; clear error screen with permission instructions | — |
| MediaPipe loading | Model + WASM served locally from `public/models` (works offline) | CDN URL from the official docs | — |
| Drowsiness (EAR) | Calibrated threshold (75% of the baseline EAR) + time-based closure + PERCLOS | Fixed threshold from `config.ts` + time-based closure (the minor-project logic) | — |
| Yawning (MAR) | Calibrated MAR threshold + duration | Fixed MAR threshold (~0.6) | — |
| Head pose / attention | Facial transformation matrix → yaw/pitch | Simple geometric estimate (nose position relative to the eye corners / face box) | — |
| Phone detection (YOLO) | YOLO11n ONNX, ~3–5 Hz | Lower rate (1–2 Hz) or smaller input; if still too slow on the phone, YOLO runs on the laptop demo only | **"Simulate phone detected" toggle** feeds the same rule → risk → warning pipeline |
| GPS speed | `watchPosition` speed | Haversine-derived speed | **Speed slider** (default on laptop / when there is no GPS fix) *(removed 07 Oct: the slider is now the only speed)* |
| Risk engine | Weighted score + interaction rules + hysteresis | Weighted score + level thresholds only | Live breakdown of each factor's contribution |
| Voice warnings | SpeechSynthesis + tone, cooldown/escalation | Tone + on-screen alert banner text | "Test warnings" button in Settings |
| Trip report | Stats + Recharts charts | Stat cards only (no charts) | — |
| History | localStorage list of trips | Current-trip report only | — |
| Export | CSV + JSON | JSON only | — |
| GSAP polish | Planned animations | Plain CSS transitions / static UI | — |
| Phone HTTPS | basic-ssl on LAN (accept the certificate warning) | Vercel deploy | Laptop-only demo |

## 6. Development Phases — 6 phases, all completed by tomorrow
Rules for every phase:
- Each phase is independently testable and ends with a manual check, an updated `progress.md` and a git commit.
- If a phase overruns, cut its "nice" items, never the next phase.
- Phases can run in separate chats: "Continue Phase N from progress.md".

| Phase | When (target) | Build | Done when (manual test) |
|---|---|---|---|
| **1. Foundation + camera + EAR baseline** | Today, ~2.5 h | Move `drowsyfinal.py` → `baseline/`. Scaffold Vite React-TS + Tailwind + basic-ssl; 5-page skeleton + dark theme. Add `camera.ts`, `faceTracker.ts`, `ear.ts` (exact port + time-based closure + PERCLOS), `config.ts`. Live page shows the feed, EAR and Drowsy status, with a placeholder tone | Works on laptop and phone (HTTPS on LAN); closing the eyes for ≥ 1.5 s → "Drowsy" + tone |
| **2. MAR/yawning + head pose/attention** | Today, ~2.5 h | `mar.ts`, `headPose.ts`, `attention.ts`; 3 s calibration at trip start; new metric tiles | A yawn is counted; looking left/right/down for ≥ 2 s → distraction event; the attention state is shown live |
| **3. YOLO phone + GPS overspeed** | Today, ~3 h | Export `yolo11n.onnx` (imgsz 320) → `public/models/`. Add `phoneDetector.ts` (throttled), `phoneEvent.ts`, `speed.ts` (GPS + slider + limit in Settings + distance) *(GPS removed 07 Oct)* | Phone box drawn; phone + looking down for ≥ 1.5 s → phone event; slider above the limit for ≥ 3 s → overspeed; FPS stays usable on the phone |
| **4. Risk engine + adaptive voice warnings** | Tomorrow morning, ~2 h | `riskEngine.ts`, `warnings.ts`; risk ring + status chip + top factor | Each scenario gives the expected level and message; no repeated spam (cooldowns work) |
| **5. Trip logging, report, history** | Tomorrow, ~2.5 h | `logger.ts`, `tripStats.ts`, Trip Report page (all stats + 2–3 Recharts charts), History (localStorage), CSV/JSON export | A 3-minute test trip gives a report whose counts match the log; exported files open correctly |
| **6. GSAP polish + final testing + docs** | Tomorrow afternoon, ~2.5 h | GSAP: dashboard entrance, risk-level transitions, alert banner in/out, count-up stats, safety-score ring, subtle page transitions (`prefers-reduced-motion` respected). Full scenario run on phone + laptop, bug fixes, README, architecture diagram, viva notes; optional Vercel deploy | Full demo works start to finish on both devices; FPS is the same with animations on and off |

**Final demo/test checklist (Phase 6):**
1. Normal
2. Eyes closed
3. Yawn
4. Look left / right / down
5. Phone visible
6. Phone + looking down
7. Overspeed (slider)
8. Drowsy + overspeed
9. Multiple factors → CRITICAL
10. End trip → report → export

## Risk Engine Design (transparent, viva-friendly)
**1. Per-indicator severity (0–1):**
- `s_drowsy` = max(closure / 2 s, PERCLOS / 0.30)
- `s_yawn` = yawns in the last 10 min / 3
- `s_distract` = off-road duration / 3 s, + 0.2 if ≥ 3 distraction events in 5 min
- `s_phone` = 1 for an active phone event, 0.3 if a phone is only visible
- `s_speed` = (speed − limit) / (0.2 × limit) while overspeeding

All values are capped at 1.

**2. Weighted score:** `R = 100 × Σ wᵢsᵢ / Σ wᵢ`
- Weights: drowsy 0.30 · phone 0.25 · distraction 0.20 · speed 0.15 · yawn 0.10.
- Rationale: drowsiness and eyes-off-road > 2 s are among the highest crash-risk factors in naturalistic driving studies (e.g. the 100-Car study).

**3. Interaction rules (the multimodal part):**
- Speed < 5 km/h → distraction and phone ×0.3. Speed > 60 km/h → ×1.2.
- Drowsy (≥ 0.8) + overspeed → at least HIGH.
- Phone event + moving (> 20 km/h, or simulation on) → at least HIGH.
- ≥ 2 indicators ≥ 0.7 at once → CRITICAL.

**4. Levels:**
- LOW < 25 ≤ MEDIUM < 50 ≤ HIGH < 75 ≤ CRITICAL.
- Hysteresis: hold 1 s to go up, 3 s to go down.

**5. Explainability:**
- Top factor = argmax(wᵢsᵢ), shown live and used as the "most significant risk factor" in the report.
- All numbers live in `config.ts`. Tuning them by experiment is future work.

**Report scores:**
- Attention score = 100 × (1 − off-road time / trip time).
- Safety score = 100 − Σ(penalty per event type × events per hour) − time-weighted average risk penalty, clamped to 0–100.

## Adaptive Warning Design
| Trigger | Message |
|---|---|
| Mild fatigue (yawns / PERCLOS rising) | "Please stay alert." |
| Prolonged eye closure | "Warning. You appear drowsy." (+ tone) |
| Distraction ≥ 2 s | "Please keep your eyes on the road." |
| Possible phone use | "Please avoid using your phone while driving." |
| Overspeed ≥ 3 s | "You are exceeding the speed limit." |
| HIGH/CRITICAL multi-factor | "High risk detected. Please slow down and stay alert." (+ loud tone) |

Rules:
- **Priority:** critical > drowsy > phone > distraction > overspeed > mild. One message at a time.
- **Cooldown:** 20 s per type; 5 s for CRITICAL.
- **Escalation:** the same type repeated within 5 min → stronger wording + tone.
- **Persistence:** speak only after the event persists.
- Every warning is logged.

## 7. MVP vs Optional
**MUST HAVE (by tomorrow):**
- MediaPipe, EAR, prolonged eye closure, MAR, yawning
- Head orientation, basic attention
- Pretrained YOLO phone detection + head-orientation rule
- GPS speed (+ simulation), overspeed *(GPS removed 07 Oct)*
- Rule-based risk engine, adaptive voice warnings
- Live dashboard, trip summary/report, data logging + CSV/JSON export
- GSAP polish on the key screens

**NICE TO HAVE (only if time is left):**
- Vercel deploy, PWA install
- Basic iris gaze
- PDF report, route map
- Extra YOLO classes (cup/bottle)
- History trend charts

**FUTURE WORK** (stated in the presentation, not built now):
- **Research evaluation:**
  - Controlled scenario recordings with ground-truth labels.
  - Baseline (minor) vs proposed comparison.
  - Precision / recall / F1, false alarms per minute, detection latency, FPS on phone vs laptop.
  - Risk-engine ablation; threshold and weight tuning plus sensitivity analysis.
  - Fixed-beep vs adaptive-warning comparison.
  - Python offline analysis of the exported logs.
- Custom YOLO training; hand-phone fusion; advanced gaze.
- ML/deep-learning risk prediction; personalised models.
- Automatic speed-limit lookup; phone-to-laptop link.
- WebGPU / Web Worker optimisation.
- Cloud backend/auth; large-scale real-world user study.

## 8. Research (future work) — what is already prepared now
- The logger exports every signal and event with timestamps, so future experiments only need recordings plus a Python analysis script.
- The baseline is kept intact in `baseline/` for the later baseline-vs-proposed comparison.
- All thresholds and weights are centralised in `config.ts`, ready for tuning experiments.

## 9. Recommended Folder Structure
```
driverdrowsiness/
├── baseline/
│   └── drowsyfinal.py           # minor project, unchanged
├── app/                         # React + TS + Vite
│   ├── public/models/           # yolo11n.onnx
│   └── src/
│       ├── core/                # camera, faceTracker, ear, mar, headPose, attention, phoneDetector,
│       │                        # phoneEvent, speed, riskEngine, warnings, logger, tripStats, config
│       ├── pages/               # Home, LiveMonitor, TripReport, History, Settings
│       ├── components/          # CameraView, RiskRing, MetricTile, StatusChip, AlertBanner, charts
│       └── animations/          # small GSAP helpers (riskTransition, countUp, alertBanner)
├── docs/                        # architecture diagram, screenshots, viva notes
├── progress.md                  # phase tracker with timestamps/checkboxes/decisions/talking points
└── CLAUDE.md                    # context + dev rules for each new chat
```

**Development rules** (also in CLAUDE.md, together with the Execution Rules and the fallback table above):
- One phase at a time.
- For each task: explain what and why, list the files, make minimal changes, give runnable code, verify, update progress.md.
- No unnecessary refactors; beginner-readable code with short comments.

## Task 0 Design — `progress.md` and `CLAUDE.md` (first thing created after approval)

**`progress.md`** is written in simple, plain language, as you would explain it to a classmate. Layout:
1. **Project in one paragraph** + the positioning statement.
2. **Overall status table:** Phase | What it means in simple words | Target time | Status (⬜ Not started / 🟡 In progress / ✅ Done / ⚠️ Using fallback).
3. **One section per phase (1–6)** containing:
   - "What we are building" (2–3 simple sentences).
   - "Why it is needed" (1–2 sentences).
   - **Checklist** `- [ ]` of every task, each with a plain-language explanation. Example: *"[ ] EAR calculation: measures how open the eyes are, the same formula as the minor project."*
   - "How we test it" (the Done-when check).
   - "Fallback if stuck" (from the fallback table).
   - "Viva talking points" (what to say about this phase).
   - "Notes / what actually happened" (filled in while working).
4. **Minor → Major comparison table.**
5. **Decisions log:** date, decision, reason.
6. **Future work list** (research evaluation etc.).
7. **"Next chat should start with:"** a one-line handoff, updated at the end of every chat.

**`CLAUDE.md`** is short and gives every new chat its context:
- What the project is.
- Read `progress.md` first.
- Approved tech stack (no new tech without asking).
- Folder structure.
- Execution rules (functionality first, simplify blockers, fallback/demo mode for each feature).
- Development rules (one phase at a time, minimal changes, beginner-readable code, update `progress.md` and commit at the end).
- Where the full plan lives: a copy saved as `docs/PLAN.md`.

The approved plan is also copied to `docs/PLAN.md`, so later chats can read it.

## 10. Exact First Implementation Task
**Task 0 (≈10 min):**
- Create `progress.md`: 6 phases with today/tomorrow time slots, checkbox tasks, status, decisions log, viva talking points, "next chat starts with…".
- Create `CLAUDE.md`.

**Task 1 (Phase 1 start):**
1. Move `drowsyfinal.py` → `baseline/`.
2. `npm create vite@latest app -- --template react-ts`, then install Tailwind, `@vitejs/plugin-basic-ssl`, `lucide-react` and `react-router-dom`.
3. Build the Live Monitoring page: open the front camera/webcam, show the mirrored feed and FPS.
4. Verify at `https://localhost:5173` on the laptop and `https://<laptop-ip>:5173` on the phone.

Then Task 2: add MediaPipe FaceLandmarker and port EAR.

**Prerequisites to check at the start:**
- Node.js ≥ 18 installed.
- Python with pip, for the one-time YOLO export in Phase 3.
- Phone and laptop on the same Wi-Fi.

## Verification
At the end of each phase, run that phase's "Done when" test on the laptop and on the Android phone. Phase 6 runs the full 10-step demo checklist on both devices.
