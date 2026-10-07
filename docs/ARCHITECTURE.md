# DriveSafe — Architecture

**Driver Drowsiness Detection System 2.0**

How the app is built and how data flows through it. The diagrams are written in **Mermaid**: GitHub (and VS Code with a Mermaid preview) draws them as pictures.

Picture versions (for slides or printing): [architecture.png](screenshots/architecture.png) and [trip-data-flow.png](screenshots/trip-data-flow.png).

Everything runs **in the browser, on the device**. There is no server, and no video leaves the phone or laptop.

---

## 1. The big picture

```mermaid
flowchart LR
    subgraph Inputs
        CAM["Front camera<br/>(video frames)"]
        SLIDER["Speed slider<br/>(simulated speed)"]
    end

    subgraph Detectors["Detectors (src/core)"]
        FACE["MediaPipe Face Landmarker<br/>faceTracker.ts"]
        EYE["Eyes: EAR, closure, PERCLOS<br/>ear.ts"]
        MOUTH["Mouth: MAR, yawns<br/>mar.ts"]
        HEAD["Head angle + attention<br/>headPose.ts, attention.ts"]
        CAL["3-second calibration<br/>→ personal limits<br/>calibration.ts"]
        YOLO["YOLO11n phone detector<br/>phoneDetector.ts (ONNX Runtime)"]
        PHONE["Phone-use rule<br/>phoneEvent.ts"]
        SPEED["Overspeed, distance<br/>speed.ts"]
    end

    SIG[("DriverSignals<br/>one shared object<br/>signals.ts")]

    subgraph Decision
        RISK["Risk engine<br/>score 0–100 → LOW / MEDIUM / HIGH / CRITICAL<br/>riskEngine.ts"]
        WARN["Adaptive warnings<br/>voice + tone + banner<br/>warnings.ts"]
    end

    subgraph Output
        UI["Live screen<br/>LiveMonitor.tsx"]
        LOG["Trip logger<br/>logger.ts"]
        REP["Trip Report + History<br/>tripStats.ts, tripStore.ts"]
    end

    CAM --> FACE
    FACE --> EYE & MOUTH & HEAD
    CAL -.-> EYE & MOUTH & HEAD
    CAM --> YOLO --> PHONE
    HEAD --> PHONE
    SLIDER --> SPEED
    EYE & MOUTH & HEAD & PHONE & SPEED --> SIG
    SIG --> RISK --> SIG
    SIG --> WARN
    SIG --> UI
    SIG --> LOG --> REP
```

**The key idea:** every detector writes what it found into **one shared object, `DriverSignals`**. The risk engine, the warnings, the screen and the trip logger only **read** from it. So each part can be explained, tested and replaced on its own.

---

## 2. What happens on every video frame

The Live page runs one loop (`requestAnimationFrame`, `LiveMonitor.tsx`). The numbers match the comments in the code.

| Step | What | File |
|---|---|---|
| 1 | Find the driver's face (478 points). With several faces: the **driver's seat** side, or the largest face | `faceTracker.ts` |
| 2 | Raw measurements: **EAR** (eyes), **MAR** (mouth), **head angles** (yaw / pitch / roll) | `ear.ts`, `mar.ts`, `headPose.ts` |
| 3 | **Calibration** (3 s after the face is first seen, and again at Start Trip or Recalibrate): personal eye/mouth limits and the "road" head position | `calibration.ts` |
| 4 | Detectors with time rules: eyes closed ≥ 1.5 s, PERCLOS (blinks ≤ 0.5 s not counted), yawn ≥ 1.5 s, looking away ≥ 2 s. **The eyes are not judged** during calibration or while the head is turned > 25° left/right (the hidden eye gives a false "closed"); during calibration a visible face counts as looking at the road | `ear.ts`, `mar.ts`, `attention.ts` |
| 5 | **YOLO** phone detection, only every 250 ms and never two runs at once; boxes with confidence ≥ 0.25; a phone seen in the last 1 s still counts. Then the phone-use rule (phone **and** looking away **and** ≥ 1.5 s) | `phoneDetector.ts`, `phoneEvent.ts` |
| 6 | **Speed** from the speed slider → overspeed (limit + 5 km/h for ≥ 3 s), distance | `speed.ts` |
| 7 | Write everything into **`DriverSignals`** | `signals.ts` |
| 8 | **Risk engine**: points per factor (drowsy 60, phone 50, overspeed 50, distraction 40, yawn 20), sum capped at 100 → level. A normal blink (≤ 0.5 s) adds no drowsy points. Speed context: phone and looking-away points × 0.3 when stopped (< 5 km/h), × 1.2 above 60 km/h; phone use replaces looking away (no double counting); 2 factors at high severity (≥ 0.7) → at least CRITICAL; a new level is shown only after it holds 1 s (up) / 3 s (down) | `riskEngine.ts` |
| 9 | **Adaptive warnings**: the most important message, with cooldowns and escalation. A **new episode** of drowsiness, phone use, looking away or overspeed is always warned (the cooldown only stops repeats during one episode); no phone / looking-away warning when stopped (< 5 km/h) | `warnings.ts` |
| 10 | **Trip recording** (only while a trip is running) | `logger.ts` |

The screen is refreshed **10 times per second** (not every frame), which keeps React cheap. All detection numbers (thresholds, timings, points) live in **`config.ts`**. While the Live page is open, the screen is kept on (`wakeLock.ts`, a Settings switch, on by default).

---

## 3. Trips: from recording to report

```mermaid
flowchart LR
    START(["Start Trip"]) --> LOGGER
    SIG[("DriverSignals<br/>every frame")] --> LOGGER["logger.ts<br/>• 1 sample per second<br/>• events with exact start / end<br/>• risk totals every frame"]
    LOGGER --> END(["End Trip,<br/>leaving the page<br/>or closing the tab"])
    END --> STATS["tripStats.ts<br/>counts, attention score,<br/>time per level, main risk factor,<br/>safety score"]
    STATS --> STORE[("tripStore.ts<br/>localStorage<br/>last 10 trips")]
    STORE --> REPORT["Trip Report<br/>cards, charts, timeline"]
    STORE --> HISTORY["History<br/>list, open, delete"]
    REPORT --> EXPORT["CSV (one row per second)<br/>JSON (whole trip)"]
```

- **Safety score** = 100 − average risk score − event penalties (eye closure 8, phone 8, drowsiness 6, overspeed 5, distraction 4, yawn 2), clamped to 0–100.
- **Main risk factor** = the factor with the most risk points added up over the whole trip.

---

## 4. Folder map

```
app/src/
  core/         plain TypeScript logic, no React (easy to test and explain)
    config.ts          all thresholds, timings and points in one place
    signals.ts         the shared DriverSignals object
    camera.ts, faceTracker.ts, overlay.ts           camera, MediaPipe, drawing the face points
    ear.ts, mar.ts, headPose.ts, attention.ts, calibration.ts
    phoneDetector.ts, phoneEvent.ts                 YOLO + the phone-use rule
    speed.ts                                        slider speed → overspeed, distance
    riskEngine.ts, warnings.ts, beep.ts             decision + voice / tone
    logger.ts, trip.ts, tripStats.ts, tripStore.ts, format.ts   trips, report data, storage, export
    settings.ts                                     user settings (localStorage)
    wakeLock.ts                                     keep screen on while the Live page is open
  pages/        Home, LiveMonitor, TripReport, History, Settings
  components/   CameraView, MetricTile, StatusChip, RiskRing, AlertBanner, NavBar, TripCharts
  animations/   motion.ts — GSAP helpers (polish only, respects "reduce motion")
app/public/models/   face_landmarker.task, yolo11n.onnx, MediaPipe + ONNX Runtime .wasm files
baseline/drowsyfinal.py   the minor project (unchanged)
```

---

## 5. Technology

| Part | Technology | Why |
|---|---|---|
| App | React + TypeScript + Vite, Tailwind CSS | One web app for phone and laptop, no installation |
| Face | MediaPipe Face Landmarker (WebAssembly; tries GPU, then CPU, then the official CDN copy) | Same face points as the minor project; eyes, mouth and head angle from one model |
| Phone | YOLO11n (pretrained on COCO, class "cell phone") → ONNX → ONNX Runtime Web | Lightweight; no training needed |
| Speed | Speed slider (simulated speed) | Phone speed reading removed for now; the slider feeds the same overspeed logic |
| Warnings | Web Speech API + Web Audio tone | Spoken messages, no extra files |
| Storage | localStorage + CSV / JSON download; PDF via the browser's print window (print layout in `index.css`) | No server or database needed; no PDF library |
| Charts / animation | Recharts; GSAP (polish only) | Report charts; smooth risk/alert changes |

---

## 6. Design rules (followed in every phase)

1. **One shared signals object** — detectors write, everything else reads.
2. **All detection thresholds, timings and points are in `config.ts`**; small UI/helper constants are named at the top of their file — no magic numbers in the logic.
3. **Logic without React** in `src/core/` — plain functions that can be tested on their own.
4. **Time-based rules, not frame counts** — the same behaviour at 10 FPS and 30 FPS.
5. **Every feature has a fallback or demo mode** — e.g. speed slider, "Simulate phone", default limits if calibration fails.
6. **On-device and private** — nothing is uploaded.
7. **Animations never touch detection** — they run only when something changes, and are skipped with "reduce motion" (measured: no FPS loss).
