# docs/CLAUDE.md — DriveSafe Project Guide (progressive)

**Driver Drowsiness Detection System 2.0** *(renamed from "DriveSafe AI" on 2026-10-07)*

> **How this file works**
> - The root `CLAUDE.md` holds the fixed global development rules. Always follow it.
> - **This file** is the *project* guide. It grows phase by phase: a new "Phase N" section is added when that phase starts and updated as work happens.
> - `docs/progress.md` is the checklist/status tracker, updated after every completed task.
> - `docs/PLAN.md` is the full approved plan (architecture, risk engine, warnings, fallback table).
> - `docs/VIVA_NOTES.md` holds the viva notes: plain-language explanations and likely examiner questions with answers, one section per phase. Add to it whenever something is built.
> - Only write what is actually built. Planned items are marked *(planned)*; items checked by a real test are marked *(verified)*.

---

## 0. Project Context (fixed)

**DriveSafe — Driver Drowsiness Detection System 2.0** is a 4th-year CSE major project. It extends the minor project `drowsyfinal.py`, which used Python + OpenCV + MediaPipe Face Mesh + EAR with a fixed 0.3 threshold, 15 consecutive frames and a fixed beep.

DriveSafe is a **mobile-first web app** (it also runs on a laptop) with these parts:
- **Fatigue and attention (MediaPipe):** EAR, eye closure, PERCLOS, MAR/yawning, head pose.
- **Phone detection:** pretrained YOLO detects the phone *object*.
- **Speed:** overspeed against a user-set limit, using a speed slider (simulated speed; phone GPS removed 07 Oct, for the time being).
- **Decision:** a rule-based multimodal risk engine with four levels (LOW / MEDIUM / HIGH / CRITICAL).
- **Warnings:** adaptive voice warnings.
- **Output:** trip report, history and CSV/JSON export.

**Original target:** **2026-10-04** (Phases 1–4 met it). Phase 5 done 06 Oct; Phase 6 done 06–07 Oct (only the user's real-camera run is left). The research evaluation is future work.

**Positioning statement:** *"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, speed monitoring against a user-set limit, multimodal risk assessment, and adaptive voice warnings."*

### Approved tech stack (ask the user before adding anything else)
- **App:** React + TypeScript + Vite + Tailwind CSS + lucide-react + react-router-dom
- **Face:** `@mediapipe/tasks-vision` FaceLandmarker
- **Phone:** pretrained YOLO11n/YOLOv8n → ONNX (imgsz 320) → `onnxruntime-web` (WASM), class 67 "cell phone" only
- **Speed:** simulation slider (Geolocation/GPS removed 07 Oct, for the time being)
- **Voice:** SpeechSynthesis + Web Audio tone
- **Storage:** localStorage + CSV/JSON download
- **Charts / animation:** Recharts; GSAP + @gsap/react (polish only, last)
- **Dev:** `@vitejs/plugin-basic-ssl` + `vite --host` (HTTPS for phone testing)

### Folder structure (target)
```
CLAUDE.md                 # global rules (fixed, do not edit)
baseline/drowsyfinal.py   # minor project — never modify
app/                      # React app
  public/models/          # face_landmarker.task, MediaPipe wasm, yolo11n.onnx
  src/core/               # pure logic (no React): config, signals, settings, camera, faceTracker, overlay,
                          # ear, mar, headPose, attention, calibration, phoneDetector, phoneEvent, speed,
                          # riskEngine, warnings, beep, logger, trip, tripStats, tripStore, format, wakeLock
  src/pages/              # Home, LiveMonitor, TripReport, History, Settings
  src/components/         # CameraView, MetricTile, StatusChip, RiskRing, AlertBanner, charts
  src/animations/         # small GSAP helpers (Phase 6)
docs/
  CLAUDE.md               # this file (progressive project guide + viva notes)
  progress.md             # checklist + status (update after every task)
  PLAN.md                 # approved full plan
  VIVA_NOTES.md           # viva explanations + Q&A, per phase
  ARCHITECTURE.md         # diagrams (Mermaid) + per-frame pipeline + folder map (Phase 6)
  screenshots/            # app screenshots + diagram PNGs (Phase 6)
  USER_GUIDE.md           # how to use the app (update when user-visible features change)
```

### Project rules (apply to every phase)
1. A complete working system comes first. If a feature blocks progress, use its fallback from `docs/PLAN.md` and move on.
2. Every major feature has a fallback or demo mode.
3. All detectors write into one shared **`DriverSignals`** object. The risk engine, warnings and logger only read from it.
4. **All thresholds and weights live in `src/core/config.ts`**, never as magic numbers inside the logic.
5. YOLO detects the phone *object* only. "Possible phone use" = phone + looking down/away + persistence.
6. Logic modules in `src/core/` are plain TypeScript functions (no React), so they are easy to explain and test.
7. After each task:
   - Update `docs/progress.md` (tick the item, add notes).
   - Update this file's current phase section (task status + work log).
   - Add to `docs/VIVA_NOTES.md`.
   - If a user-visible feature changed, update `docs/USER_GUIDE.md`.
8. **No git.** The user asked not to use git in this project.

### Start of every chat
1. Read the root `CLAUDE.md` (rules).
2. Read `docs/progress.md` (status + "Next chat should start with").
3. Read the current phase section of this file.
4. Read `docs/PLAN.md` only if more detail is needed.

---

## Phase 1 — Foundation + Camera + EAR Baseline

**Status:** ✅ Done (2026-10-03). The user tested and reported that everything works.

### 1.1 Goal
Create the web app, open the camera on both laptop and phone, and run the **minor project's EAR drowsiness logic** inside the browser with MediaPipe. At the end of Phase 1, the minor project effectively "lives" inside the new app, with two improvements: a **time-based** closure check and **PERCLOS**.

### 1.2 Tasks (in order — do one at a time)

| # | Task | Files | Status |
|---|---|---|---|
| 1.1 | Move the minor project into `baseline/` (unchanged) | `baseline/drowsyfinal.py` | ✅ |
| 1.2 | Scaffold the Vite React-TS app; add Tailwind, basic-ssl, react-router-dom, lucide-react | `app/` (package.json, vite.config.ts, index.css) | ✅ |
| 1.3 | App shell: dark theme, nav bar, 5 empty pages + routes | `src/App.tsx`, `src/main.tsx`, `src/components/NavBar.tsx`, `src/pages/*.tsx` | ✅ |
| 1.4 | Camera: start the front camera, mirrored video, error message if denied | `src/core/camera.ts`, `src/components/CameraView.tsx`, `src/pages/LiveMonitor.tsx` | ✅ (live feed needs a user test) |
| 1.5 | Config file with all Phase 1 numbers | `src/core/config.ts` | ✅ |
| 1.6 | Shared signals type | `src/core/signals.ts` (`DriverSignals`) | ✅ |
| 1.7 | Load MediaPipe FaceLandmarker (local model files) + pick the driver's face | `src/core/faceTracker.ts`, `public/models/`, `src/pages/LiveMonitor.tsx` | ✅ (face detection on live video needs a user test) |
| 1.8 | EAR port + time-based closure + PERCLOS | `src/core/ear.ts` | ✅ |
| 1.9 | Live Monitoring v1: video + landmark dots + EAR / eye state / PERCLOS / FPS tiles + placeholder beep | `src/pages/LiveMonitor.tsx`, `src/components/MetricTile.tsx`, `StatusChip.tsx`, `CameraView.tsx`, `src/core/overlay.ts`, `src/core/beep.ts` | ✅ (live behaviour needs a user test) |
| 1.10 | Test on laptop + phone; update docs | `docs/progress.md`, this file, `docs/VIVA_NOTES.md` | ✅ |

### 1.3 Key technical decisions for Phase 1 *(planned)*

**a) EAR — exact port from the minor project**
- Same landmark indices:
  `LEFT_EYE = [362, 385, 387, 263, 373, 380]`, `RIGHT_EYE = [33, 160, 158, 133, 153, 144]`
- Same formula: `EAR = (|p2 − p6| + |p3 − p5|) / (2 × |p1 − p4|)`, using normalised x, y (as in the minor project).
- Final EAR = average of the left and right EAR.

**b) Frame count → time.** The minor project used `FRAME_LIMIT = 15` frames. At 30 FPS that is 0.5 s; at 10 FPS it is 1.5 s, so the behaviour depends on device speed. Phase 1 uses **seconds** instead:
- eye closed = EAR < `EAR_THRESHOLD`
- prolonged closure (drowsy) = closed continuously for ≥ `CLOSURE_SECONDS` (1.5 s)

**c) PERCLOS** = % of samples in the last 60 s where the eyes were closed. A standard fatigue measure.

**d) Threshold.**
- Phase 1 uses a **fixed** threshold from `config.ts`. Start with the minor project's 0.3, then check the real EAR values from FaceLandmarker on the laptop. The web model's values may differ slightly, so adjust if needed and record that in the decisions log.
- Personal calibration (75% of the baseline EAR) comes in Phase 2.

**e) Driver selection.**
- Track up to 2 faces and pick the **largest face box** (closest to the camera = the driver).
- The minor project's LEFT/RIGHT choice stays as a setting option later.

**f) Model files served locally** (`public/models/`) so the app works offline, with the official CDN as the fallback.

**g) Loop.**
- `requestAnimationFrame` → `detectForVideo(video, timestamp)` → compute EAR → update React state.
- The UI updates are throttled to ~10/s so React doesn't re-render 30 times a second.

**Initial `config.ts` values (Phase 1):**
| Name | Value | Meaning |
|---|---|---|
| `EAR_THRESHOLD` | 0.30 (tune after testing) | Below this = eye closed |
| `CLOSURE_SECONDS` | 1.5 | Closed this long = drowsy |
| `PERCLOS_WINDOW_SECONDS` | 60 | Window for PERCLOS |
| `MAX_FACES` | 2 | Faces MediaPipe looks for |

### 1.4 How to run
```bash
cd app
npm install
npm run dev          # laptop: http://localhost:5173 (no certificate warning)
npm run dev:phone    # phone:  https://<laptop-ip>:5173 (HTTPS, self-signed)
```
- **Laptop:** `npm run dev` → open `http://localhost:5173`. Browsers treat localhost as secure, so the camera works with no warning.
- **Phone (same Wi-Fi):** stop the laptop server, run `npm run dev:phone` → open the "Network" URL it prints (e.g. `https://192.168.1.11:5173`). Chrome shows **"Your connection is not private"** once, because the certificate is self-signed. Tap **Advanced → Proceed**. This is expected and safe on your own laptop.

### 1.5 Done-when test
- [x] The laptop camera shows, mirrored; FPS is visible.
- [x] The EAR value drops when blinking.
- [x] Eyes closed ≥ 1.5 s → status **Drowsy** + beep; eyes open → back to **Awake**.
- [x] PERCLOS rises while the eyes are kept closed.
- [x] The same works on the Android phone over HTTPS. *(user-reported)*

### 1.6 Fallbacks for Phase 1
- Camera denied/fails → clear message + retry button; try any camera without the facing-mode constraint.
- Local MediaPipe files fail → load from the official CDN.
- EAR values look off on the web model → tune `EAR_THRESHOLD` in `config.ts` (don't change the formula).

### 1.7 Work log *(fill in while working)*
- **Task 1.1 ✅:** `drowsyfinal.py` moved to `baseline/drowsyfinal.py`, content unchanged.
- **Task 1.2 ✅:**
  - **Environment:** Node v24.15.0, npm 11.12.1, Python 3.11.0.
  - **Scaffold:** `npm create vite@latest app -- --template react-ts` (create-vite 9.2.1). Versions: Vite 8.3, React 19.2, TypeScript 6.0.
  - **Installed:** `react-router-dom` 7, `lucide-react`; dev: `tailwindcss` 4 + `@tailwindcss/vite`, `@vitejs/plugin-basic-ssl`.
  - **Tailwind v4:** no `tailwind.config.js` is needed; `src/index.css` just has `@import "tailwindcss";` + the dark base theme.
  - **`vite.config.ts`:** plugins `react()`, `tailwindcss()`, `basicSsl()`; `server.host: true` so the phone can connect over Wi-Fi.
  - **Cleanup:** removed the template demo files (`App.css`, `src/assets/*`, `public/icons.svg`); title set to "DriveSafe AI" (renamed to "DriveSafe — Driver Drowsiness Detection System 2.0" on 07 Oct); `App.tsx` is a temporary "Setup OK" page.
  - **Dev preview:** `.claude/launch.json` at the project root runs `npm run dev --prefix app`.
  - **Verified:** `npm run build` passes (tsc + vite). The dev server starts and serves the page over HTTPS at `https://localhost:5173`, and the network URL `https://192.168.1.11:5173` is shown.
  - **Not verified yet:** the visual page in a browser (the in-app browser preview was blocked by a policy check) and phone access. The user should test both.
- **User rule:** do **not** use git in this project (no init/commit).
- **Task 1.3 ✅:**
  - **Routing:** `main.tsx` wraps the app in `BrowserRouter`. `App.tsx` holds `NavBar` + `<Routes>` for `/`, `/live`, `/report`, `/history`, `/settings`.
  - **`NavBar.tsx`:** one component. On phones it is a fixed bottom tab bar (icons + labels). From the `md` width up it becomes a top bar with the "DriveSafe AI" brand (now "DriveSafe" + subline, 07 Oct). The active link is green.
  - **Pages:** `Home.tsx` has a title, a "Start Monitoring" button linking to `/live`, and 4 feature cards. The other 4 pages are placeholders.
  - **Preview helper:** a temporary `NO_SSL` env-var switch was used here. It was replaced by the fix below.
  - **Verified:**
    - `npm run build` passes.
    - In the browser preview at phone width, the Home page renders with the bottom tab bar (screenshot).
    - Clicking "Live" navigates to `/live`.
    - At 1280 px width the top bar layout shows (screenshot).
  - **Not verified:** on a real phone.
- **Fix — "Your connection is not private" ✅:**
  - **Cause:** `@vitejs/plugin-basic-ssl` creates a *self-signed* certificate that no trusted authority signed. `curl` without `-k` failed with error 60 (certificate not trusted) while the server itself returned 200. Chrome shows NET::ERR_CERT_AUTHORITY_INVALID for this. It is not an app bug.
  - **Change:**
    - `vite.config.ts` now uses Vite's built-in `mode`. Normal `npm run dev` is **plain HTTP on localhost**, with no warning; the camera is allowed because localhost counts as secure.
    - The new script `npm run dev:phone` (`vite --mode phone`) turns on basic-ssl and `host: true` for phone testing.
    - No new package was needed. The `NO_SSL` switch and the `drivesafe-http` launch entry were removed.
  - **Verified:**
    - `npm run build` passes.
    - The running dev server serves `http://localhost:5173` with 200, and the browser preview renders the Home page with no warning (screenshot).
    - `vite --mode phone` starts with `https://localhost` + `https://192.168.1.11` (Network) and returns 200.
  - **Requires user test:** the phone opens the HTTPS URL after tapping Advanced → Proceed. The phone will always show this warning once, because the certificate is self-signed.
- **Task 1.4 ✅ (camera):**
  - **`core/camera.ts`:**
    - `startCamera(video)` asks for `facingMode: 'user'` at an ideal 640×480. **Fallback:** if that fails for any reason other than permission denied, it retries with `{ video: true }` (any camera).
    - `stopCamera(stream)` stops all tracks.
    - `cameraErrorMessage(error)` gives simple messages for NotAllowed / NotFound / NotReadable / an insecure page.
  - **`components/CameraView.tsx`:**
    - The page owns `videoRef` and passes it in, so the detection loop (Task 1.7+) can read frames from the same `<video>`.
    - Shows "Starting camera…", the live video, or an error card with a **Try again** button (it bumps an `attempt` counter that re-runs the effect).
    - Mirrored with the Tailwind class `-scale-x-100` (like `cv2.flip(frame, 1)` in the minor project). 4:3 box.
    - The camera stops when the page is left (effect cleanup).
  - **`pages/LiveMonitor.tsx`:** heading + `CameraView`.
  - **Verified:**
    - `npm run build` and `oxlint` are clean.
    - In the in-app browser preview, camera access is blocked by the tool, which exercised the **error path**: the permission-denied message and the Try again button render.
    - The computed `scale` of the video is `-1 1`, so mirroring is applied.
  - **Not verified (user test needed):** the actual live camera feed on the laptop (Chrome/Edge at `http://localhost:5173/live`) and on the phone.
  - **Note:** in dev, React StrictMode runs effects twice, so the camera starts, stops and starts again quickly. This is normal and doesn't happen in the production build.
- **Tasks 1.5 + 1.6 ✅:**
  - **`core/config.ts`:**
    - `LEFT_EYE` / `RIGHT_EYE` are the exact indices from the minor project.
    - `CONFIG` = `{ MAX_FACES: 2, EAR_THRESHOLD: 0.3, CLOSURE_SECONDS: 1.5, PERCLOS_WINDOW_SECONDS: 60, UI_UPDATES_PER_SECOND: 10 }`, each with a comment saying why.
  - **`core/signals.ts`:**
    - Type `DriverSignals` with the Phase 1 fields: `faceDetected, ear, eyeState ('open'|'closed'|'drowsy'), closedSeconds, perclos, eyeClosureEvents, fps`.
    - `createEmptySignals()` returns the starting values.
    - Later phases append their own fields.
  - **Verified:** `tsc --noEmit` passes and `oxlint` is clean. There is no UI change, since the files are first used in Task 1.7.
- **Task 1.7 ✅ (MediaPipe FaceLandmarker):**
  - **Package:** `@mediapipe/tasks-vision` **1.0.1** (`FilesetResolver`, `FaceLandmarker`, `detectForVideo`; the API is the same as the 0.10.x docs).
  - **Local model files (offline):**
    - `public/models/face_landmarker.task` (3.7 MB, official float16 model from storage.googleapis.com/mediapipe-models).
    - `public/models/wasm/` holds `vision_wasm_internal.*` + `vision_wasm_nosimd_internal.*`, copied from `node_modules`. The unused ES-module variant was removed.
    - **If the package is updated, re-copy the wasm files.**
  - **`core/faceTracker.ts`:**
    - `loadFaceTracker()` tries, in order: local + GPU → local + CPU → CDN + CPU (fallback chain).
    - Options: `runningMode: 'VIDEO'`, `numFaces: CONFIG.MAX_FACES`, `outputFacialTransformationMatrixes: true` (needed for Phase 2 head pose).
    - `detectDriverFace(tracker, video, ts)` returns `{ landmarks (478), matrix (4×4 data) }` for the **largest face box** (= the driver), or `null`.
  - **`pages/LiveMonitor.tsx`:**
    - Loads the tracker once, then runs a `requestAnimationFrame` loop. A frame is processed only when `video.currentTime` changed, i.e. it is a new frame.
    - React state updates are throttled to `UI_UPDATES_PER_SECOND`.
    - FPS = frames processed per second.
    - Temporary status line: "Model · Face · FPS". The loop and model are stopped on page exit.
  - **Verified (browser preview):**
    - The status shows **Model: ready**.
    - Network: `/models/wasm/vision_wasm_internal.{js,wasm}` and `/models/face_landmarker.task` load from localhost (200), so the local path works with no CDN.
    - Console: "Graph successfully started running", WebGL GPU context created.
    - The `[error] INFO: Created TensorFlow Lite XNNPACK delegate` line is a harmless MediaPipe info message.
    - Build + lint are clean.
  - **Not verified:** actual face detection / FPS on a live camera, because the preview blocks the camera. The user should check "Face: detected" on the laptop + phone.
- **Task 1.8 ✅ (`core/ear.ts`):**
  - **Formula:** `eyeAspectRatio(landmarks, eyeIndices)` is the exact port of `aspect_ratio()`: `(|p2−p6| + |p3−p5|) / (2·|p1−p4|)` on x, y. `averageEAR()` = mean of the left and right eye.
  - **`createEyeMonitor()`** returns `{ update(ear | null, nowMs) → { eyeState, closedSeconds, perclos, eyeClosureEvents } }`, built from simple closure variables (no class):
    - **Closure timer:** `closedSince` timestamp. Drowsy when closed ≥ `CLOSURE_SECONDS`.
    - **Events:** one long closure counts as **one** event (`eventCounted` flag, reset when the eyes open).
    - **PERCLOS:** keeps `{time, closed}` samples for the last `PERCLOS_WINDOW_SECONDS`; result = closed / all × 100.
    - **No face** (`ear = null`): the closure timer resets (like the minor project); PERCLOS is unchanged.
  - **Verified (scratch tests, outside the project):**
    1. The TS EAR was compared with an **exact copy of the Python `aspect_ratio()`** from `baseline/drowsyfinal.py` on the same 478 points: left/right/avg **match** to 10 decimals.
    2. 8 simulated timing checks pass:
       - 1 s closed → `closed`, not drowsy.
       - 2 s closed → `drowsy` + 1 event, at **both 30 FPS and 10 FPS**.
       - Two long closures → 2 events.
       - 15 s closed in 60 s → PERCLOS 25.0 %.
       - Data older than 60 s is forgotten.
       - No face resets the timer.
    3. Build and lint are clean.
  - **Not verified yet:** real EAR values on a live face, to check whether 0.3 is right for the web model. This is done in Task 1.9/1.10 by the user.
- **Task 1.9 ✅ (Live screen v1):**
  - **Pipeline per new frame** in `LiveMonitor.tsx`: `detectDriverFace` → `averageEAR` → `eyeMonitor.update` → write into a local `DriverSignals` object (`current`) → draw the overlay → beep if drowsy. `setSignals({...current})` is copied to React only `UI_UPDATES_PER_SECOND` times per second.
  - **`core/overlay.ts`:** `drawFace(canvas, video, landmarks, eyesClosed)` resizes the canvas to the video resolution, draws all 478 points as faint dots, and draws the 12 EAR eye points larger (green = open, red = closed/drowsy). It draws directly on the canvas, not through React.
  - **`components/CameraView.tsx`:** new optional `overlayRef` prop renders a `<canvas>` with the same `object-cover` + `-scale-x-100` as the video, so the points line up. The existing behaviour is unchanged.
  - **`core/beep.ts`:** `playBeep(1000 Hz, 400 ms)` via Web Audio (oscillator + gain 0.3), the browser version of `winsound.Beep`. Repeats every 700 ms while drowsy. **Placeholder**, replaced in Phase 4.
    - Note: browsers keep audio suspended until the user interacts with the page. Opening Live via the nav/button click counts; a direct URL load may stay silent until a click.
  - **`components/StatusChip.tsx`:** No face / Awake / Eyes closed / DROWSY! (red, pulsing).
  - **`components/MetricTile.tsx`:** label + big value + hint (hints show the config thresholds).
  - **Tiles:** EAR, Eyes closed (s), PERCLOS, Drowsy events, FPS, Model.
  - **Layout:** phone = camera then status + 2-column tiles; `md+` = grid `2fr 1fr` (camera left, stats right).
  - **Verified (browser preview):**
    - Phone-width and 1280 px layouts render correctly (screenshots).
    - With the camera blocked, it shows "No face", EAR "--", Model "ready".
    - The console only has the known harmless MediaPipe INFO line.
    - Build + lint are clean.
  - **Requires user test (camera blocked in the preview):**
    - Face points appear on the face.
    - EAR values when open vs closed.
    - "Eyes closed" → "DROWSY!" + beep after 1.5 s.
    - The event count and PERCLOS rise.
    - The real FPS.
    - **Write down the open/closed EAR values** to confirm or tune `EAR_THRESHOLD`.

### 1.8 Viva notes
Phase 1 viva notes are in [VIVA_NOTES.md](VIVA_NOTES.md) → "Phase 1".

---

## Phase 2 — MAR/Yawning + Head Pose/Attention

**Status:** ✅ Done (2026-10-04). The user tested it live and reported that everything works.

### 2.1 Goal
Add two new abilities on top of Phase 1, both from the **same MediaPipe face result** (no new model, no new package):
1. **Yawning** via MAR (Mouth Aspect Ratio), the mouth version of EAR.
2. **Head direction / attention:**
   - get yaw (left/right turn) and pitch (up/down nod) from MediaPipe's head matrix;
   - decide whether the driver is looking at the road;
   - count distraction events (eyes off the road ≥ 2 s).

Also add a short **3-second calibration** at start, so thresholds fit each driver: their normal EAR, MAR and "looking at the road" head position.

### 2.2 Tasks (in order — one at a time)

| # | Task | Files | Status |
|---|---|---|---|
| 2.1 | Add the Phase 2 numbers to config | `src/core/config.ts` | ✅ |
| 2.2 | Add the Phase 2 fields to `DriverSignals` | `src/core/signals.ts` | ✅ |
| 2.3 | MAR + yawn detection (count, duration, yawns per 10 min) | `src/core/mar.ts` | ✅ |
| 2.4 | Head pose: yaw / pitch / roll from the transformation matrix | `src/core/headPose.ts` | ✅ (sign direction to confirm live) |
| 2.5 | Attention state + distraction timer/events + attention score | `src/core/attention.ts` | ✅ |
| 2.6 | 3 s calibration (baseline EAR, MAR, neutral yaw/pitch) + "Recalibrate" button; EAR threshold = 75 % of the baseline | `src/core/calibration.ts`, `src/core/ear.ts`, `LiveMonitor.tsx` | ✅ (live check needed) |
| 2.7 | Live screen: new tiles (MAR, yawns, yaw/pitch, attention, distraction events) + status chip states (Yawning / Distracted) | `LiveMonitor.tsx`, `StatusChip.tsx` | ✅ (live check needed) |
| 2.8 | Test (scratch tests + user live test); update docs | `docs/*` | ✅ |

### 2.3 Key technical decisions *(planned)*

**a) MAR (same idea as EAR, for the inner lips)**
- `MAR = (|13−14| + |81−178| + |311−402|) / (3 × |78−308|)`
  - 13/14 = middle of the upper/lower inner lip.
  - 81–178 and 311–402 = left/right inner-lip pairs.
  - 78/308 = inner mouth corners.
- **Yawn** = MAR > `MAR_THRESHOLD` continuously for ≥ `YAWN_SECONDS` (1.5 s). Talking or a short mouth-open does not count.
- Each yawn counts **once**; its duration is recorded when the mouth closes.
- `yawnsPer10Min` = yawns in the last 10 minutes (used later by the risk engine).

**b) Head pose from the matrix**
- FaceLandmarker already returns a 4×4 `facialTransformationMatrix` (enabled in Phase 1). Its rotation part gives yaw / pitch / roll in degrees, so no extra model is needed.
- **Fallback** if the matrix values look wrong: a simple estimate from the nose tip position relative to the eye corners.
- The camera image is mirrored, so the **sign of yaw must be checked live**: turning your head to your left must show "Left".

**c) Attention state** (angles relative to the calibrated neutral pose)
- |yaw| ≤ 25° and pitch within ±20° → **Focused**.
- Yaw beyond 25° → **Looking left / right**. Mirror checks are short, so they won't trigger an event.
- Pitch below −20° → **Looking down** (lap / phone; used again in Phase 3).
- No face → **Away**.
- **Distraction event** = not Focused continuously for ≥ `DISTRACTION_SECONDS` (2 s), counted once. Also track the longest glance.
- **Attention score** = % of time Focused since monitoring started.

**d) Calibration (3 s at start)**
- Collect EAR, MAR, yaw and pitch while the driver looks at the road, and use the averages as the baseline.
- EAR threshold = `0.75 × baseline EAR`.
- MAR threshold = `max(baseline MAR + 0.3, MAR_THRESHOLD_MIN)`; this formula is tuned live if needed.
- **Fallback:** if no face during calibration, or a strange baseline, keep the fixed values from `config.ts` (the Phase 1 behaviour).
- Calibration runs automatically when the Live page starts; a "Recalibrate" button repeats it. Later (Phase 5) it runs at trip start.

**Initial config values (Phase 2, all tunable):**
| Name | Value | Meaning |
|---|---|---|
| `MAR_THRESHOLD` | 0.6 | Fixed fallback: mouth this open = yawning |
| `YAWN_SECONDS` | 1.5 | Mouth open this long = 1 yawn |
| `YAWN_RATE_WINDOW_MINUTES` | 10 | Window for "yawns per 10 min" |
| `CALIBRATION_SECONDS` | 3 | Calibration length |
| `CALIBRATED_EAR_RATIO` | 0.75 | Personal EAR threshold = baseline × this |
| `YAW_LIMIT_DEG` | 25 | Head turned more than this = looking left/right |
| `PITCH_DOWN_LIMIT_DEG` | 20 | Head down more than this = looking down |
| `DISTRACTION_SECONDS` | 2 | Off-road this long = 1 distraction event |

### 2.4 Done-when test (user, live)
- [x] A 3 s calibration message appears at start, then "Calibrated".
- [x] Yawn (mouth wide open ~2 s) → status **Yawning**, yawn count +1. Talking does not count.
- [x] Yaw/pitch tiles change when turning/nodding; turning to **your** left shows "Left".
- [x] Looking left / right / down for 3 s → **Distracted**, distraction events +1. A quick glance (< 2 s) does not count.
- [x] The attention score drops while looking away.
- [x] Phase 1 still works (eyes closed → Drowsy + beep).

### 2.5 Fallbacks for Phase 2
- Calibration fails → fixed thresholds from `config.ts`.
- Head matrix unreliable → geometric nose/eye estimate.
- Yawn false positives while talking → raise `YAWN_SECONDS` / `MAR_THRESHOLD` in config.

### 2.6 Work log *(fill in while working)*
- **Tasks 2.1 + 2.2 ✅ (2026-10-04):**
  - **`config.ts`** gains Phase 2 sections (Yawning / Calibration / Head pose + attention):
    - `MAR_THRESHOLD 0.6`, `MAR_CALIBRATION_MARGIN 0.3`, `MAR_THRESHOLD_MIN 0.4`, `YAWN_SECONDS 1.5`, `YAWN_RATE_WINDOW_MINUTES 10`
    - `CALIBRATION_SECONDS 3`, `CALIBRATED_EAR_RATIO 0.75`
    - `YAW_LIMIT_DEG 25`, `PITCH_DOWN_LIMIT_DEG 20`, `PITCH_UP_LIMIT_DEG 20`, `DISTRACTION_SECONDS 2`
    - Small addition beyond the plan table: `PITCH_UP_LIMIT_DEG`, with a matching `'up'` attention state, so looking up (e.g. at the roof) is also "not focused".
  - **`signals.ts`:**
    - New types `AttentionState = 'focused'|'left'|'right'|'down'|'up'|'away'` and `CalibrationState = 'waiting'|'calibrating'|'done'|'failed'`.
    - New `DriverSignals` fields:
      - calibration: `calibration, earThreshold, marThreshold`
      - yawning: `mar, isYawning, yawnCount, lastYawnSeconds, yawnsPer10Min`
      - head pose: `yaw, pitch, roll`
      - attention: `attention, offRoadSeconds, distractionEvents, longestGlanceSeconds, attentionScore`
    - `createEmptySignals()` gives the defaults (thresholds start at the fixed config values, attention score 100).
    - `signals.ts` now imports `CONFIG`.
  - Phase 1 fields and behaviour are unchanged.
  - **Verified:** `npm run build` (tsc + vite) and `oxlint` are clean. No UI change yet.
- **Task 2.3 ✅ (`core/mar.ts`):**
  - **Formula:** `mouthAspectRatio(landmarks)` = `(|13−14| + |81−178| + |311−402|) / (3·|78−308|)` on x, y, the same style as EAR.
  - **`createYawnMonitor()`** returns `{ update(mar | null, nowMs, threshold) → { isYawning, yawnCount, lastYawnSeconds, yawnsPer10Min } }`:
    - The threshold is a **parameter**, so calibration (Task 2.6) can pass a personal value; until then the caller passes `CONFIG.MAR_THRESHOLD`.
    - A yawn is counted **once**, at the moment the mouth has been open ≥ `YAWN_SECONDS`, so feedback is immediate.
    - `lastYawnSeconds` keeps growing while the yawn continues and is kept after the mouth closes.
    - `yawnsPer10Min` = yawn start times within the last `YAWN_RATE_WINDOW_MINUTES`.
    - Mouth closed or no face resets the open timer.
  - **Verified (scratch tests, 9/9 pass):**
    - Closed mouth → MAR 0; a known geometry (gap 0.08 / width 0.10) → MAR 0.80.
    - Open 1 s (talking) → no yawn.
    - Open 2 s → 1 yawn with duration ≈ 2 s, the same at 30 and 10 FPS.
    - Two yawns → count 2.
    - 3 yawns in 9 s → per-10-min = 3.
    - A yawn older than 10 min is forgotten from the rate but kept in the total.
    - No face resets the timer.
    - Build + lint are clean.
  - **Not verified:** real MAR values on a live face (closed ≈ ? / yawn ≈ ?). Check in Task 2.7 to confirm the 0.6 fallback and the calibration margin.
- **Task 2.4 ✅ (`core/headPose.ts`):**
  - **`headPoseFromMatrix(data)`:**
    - Takes the 3×3 rotation out of MediaPipe's 4×4 matrix.
    - **Layout auto-check:** the MediaPipe `Matrix` type doesn't document column- vs row-major. The translation (head distance ≈ −40…−60, a large value) sits in `data[14]` when column-major and in `data[11]` when row-major, so the code compares those two.
    - Angles (R = Rz·Ry·Rx): `pitch = atan2(r21, r22)`, `yaw = asin(−r20)`, `roll = atan2(r10, r00)`, in degrees.
  - **`headPoseFromLandmarks(landmarks)` — fallback:**
    - yaw = asin of the nose (1) offset from the middle of the cheeks (234/454) ÷ half the face width;
    - pitch = asin of the nose offset from the forehead (10)–chin (152) midpoint ÷ half the face height;
    - roll = angle of the eye-corner line (33→263).
  - **`getHeadPose(matrix, landmarks)`** uses the matrix if it has 16 numbers, otherwise the fallback.
  - **`relativePose(pose, neutral)`** subtracts the calibrated neutral pose, so the driver's normal road position reads as about 0°.
  - **Verified (scratch tests, 11/11):**
    - 7 known rotations (0/±30 yaw, −25/15 pitch, mixed with roll) are recovered exactly from **both** column-major and row-major 4×4 matrices.
    - Relative pose subtraction works.
    - Fallback: nose centred → 0/0/0; nose halfway to one side → yaw 30°.
    - `getHeadPose(null)` uses the fallback.
    - Build + lint are clean.
  - **Must confirm live (Task 2.7):**
    - the **sign convention** with a real MediaPipe matrix (does turning to the driver's right give + or − yaw? does looking down give − pitch?);
    - which layout MediaPipe actually returns.
    - If a sign is opposite, flip it in one place in `headPoseFromMatrix`. The fallback's sign must match the matrix's.
- **Task 2.5 ✅ (`core/attention.ts`):**
  - **`classifyAttention(relativePose | null)`**, checked in this order:
    1. no face → `away`
    2. pitch < −20 → `down` (checked first because it's the phone posture for Phase 3)
    3. yaw > 25 → `right`; yaw < −25 → `left`
    4. pitch > 20 → `up`
    5. otherwise → `focused`
    - Assumed convention: **+yaw = driver's right, +pitch = up**. To confirm live (Task 2.7).
  - **`createAttentionMonitor()`** returns `{ update(relativePose | null, nowMs) → { attention, offRoadSeconds, distractionEvents, longestGlanceSeconds, attentionScore } }`:
    - Continuous off-road timer; an event is counted once at ≥ `DISTRACTION_SECONDS`.
    - Longest glance = max off-road time.
    - **Attention score is time-based** (focused ms / total ms), so it doesn't depend on FPS. "Away" (no face) counts as not focused.
  - **Verified (scratch tests, 13/13):**
    - 8 classification cases, including down + left → `down` and no face → `away`.
    - A 1 s mirror check → 0 events.
    - 3 s left → 1 event, the same at 30 and 10 FPS.
    - Left 3 s + down 2.5 s + no face 4 s → 3 events, longest ≈ 4 s.
    - Focused 8 of 10 s → score ≈ 80 %.
    - Build + lint are clean.
- **Task 2.6 ✅ (calibration + wiring):**
  - **`core/calibration.ts`:**
    - `createCalibrator()` returns `{ start(now), update(sample | null, now), getState(), getResult() }`.
    - It collects `{ear, mar, pose}` samples for `CALIBRATION_SECONDS`, then `finish()`.
    - **Valid** if ≥ 10 samples and the average EAR is in 0.15–0.5. Then:
      - `earThreshold = avgEAR × 0.75`
      - `marThreshold = max(avgMAR + 0.3, 0.4)`
      - `neutralPose` = average yaw/pitch/roll
    - **Otherwise** → state `failed` and `DEFAULT_CALIBRATION` (fixed `CONFIG` values, no head correction), i.e. the Phase 1 behaviour.
  - **`core/ear.ts` (minimal change):** `update(ear, now, threshold = CONFIG.EAR_THRESHOLD)`. The default keeps the old behaviour.
  - **`pages/LiveMonitor.tsx`:**
    - The loop now computes EAR, MAR and the raw pose (`getHeadPose`).
    - Calibration starts automatically on the **first frame with a face**, or when the `recalibrateRequested` ref is set by the **Recalibrate** button.
    - The detectors use the calibration result: eye/yawn thresholds, and `relativePose` for attention.
    - All Phase 2 fields are written into `current` (`DriverSignals`).
    - New `CalibrationBanner` (inside LiveMonitor.tsx) shows Waiting / Calibrating (3 s) / Calibrated with the EAR + MAR limits / Failed (amber), plus the Recalibrate button.
    - The EAR tile hint now shows the threshold actually in use. MAR / head / attention tiles come in Task 2.7.
  - **Verified:**
    - Scratch tests 8/8:
      - Normal driver → done, EAR limit 0.21, MAR limit 0.40 (min), neutral yaw 15.
      - Resting MAR 0.2 → MAR limit 0.50.
      - No face → failed + defaults; eyes closed (EAR 0.08) → failed.
      - Still calibrating before 3 s; recalibrate restarts.
      - The EAR default threshold is unchanged; a personal threshold is used when given.
    - Build + lint are clean.
    - Browser preview: the banner shows "Waiting for your face to calibrate…" and the Recalibrate button renders. No new console errors.
  - **Known behaviour:** the loop only runs on new camera frames, so with **no camera** the Recalibrate click isn't processed (nothing to calibrate). With a camera but no face, it goes calibrating → failed. **Requires a user live test.**
- **Task 2.7 ✅ (Live screen tiles + status):**
  - **`StatusChip.tsx`:**
    - New `pickStatus()` with priority: no face (or DISTRACTED once away ≥ 2 s) → **DROWSY!** → **DISTRACTED!** (orange, pulsing; off-road ≥ `DISTRACTION_SECONDS`) → **YAWNING** (amber) → Eyes closed → Awake.
    - Short glances (< 2 s) don't change the chip.
  - **`LiveMonitor.tsx`:**
    - 6 new tiles:
      - **MAR** (hint: the yawn limit in use)
      - **Yawns** (count, number in the last 10 min, last yawn length)
      - **Head yaw / pitch** (degrees; hint "yaw + = right · pitch + = up", used for the live sign check)
      - **Looking** (Road/Left/Right/Down/Up/Away + seconds away)
      - **Distractions** (count + longest glance)
      - **Attention score** (%)
    - `ATTENTION_LABELS` map added. 12 tiles in total, in a 2-column grid.
  - **Verified:**
    - Build + lint are clean.
    - Browser preview at 375 px: all 12 tiles + banner + status render without overflow (screenshots).
    - No-face values: `--`, "Road", 100 %, 0.
  - **Requires user live test (Task 2.8):** see the 2.4 Done-when list. Especially check the yaw/pitch **signs** and the real MAR values.
  - **Bug fix (2026-10-04, reported by the user): looking RIGHT showed "Left".**
    - **Cause:** MediaPipe's matrix and landmarks are in the **unmirrored camera image** (only the screen is mirrored with CSS). The camera faces the driver, so the driver's right = the image's left, and the raw yaw sign was the opposite of the `attention.ts` convention (+yaw = driver's right). The landmark fallback had the same reversal.
    - **Fix:** in `getHeadPose()` (`headPose.ts`), the single function used by the Live page, the result is now `{ ...pose, yaw: -pose.yaw }`, with a comment. Pitch is unchanged. Calibration stays consistent, because the neutral pose also comes from `getHeadPose`.
    - **Verified:** scratch test — fallback nose toward the image left (driver turns right) → yaw +30 → `right`; the opposite → `left`; pitch unchanged. Build + lint are clean.
    - **User re-tested (04 Oct): works**; turning right shows "Right".
  - **Noted (not changed):** "Away" (no face) also counts toward distraction, as planned. Leaving the camera view for ≥ 2 s therefore counts as a distraction event, including before the driver sits down. Phase 5's Start Trip will reset counters.

### 2.7 Viva notes
Phase 2 viva notes will be added to [VIVA_NOTES.md](VIVA_NOTES.md) → "Phase 2" as each task is built.

## Phase 3 — YOLO Phone Detection + GPS Overspeed

**Status:** ✅ Done (2026-10-04). The user tested it live on the laptop and the Android phone and reported that everything works.

> **07 Oct 2026 — phone GPS removed (user decision, for the time being).** Speed now comes only from the speed slider; the GPS items below are kept as the record of what was built and tested in Phase 3. See Phase 6, Task 6.13.

### 3.1 Goal
Add two new "senses", making the system **multimodal**:
1. **Phone:** a **pretrained YOLO** model (no training) finds a *cell phone object* in the camera image. A rule combines it with MediaPipe's head direction (from Phase 2) and time to decide on a **possible phone-use event**.
2. **Speed:** the phone's **GPS** gives the speed. If it is above the user's speed limit for ≥ 3 s, that is an **overspeed event**. A **speed slider** (demo mode) replaces GPS on the laptop and for indoor demos.

**Important wording:**
- YOLO = phone *object* detection only.
- MediaPipe = head/face direction.
- The rule (`phoneEvent.ts`) combines them into a *possible* phone-use event.
- We never claim YOLO alone detects "usage".

### 3.2 Tasks (in order — one at a time)

| # | Task | Files | Status |
|---|---|---|---|
| 3.1 | Phase 3 config values + `DriverSignals` fields | `src/core/config.ts`, `src/core/signals.ts` | ✅ |
| 3.2 | One-time YOLO export → ONNX, plus install `onnxruntime-web` and serve its wasm locally | `app/public/models/yolo11n.onnx`, `app/public/models/ort/`, `tools/` | ✅ |
| 3.3 | YOLO phone detector: letterbox → infer → decode → NMS → keep class 67, throttled to ~4 Hz | `src/core/phoneDetector.ts` | ✅ (throttling is wired in 3.7) |
| 3.4 | Phone-use rule (phone + looking down/away + ≥ 1.5 s) + "Simulate phone" demo switch | `src/core/phoneEvent.ts` | ✅ (the switch UI comes in 3.7) |
| 3.5 | GPS speed: watchPosition, smoothing, accuracy filter, haversine distance/fallback speed, overspeed events + durations; simulation source | `src/core/speed.ts` | ✅ (real GPS to test on the phone) *(GPS part removed 07 Oct)* |
| 3.6 | Settings: speed limit, speed source (GPS / Simulation), demo mode; saved in localStorage | `src/core/settings.ts`, `src/pages/Settings.tsx` | ✅ *(speed source removed 07 Oct)* |
| 3.7 | Live screen: phone box on overlay, phone + speed tiles, Demo panel (speed slider + simulate phone), status chip states (PHONE / OVERSPEED) | `LiveMonitor.tsx`, `overlay.ts`, `StatusChip.tsx` | ✅ (real phone/GPS: user test) |
| 3.8 | Test (scratch + browser + user live test on laptop & phone); update docs | `docs/*` | ✅ |

### 3.3 Key technical decisions *(planned)*

**a) YOLO model (pretrained, no training)**
- `yolo11n.pt` (Ultralytics, COCO-pretrained, nano ≈ 2.6 M params) is exported **once**: `yolo export model=yolo11n.pt format=onnx imgsz=320` → about 10 MB `.onnx` in `public/models/`.
- 320 px input keeps it fast on phones (the default is 640).
- The Python export needs the `ultralytics` + `onnx` packages, and torch is already installed. This is a **one-time dev step**, not part of the app.
- **Runtime:** `onnxruntime-web` (WASM backend, approved stack). Its `.wasm` files are copied to `public/models/ort/` for offline use, the same pattern as MediaPipe.

**b) Detector pipeline (`phoneDetector.ts`)**
1. Draw the current video frame **letterboxed** into a 320×320 canvas (keep the aspect ratio, pad with grey 114).
2. Convert to a Float32 tensor `[1, 3, 320, 320]` (RGB, 0–1).
3. Run → output `[1, 84, 2100]`: 4 box values (cx, cy, w, h) + 80 class scores for 2100 candidate boxes.
4. Keep candidates whose **class 67 ("cell phone")** score ≥ `PHONE_CONFIDENCE` (0.4; 0.25 since 07 Oct) → simple **NMS** (IoU 0.45) → convert back to normalised video coordinates (0–1).
5. Run only every `PHONE_DETECT_INTERVAL_MS` (250 ms ≈ 4 Hz), not every frame, so face tracking stays smooth. The last result is reused in between.
6. **Fallbacks:**
   - too slow → raise the interval (1–2 Hz);
   - model fails to load → phone detection is off (status shows it) and the **Simulate phone** switch still drives the rest of the pipeline.

**c) Phone-use rule (`phoneEvent.ts`)**
- Possible phone use = phone visible (or simulated) **AND** attention ∈ {down, away, left, right} **AND** both true continuously for ≥ `PHONE_USE_SECONDS` (1.5 s).
- Counted once per period, the same pattern as yawns/distractions. Also tracks the duration.
- "Phone visible" alone (e.g. a phone on the dashboard while looking at the road) is shown but is **not** a phone-use event.

**d) Speed (`speed.ts`)**
- `navigator.geolocation.watchPosition` with `enableHighAccuracy: true`.
- Speed = `coords.speed` (m/s → km/h). If it is null, compute it with the haversine distance / time between fixes.
- Readings with accuracy worse than `GPS_MAX_ACCURACY_M` (50 m) are ignored.
- Smoothed with the average of the last 5 readings.
- Distance = sum of haversine distances between good fixes.
- **Overspeed** = speed > limit + `OVERSPEED_TOLERANCE_KMH` (5) continuously for ≥ `OVERSPEED_SECONDS` (3) → 1 event. Also track the duration and total overspeed time.
- Also tracks average and max speed (for the Phase 5 report).
- **Source switch:**
  - **GPS:** default on the phone.
  - **Simulation:** the slider on the Live page, default on the laptop and when there's no GPS fix. It feeds the same overspeed logic.

**e) Settings (`settings.ts`)**
- `{ speedLimitKmh: 60, speedSource: 'gps' | 'simulation', demoMode: boolean }`.
- Saved in localStorage (approved stack) with try/catch, falling back to the defaults.
- Read by the Live page on start.

**Initial config values (Phase 3):**
| Name | Value | Meaning |
|---|---|---|
| `PHONE_CLASS_ID` | 67 | COCO class "cell phone" |
| `PHONE_CONFIDENCE` | 0.4 (**0.25 since 07 Oct**) | Minimum YOLO score to accept a phone box |
| `PHONE_NMS_IOU` | 0.45 | Overlap limit for removing duplicate boxes |
| `PHONE_DETECT_INTERVAL_MS` | 250 | Run YOLO about 4 times per second |
| `PHONE_USE_SECONDS` | 1.5 | Phone + looking away this long = possible phone use |
| `DEFAULT_SPEED_LIMIT_KMH` | 60 | Default user speed limit |
| `OVERSPEED_TOLERANCE_KMH` | 5 | Allowed margin above the limit |
| `OVERSPEED_SECONDS` | 3 | Over the limit this long = 1 overspeed event |
| `GPS_MAX_ACCURACY_M` | 50 | Ignore GPS fixes less accurate than this |
| `SPEED_SMOOTHING_SAMPLES` | 5 | Average of the last N speed readings |

### 3.4 Done-when test (user, live)
- [x] A phone held in front of the camera → a box labelled "cell phone" plus a confidence; the Phone tile says "visible".
- [x] Phone visible + looking at the road → **no** phone-use event.
- [x] Phone visible + looking down for ~2 s → **PHONE** status, phone-use events +1.
- [x] The "Simulate phone" switch + looking down → the same event (demo mode).
- [x] Speed slider above limit + 5 for 3 s → **OVERSPEED** status, overspeed events +1; back below the limit → it ends and the duration is recorded.
- [x] On the phone with GPS (or the DevTools Sensors location override), the speed tile shows a real/simulated speed and distance.
- [x] FPS stays usable with YOLO on (laptop and phone). Note both values.
- [x] Phases 1–2 still work.

### 3.5 Fallbacks for Phase 3
- YOLO too slow → raise `PHONE_DETECT_INTERVAL_MS`. Still too slow on the phone → YOLO laptop-only, and the phone uses Simulate phone.
- YOLO fails to load → status shows "phone detection off"; Simulate phone still works.
- No GPS fix / laptop → speed slider (simulation source).
- `coords.speed` null → haversine-derived speed.

### 3.6 Work log *(fill in while working)*
- **Task 3.1 ✅:**
  - **`config.ts`** has new Phase 3 sections. All values are as in the table in 3.3: phone `PHONE_CLASS_ID 67`, `PHONE_CONFIDENCE 0.4`, `PHONE_NMS_IOU 0.45`, `PHONE_DETECT_INTERVAL_MS 250`, `PHONE_USE_SECONDS 1.5`; speed `DEFAULT_SPEED_LIMIT_KMH 60`, `OVERSPEED_TOLERANCE_KMH 5`, `OVERSPEED_SECONDS 3`, `GPS_MAX_ACCURACY_M 50`, `SPEED_SMOOTHING_SAMPLES 5`.
  - **`signals.ts`:**
    - New types `PhoneDetectorState = 'loading'|'ready'|'off'`, `SpeedSource = 'gps'|'simulation'`, `PhoneBox = {x,y,width,height,confidence}` (normalised 0–1).
    - New fields — phone: `phoneDetector, phoneVisible, phoneBox, phoneSimulated, isPhoneUse, phoneUseEvents, phoneUseSeconds`.
    - New fields — speed: `speedSource, gpsStatus, speedKmh, speedLimitKmh, isOverspeed, overspeedEvents, overspeedSeconds, totalOverspeedSeconds, distanceKm, avgSpeedKmh, maxSpeedKmh`.
    - Defaults are added in `createEmptySignals()`.
  - **Verified:** build + lint are clean.
- **Task 3.2 ✅ (one-time YOLO export; the user chose the "separate venv" option):**
  - **Venv:** `python -m venv --system-site-packages tools/yolo-venv`, then `pip install ultralytics onnx onnxslim` (ultralytics 8.4.172, onnx 1.23.1).
    - pip installed torch 2.14.1+cpu **inside the venv**; global Python still has torch 2.13.0, and has no ultralytics or onnxruntime (checked).
    - During export, Ultralytics "AutoUpdate" installed onnxruntime **into the venv** (checked).
  - **Export:** `cd tools && yolo-venv/Scripts/yolo.exe export model=yolo11n.pt format=onnx imgsz=320` → opset 18, onnxslim, **10.1 MB**. It downloaded the official `yolo11n.pt` (5.6 MB) into `tools/`.
  - **Checked with onnxruntime (in the venv):** input `images [1,3,320,320]`, output `output0 [1,84,2100]` (4 box + 80 class scores × 2100 candidates); metadata class **67 = "cell phone"**, 80 classes; a dummy run is OK.
  - **App files:**
    - Copied to `app/public/models/yolo11n.onnx`.
    - `npm install onnxruntime-web` (**1.30.0**).
    - `ort-wasm-simd-threaded.{wasm,mjs}` copied from `node_modules/onnxruntime-web/dist/` to `app/public/models/ort/` (offline). **Re-copy if the package is updated.** (In Task 3.3 the `.mjs` was found to be unnecessary and was removed; only the `.wasm` is needed.)
  - **`tools/`** holds dev-only files: the venv, `yolo11n.pt`, `yolo11n.onnx`. They are not used by the app at runtime; the venv can be deleted after Phase 3.
  - **Verified:** build is clean. Loading in the browser is tested in Task 3.3.
- **Task 3.3 ✅ (`core/phoneDetector.ts`):**
  - **Import:** `import * as ort from 'onnxruntime-web/wasm'`, the WASM-only build with its loader bundled in.
  - **Runtime settings:** `ort.env.wasm.wasmPaths = { wasm: '/models/ort/ort-wasm-simd-threaded.wasm' }` and `numThreads = 1` (threads need cross-origin-isolation headers; `crossOriginIsolated` is false).
  - **`loadPhoneDetector()`** → `InferenceSession.create('/models/yolo11n.onnx', { executionProviders: ['wasm'] })`.
  - **`detectObjects(session, video | image, classId = CONFIG.PHONE_CLASS_ID)`:**
    1. Letterbox into a reused 320×320 canvas (grey 114 padding, centred).
    2. RGBA → planar RGB Float32 /255 → tensor `[1,3,320,320]`.
    3. Run → `output0 [1,84,2100]`, read as `data[row*2100 + i]`.
    4. Keep candidates whose score for `4+classId` is ≥ `PHONE_CONFIDENCE`.
    5. Undo the letterbox (−pad, ÷scale) → normalised `PhoneBox`.
    6. NMS (IoU ≥ `PHONE_NMS_IOU` dropped), best first.
    - `classId` is a parameter so the detector can be tested on any COCO class; the app uses the default 67.
  - **Problems found and fixed while testing:**
    1. **"no available backend … ort-wasm-simd-threaded.jsep.mjs":** the default `onnxruntime-web` entry is the JSEP/WebGPU build, which needs other files. Fixed by importing `onnxruntime-web/wasm`.
    2. **"Failed to fetch … ort-wasm-simd-threaded.mjs?import":** a folder-prefix `wasmPaths` makes ORT dynamically import the `.mjs` from `/public`, which the Vite dev server blocks. Fixed by giving only the `.wasm` path (object form). The copied `.mjs` was then deleted: **`public/models/ort/` now holds only `ort-wasm-simd-threaded.wasm`**.
  - **Verified (browser preview, laptop):**
    - The model loads (about 2 s for the first load). It still loads after the `.mjs` was removed.
    - **Same result as Ultralytics' Python code** on its sample `bus.jpg` (810×1080), using class 0 "person" because the image has no phone. Same conf 0.4 / IoU 0.45 / imgsz 320:

      | | Ultralytics (Python) | Our browser detector |
      |---|---|---|
      | Person 1 | 0.811 · x .064 y .365 w .233 h .476 | 0.840 · x .061 y .365 w .239 h .476 |
      | Person 2 | 0.803 · x .271 y .370 w .155 h .420 | 0.810 · x .271 y .371 w .155 h .418 |
      | Person 3 | 0.731 · x .826 y .364 w .172 h .444 | 0.781 · x .827 y .354 w .172 h .456 |

      Box differences are ≤ 0.01. Small confidence differences come from the resize method (browser canvas vs OpenCV; Ultralytics also pads less in its "rect" mode).
    - The phone class on the bus image → 0 boxes (no false positive).
    - **Inference ≈ 98 ms per frame** (laptop, WASM, 1 thread, average of 5 runs).
    - Build + lint are clean. The temporary `public/test/bus.jpg` was deleted.
  - **Watch in 3.7:** about 100 ms runs on the main thread, about 4 times per second, so it may lower the face-tracking FPS, especially on phones. Fallback: raise `PHONE_DETECT_INTERVAL_MS`.
  - **Not verified yet:** detecting a real phone (in Task 3.7 with the camera).
- **Task 3.4 ✅ (`core/phoneEvent.ts`):**
  - **`createPhoneUseMonitor()`** returns `{ update(phoneVisible, attention, nowMs) → { isPhoneUse, phoneUseEvents, phoneUseSeconds } }`.
  - **Evidence** = `phoneVisible && attention ∈ ['down','left','right','away']` (`'up'` excluded). It must be continuous for ≥ `PHONE_USE_SECONDS`; counted once per period. The duration keeps growing while it continues and is kept afterwards.
  - **Simulate phone:** no special code. The caller passes `phoneVisible = yoloSeesPhone || simulatePhone`, so demo mode exercises exactly the same rule. The UI switch comes in 3.7.
  - **Verified (scratch tests, 8/8):**
    - phone + looking at the road 5 s → no event;
    - looking down without a phone → no event (only a distraction);
    - phone + down 1 s → no event;
    - phone + down 2.5 s → 1 event of ≈ 2.5 s, the same at 30 and 10 FPS;
    - down → left without returning to the road = one continuous period;
    - phone + up → no event;
    - two separate periods → 2 events.
    - Build + lint are clean.
- **Task 3.5 ✅ (`core/speed.ts`):**
  - **`haversineKm(lat1, lon1, lat2, lon2)`:** great-circle distance (R = 6371 km).
  - **`startGpsWatch(onReading)`** → returns `stop()`. Uses `watchPosition({ enableHighAccuracy: true, maximumAge: 0, timeout: 15000 })`. Per fix:
    1. Ignore it if `accuracy > GPS_MAX_ACCURACY_M` → status "low GPS accuracy (N m)".
    2. Speed = `coords.speed × 3.6`; if null → haversine(last fix → this fix) / time.
    3. Smooth with the average of the last `SPEED_SMOOTHING_SAMPLES` → `onReading(kmh, 'ok')`.
    - Errors → "location permission denied" / "location unavailable" / "GPS timeout — waiting". No geolocation → "GPS not available on this device".
  - **`createSpeedMonitor()`** returns `{ update(speedKmh | null, nowMs, limitKmh) → { isOverspeed, overspeedEvents, overspeedSeconds, totalOverspeedSeconds, distanceKm, avgSpeedKmh, maxSpeedKmh } }`. **The same code is used for GPS and the simulation slider.**
    - **Overspeed:** speed > limit + `OVERSPEED_TOLERANCE_KMH` continuously for ≥ `OVERSPEED_SECONDS` → 1 event. The duration is measured from when the speed first went over the limit. The total = finished periods + the current one.
    - **Distance:** speed × time, added every frame. Steps > 2 s (tab in the background) are skipped.
    - **Average:** distance / elapsed time, including stops (like a car's trip computer). Also tracks max speed.
  - **Deviation from the plan:** distance is integrated from speed instead of summing haversine distances between fixes, so GPS and simulation share one method. Haversine is still used for the fallback speed.
  - **Verified (scratch tests, 17/17, with a fake `navigator.geolocation`):**
    - haversine: 1° of latitude = 111.19 km; Ludhiana→Amritsar ≈ 124 km straight line.
    - 20 m/s → 72 km/h; accuracy 200 m ignored; smoothing 72, 36 → 54.
    - No `coords.speed` → haversine speed ≈ 40 km/h for 11 m in 1 s.
    - Permission denied message; `stop()` clears the watch.
    - 64 km/h with a 60 limit → no overspeed (tolerance); 70 for 2 s → no event; 70 for 5 s → 1 event ≈ 5 s, the same at 30/10 FPS.
    - Two periods (5 s + 4 s) → 2 events, total ≈ 9 s.
    - 60 km/h for 60 s → 1.000 km, average 60, max 60; 30 s at 60 then 30 s stopped → average 30.
    - Null speed → no distance.
    - Build + lint are clean.
    - (Test-script note: Node 24 has a read-only global `navigator`, so the fake GPS needed `Object.defineProperty`.)
  - **Not verified:** real GPS on the Android phone (Task 3.8).
- **Task 3.6 ✅ (Settings):**
  - **`core/settings.ts`:**
    - `Settings = { speedLimitKmh, speedSource: 'gps'|'simulation', demoMode }`, stored as JSON in localStorage key **`drivesafe-settings`**.
    - `defaultSettings()`: 60 km/h, demo off, and **source = `'gps'` on touch devices (`(pointer: coarse)`), `'simulation'` otherwise** (laptops have no real GPS).
    - `loadSettings()` validates each field (limit 10–200, a known source, a boolean demo flag), falling back field by field to the defaults. try/catch handles blocked storage or broken JSON.
    - `saveSettings()` uses try/catch; if storage is blocked, the settings work for the current visit only.
    - Exports `MIN_SPEED_LIMIT = 10`, `MAX_SPEED_LIMIT = 200`.
  - **`pages/Settings.tsx`:**
    - Replaces the placeholder. Three cards, saved immediately on change:
      1. **Speed limit:** a number input; saved only if valid. Otherwise an amber hint "Enter a number from 10 to 200. Using N km/h"; when valid, it shows the overspeed rule (limit + 5 for 3 s).
      2. **Speed source:** two buttons, "Phone GPS" / "Simulation", with the active one in green.
      3. **Demo mode:** a checkbox (shows "Simulate phone" on Live).
    - A small `SourceButton` component is defined in the same file.
  - **Design note:** the speed slider appears on Live whenever source = Simulation; Demo mode only adds the "Simulate phone" switch (implemented in 3.7).
  - **Verified (browser preview, laptop):**
    - Defaults shown: 60 / Simulation / Demo off.
    - Changing to 80 + Phone GPS + Demo on → localStorage `{"speedLimitKmh":80,"speedSource":"gps","demoMode":true}` → **remembered after reload** (screenshot).
    - Typing 5 → the amber warning, and 80 stays saved.
    - Broken JSON in storage → defaults.
    - The test values were cleared afterwards (`removeItem`), so the user's laptop starts from defaults.
    - Build + lint are clean.
  - **Not verified:** the default on a real touch phone (should be GPS).
- **Task 3.7 ✅ (Live screen for Phase 3):**
  - **`LiveMonitor.tsx`:**
    - **Settings:** read once on open (`useState(loadSettings)`).
    - **Demo controls:** the slider value and the Simulate-phone flag are kept in both state (UI) and refs (read by the loop).
    - **GPS:** a separate `useEffect` runs `startGpsWatch` only when the source is `'gps'`, storing the latest `{speedKmh, status}` in `gpsRef`.
    - **YOLO:** `loadPhoneDetector()` runs **in parallel** with the face model. On failure → `phoneDetector = 'off'`, and the rest keeps working. On leaving the page, `session.release()` is called (also if the page was left mid-load).
    - **In the loop, after attention:**
      - YOLO runs only if the session is ready, not busy, and `PHONE_DETECT_INTERVAL_MS` has passed. It is async (`.then` stores `phoneBoxes`, `.finally` clears busy), and the latest boxes are reused between runs.
      - `phoneVisible = boxes.length > 0 || simulatePhone` → `phoneUseMonitor.update(phoneVisible, attention, now)`.
      - Speed = slider (simulation) or `gpsRef` (GPS) → `speedMonitor.update(speed, now, limit)`.
      - All Phase 3 `DriverSignals` fields are written.
      - Overlay: `drawFace`, then `drawPhoneBoxes`.
    - **Effect deps:** `[settings]`, which is constant per visit.
  - **`overlay.ts`:** `drawPhoneBoxes(canvas, boxes)` draws an orange rectangle + "phone NN%" label. The canvas is CSS-mirrored, so the text is drawn with `ctx.scale(-1, 1)` at `-(x + w)` to stay readable.
  - **`StatusChip.tsx`:** new states **PHONE!** (red) and **OVERSPEED!** (fuchsia).
    - New priority: drowsy > phone use > distracted > overspeed > no face > yawning > eyes closed > awake.
    - Overspeed/phone now show even without a face.
  - **UI additions:**
    - **Demo controls** panel: shown if source = simulation (speed slider 0–160) or demo mode (Simulate phone checkbox).
    - 5 new tiles: **Phone** (visible/none + YOLO % / simulated / detector status), **Phone use** (events + duration), **Speed** (km/h + limit + GPS status), **Overspeed** (events + total s), **Distance** (km + avg/max).
  - **Verified (browser preview with a *fake camera*):** the preview blocks the real camera, so `getUserMedia` was replaced for the test with a 640×480 animated canvas `captureStream(30)`, and settings were set to simulation + demo.
    - Loop runs, YOLO ready, model ready, speed "0 km/h · simulation". The status was DISTRACTED (no face = away; expected).
    - **Slider → 80 km/h** (limit 60) → overspeed 0 at first → **1 event** after 3 s. Distance 0.14 km for ≈ 6 s at 80 km/h ✔ (expected ≈ 0.13).
    - **Simulate phone ON** + no face (away) → Phone "visible · simulated (demo)", **Phone use 1**, status **PHONE!**.
    - FPS 13–16 in the (hidden) preview with YOLO running. Real FPS is to be measured by the user.
    - Console: only the known MediaPipe INFO line. Build + lint are clean.
    - Test settings removed and the page reloaded afterwards.
  - **Not verified (user test 3.8):** a real phone in front of the camera (box + label + phone use with a real face), real GPS on the Android phone, real FPS on laptop and phone with YOLO.

### 3.7 Viva notes
Phase 3 viva notes go in [VIVA_NOTES.md](VIVA_NOTES.md) → "Phase 3" as each task is built.

## Phase 4 — Risk Engine + Adaptive Voice Warnings

**Status:** ✅ Done (2026-10-04). The user tested it live and reported that Phase 4 works well.

### 4.1 Goal
1. **Multimodal risk engine** (`riskEngine.ts`), the main contribution:
   - combines drowsiness, yawning, distraction, phone use and overspeed into **one risk score (0–100)** and a level **LOW / MEDIUM / HIGH / CRITICAL**;
   - fully rule-based and explainable, with the **top contributing factor** shown;
   - no ML.
2. **Adaptive voice warnings** (`warnings.ts`):
   - replace the minor project's fixed beep with **spoken messages chosen by type, severity, persistence and repetition**;
   - include cooldowns so they don't nag.

### 4.2 Tasks (in order — one at a time)

| # | Task | Files | Status |
|---|---|---|---|
| 4.1 | Phase 4 config (risk points, level limits, rules, warning cooldowns) + `DriverSignals` fields | `config.ts`, `signals.ts` | ✅ |
| 4.2 | Risk engine: severities → points → context rules → level + hysteresis + top factor | `src/core/riskEngine.ts` | ✅ |
| 4.3 | Warning manager: choose message, priority, cooldown, escalation; speak (SpeechSynthesis) + tone; fallback to tone + banner text | `src/core/warnings.ts`, `src/core/beep.ts` (reuse) | ✅ (hearing the voice: user test) |
| 4.4 | Live screen: risk ring (score + level + top factor + per-factor breakdown), alert banner with the last warning; remove the Phase 1 placeholder beep loop | `LiveMonitor.tsx`, `components/RiskRing.tsx`, `components/AlertBanner.tsx` | ✅ (hearing the voice: user test) |
| 4.5 | Settings: voice warnings on/off + "Test warnings" button | `settings.ts`, `Settings.tsx`, `warnings.ts`, `LiveMonitor.tsx` | ✅ (hearing the voice: user test) |
| 4.6 | Test (scratch scenario tests + browser fake-camera demo + user live test); update docs | `docs/*` | ✅ |

### 4.3 Risk engine design *(approved 2026-10-04)*

**Step 1 — Severity of each factor (0 to 1), from `DriverSignals`:**
| Factor | Severity sᵢ | Becomes 1.0 when |
|---|---|---|
| Drowsiness | max(eyes-closed seconds ÷ 2, PERCLOS ÷ 30 %) | eyes closed 2 s, or PERCLOS 30 % |
| Yawning | yawns in last 10 min ÷ 3 | 3 yawns in 10 min |
| Distraction | off-road seconds ÷ 3, +0.2 if ≥ 3 distraction events in the last 5 min | looking away 3 s |
| Phone | 1 if possible phone use; 0.3 if a phone is only visible | phone-use event active |
| Overspeed | 0.5 + 0.5 × (speed − limit − 5) ÷ (20 % of limit), only while overspeeding | 20 % above limit + 5 |

**Step 2 — Points (proposed):** each factor has a **maximum number of risk points**, and the score = sum of `points × severity`, capped at 100.
| Factor | Max points | Why this order |
|---|---|---|
| Drowsiness | **60** | Eyes closed = no control of the car at all, the most severe |
| Phone use | **50** | Eyes, hands and mind all off driving |
| Overspeed | **50** | Higher speed = less reaction time and harder crashes |
| Distraction | **40** | Eyes off the road; looking away > 2 s greatly increases crash risk |
| Yawning | **20** | An early warning sign, not immediately dangerous |

**Step 3 — Context rules (multimodal, explainable):**
- **No double counting:** while a phone-use event is active, the distraction points are not added, because the phone *is* the reason for looking away.
- **Speed context:**
  - vehicle stopped (known speed < 5 km/h) → phone and distraction points × 0.3, since checking a phone at a red light is less dangerous;
  - speed > 60 km/h → phone and distraction × 1.2;
  - unknown speed (no GPS fix) → no change (treated as moving, the safe choice). *(GPS removed 07 Oct: the slider always gives a speed, starting at 0 km/h.)*
- **Combination rule:** ≥ 2 factors with severity ≥ 0.7 at the same time → at least **CRITICAL**.

**Step 4 — Level:**
- LOW < 25 ≤ MEDIUM < 50 ≤ HIGH < 75 ≤ CRITICAL.
- **Hysteresis:** a higher level must hold 1 s before it shows, and a lower level 3 s, so the level doesn't flicker.

**Step 5 — Explanation:** top factor = the factor with the most points right now, and every factor's points are shown.

**Expected results (to be checked by tests):**
| Situation | Points | Level |
|---|---|---|
| Normal driving | 0 | LOW |
| 3 yawns in 10 min | 20 | LOW (+ mild "stay alert") |
| Eyes closed 1 s | 30 | MEDIUM |
| Eyes closed ≥ 2 s | 60 | HIGH |
| Looking away 3 s | 40 | MEDIUM |
| Phone use at 50 km/h | 50 | HIGH |
| Phone use while stopped | 15 | LOW |
| Overspeed just above limit + 5 | 25 | MEDIUM |
| Overspeed 20 %+ above | 50 | HIGH |
| Drowsy + overspeed | 85+ | CRITICAL |
| Phone use + overspeed | 75+ | CRITICAL |
| Looking away 3 s + overspeed | 75 | CRITICAL *(corrected in Task 4.2: the first table said 65/HIGH, but it forgot the ×1.2 high-speed rule; overspeeding with a 60 limit is always > 60 km/h, so 40×1.2 + 27 = 75)* |

#### 4.3.1 Change from the approved plan — ✅ approved by the user on 2026-10-04 ("max points per factor")
- The plan used **normalised weights**: `R = 100 × Σ wᵢsᵢ / Σ wᵢ`, with w = 0.30 / 0.25 / 0.20 / 0.15 / 0.10.
- **Problem:** a single serious hazard then cannot pass its own weight share. Eyes closed 2 s → only 30 (MEDIUM); phone use → 25 (MEDIUM). Extra floor rules would be needed for every factor, and the score would no longer explain the level.
- **Proposal:** **maximum points per factor** (above). It is equally simple and transparent, but one serious hazard alone can reach HIGH and combinations reach CRITICAL naturally. The relative order of importance is the same as the plan.

### 4.4 Adaptive warnings design *(planned)*
| Trigger (from signals / risk) | Message | Sound |
|---|---|---|
| Mild fatigue: ≥ 2 yawns in 10 min or PERCLOS ≥ 15 % | "Please stay alert." | Voice |
| Prolonged eye closure (drowsy) | "Warning. You appear drowsy." | Tone + voice |
| Distraction ≥ 2 s | "Please keep your eyes on the road." | Voice |
| Possible phone use | "Please avoid using your phone while driving." | Voice |
| Overspeed | "You are exceeding the speed limit." | Voice |
| Risk level CRITICAL (multiple hazards) | "High risk detected. Please slow down and stay alert." | Loud tone + voice |

- **Priority:** CRITICAL > drowsy > phone > distraction > overspeed > mild. Only one message at a time; a higher-priority message may interrupt a lower one.
- **Cooldown:** the same message type is not repeated within **20 s** (CRITICAL: **8 s**), so the system doesn't nag.
- **Escalation:** if the same type triggers again within **5 min**, the stronger wording is used (e.g. "Warning again. You appear drowsy. Please take a break.") plus a tone.
- **Persistence:** warnings come from events that already require persistence (1.5–3 s), so a short glance never speaks.
- **Red light rule (added 2026-10-04, user decision):** when the known speed is < 5 km/h, the "eyes on the road" and "phone" warnings are not spoken. Unknown speed counts as moving.
- **Fallback:** if speech isn't available or is turned off → tone + on-screen alert banner text.
- Every warning is stored in `DriverSignals.lastWarning`, so the Phase 5 logger can record it.

### 4.5 Done-when test
- [x] Each scenario in the table above gives the expected level (scratch tests + live).
- [x] Each trigger speaks the right message once, and does not repeat within the cooldown.
- [x] Repeating the same problem within 5 min → the stronger message.
- [x] Two hazards at once (e.g. eyes closed + slider over the limit) → CRITICAL + the high-risk message.
- [x] The risk ring shows score, level and top factor; the alert banner shows the last warning.
- [x] Voice off in Settings → tone + banner only.
- [x] Phases 1–3 still work.

### 4.6 Fallbacks
- Context rules buggy → points sum + level thresholds only.
- No speech on a device → tone + banner text.

### 4.7 Work log
- **Decision (2026-10-04):** the user approved **max points per factor** (4.3.1). It is also in the progress.md decisions log.
- **Task 4.1 ✅:**
  - **`config.ts`** has new Phase 4 sections. All values are as in 4.3 / 4.4:
    - **Points:** `RISK_POINTS {drowsy 60, phone 50, overspeed 50, distraction 40, yawn 20}`.
    - **Full-severity points:** `DROWSY_FULL_CLOSURE_SECONDS 2`, `DROWSY_FULL_PERCLOS 30`, `YAWN_FULL_PER_10MIN 3`, `DISTRACTION_FULL_SECONDS 3`, `OVERSPEED_FULL_PERCENT 20`.
    - **Repeated distraction:** `REPEATED_DISTRACTION_COUNT 3` within `_MINUTES 5` → `_BONUS 0.2`; `PHONE_VISIBLE_SEVERITY 0.3`.
    - **Speed context:** `STOPPED_SPEED_KMH 5` ×`STOPPED_FACTOR 0.3`; `HIGH_SPEED_KMH 60` ×`HIGH_SPEED_FACTOR 1.2`.
    - **Combination:** `COMBINATION_MIN_FACTORS 2` at `COMBINATION_SEVERITY 0.7`.
    - **Levels:** `RISK_MEDIUM_FROM 25`, `RISK_HIGH_FROM 50`, `RISK_CRITICAL_FROM 75`; hysteresis `RISK_RAISE_HOLD_SECONDS 1`, `RISK_LOWER_HOLD_SECONDS 3`.
    - **Warnings:** `WARNING_COOLDOWN_SECONDS 20`, `CRITICAL_WARNING_COOLDOWN_SECONDS 8`, `ESCALATION_WINDOW_MINUTES 5`, `MILD_FATIGUE_YAWNS_PER_10MIN 2` (was `MILD_FATIGUE_YAWN_SEVERITY 0.67`; replaced in Task 4.3, see the work log), `MILD_FATIGUE_PERCLOS 15`.
  - **`signals.ts`:**
    - New types `RiskLevel`, `RiskFactor`, `WarningType`, `Warning {type, message, escalated, time}`.
    - New fields `riskScore, riskLevel, topFactor, riskPoints (per factor), lastWarning, warningsGiven`, with defaults (LOW, 0 points, no warning).
  - **Verified:** build + lint are clean. No UI change.
- **Task 4.2 ✅ (`core/riskEngine.ts`):**
  - **`computeSeverities(signals, recentDistractions)`** → 0–1 per factor, as in the 4.3 table:
    - drowsy = max(closed/2 s, PERCLOS/30);
    - yawn = per10min/3;
    - distraction = offRoad/3 s, +0.2 only *while* looking away if ≥ 3 events in 5 min;
    - phone = 1 for use / 0.3 if only visible;
    - overspeed = 0.5 + 0.5·clamp(excess ÷ 20 % of limit), only while `isOverspeed`.
  - **`computeRisk(signals, recentDistractions)`** — pure, no memory:
    1. points = `RISK_POINTS[f] × severity`;
    2. phone use → distraction points 0 (no double counting);
    3. if the speed is known: < 5 km/h → phone and distraction × 0.3; > 60 km/h → × 1.2;
    4. score = sum, capped at 100;
    5. **combination rule:** ≥ 2 factors whose points/max ≥ 0.7 (measured *after* the context rules) → score at least 75;
    6. top factor = max points (null if none).
    - Returns `{ score, level, points, topFactor, combinationRule }`.
  - **`createRiskEngine().update(signals, now)`** adds memory:
    - records a timestamp each time `distractionEvents` increases, keeping only the last 5 min;
    - **hysteresis:** a candidate level must persist 1 s (up) or 3 s (down) before `shownLevel` changes.
    - Returns `RiskResult + shownLevel`.
  - **Verified (scratch tests, 26/26):**
    - **All 12 rows** of the 4.3 expected-results table: 0 LOW, 20 LOW, 30 MEDIUM, 60 HIGH, 40 MEDIUM, phone 50 HIGH, phone stopped 15 LOW, overspeed start 25 MEDIUM, 80 km/h 50 HIGH, drowsy+overspeed 95 CRITICAL, phone+overspeed 95 CRITICAL, looking away+overspeed 75 CRITICAL.
    - Extras:
      - phone only visible → 15 LOW;
      - looking away at 90 km/h → 48;
      - GPS unknown → no speed factor (40) *(GPS removed 07 Oct)*;
      - combination rule: drowsy 0.75 + distraction 0.8 → CRITICAL;
      - repeated-distraction bonus → 21.3 pts;
      - everything at once → capped at 100.
    - Hysteresis: waits 1 s to go up; doesn't drop within 3 s; no flicker when going back up; drops after 3 s.
    - The engine counts 3 recent distraction events, and forgets them after 5 min.
    - Build + lint are clean.
  - **Two first-run mismatches were in my expected table, not the code:**
    1. I tested "just above limit" at 66 instead of 65.01 (27 vs 25, same level).
    2. "Looking away + overspeed" was listed as 65/HIGH but forgot the approved ×1.2 (> 60 km/h) rule → 75/CRITICAL. The table above is corrected.
- **Task 4.3 ✅ (`core/warnings.ts`):**
  - **`activeWarningTypes(signals, shownLevel)`** → active types in priority order `critical > drowsy > phone > distraction > overspeed > mild`:
    - critical = shown level CRITICAL; drowsy = face + eyeState drowsy; phone = isPhoneUse;
    - distraction = offRoad ≥ `DISTRACTION_SECONDS`; overspeed = isOverspeed;
    - mild = yawnsPer10Min ≥ `MILD_FATIGUE_YAWNS_PER_10MIN` or PERCLOS ≥ `MILD_FATIGUE_PERCLOS`.
  - **`createWarningManager().update(signals, shownLevel, now)` → `Warning | null`** — pure logic:
    - takes the **top** active type;
    - if it is in its cooldown (20 s, or 8 s for critical) → **null**, with no fall-through to lower types (anti-nagging);
    - **escalated** = the same type was said within `ESCALATION_WINDOW_MINUTES`.
    - `MESSAGES` holds normal + escalated wording for all 6 types; the normal wording is exactly as in 4.4.
  - **`announce(warning, voiceEnabled)`** — output:
    - critical → two 1200 Hz beeps *(removed in Final Fix A, 2026-11-19: replaced by the continuous alarm in `beep.ts`)*;
    - urgent (drowsy/escalated), or voice off → a 1000 Hz beep;
    - voice on + available → `speechSynthesis.cancel()` then speak (rate 1.05).
    - **The banner text is shown by the Live page from `lastWarning` (Task 4.4).**
  - `speechAvailable()` helper.
  - **Bug found by the tests and fixed:**
    - Config had `MILD_FATIGUE_YAWN_SEVERITY: 0.67`, meant to be "2 yawns in 10 min". But 2 ÷ 3 = 0.6667 < 0.67, so 2 yawns never triggered the mild warning.
    - Replaced by **`MILD_FATIGUE_YAWNS_PER_10MIN: 2`**, compared directly with `yawnsPer10Min`. Clearer, and no rounding problem. The docs config list and the 4.4 table are updated.
  - **Verified:**
    - Scratch tests **17/17**:
      - all 6 triggers give the exact normal message (2 for mild: yawns and PERCLOS);
      - nothing wrong / a 1 s glance → silent; 1 yawn → silent;
      - phone + overspeed → phone first;
      - drowsy held for 45 s → spoken at **0, 20, 40 s**, with the 2nd and 3rd **escalated** ("Warning again… take a break");
      - critical every **8 s** (0, 8, 16);
      - drowsy cooling down + mild active → silent (no fall-through);
      - overspeed cooling down + phone use starts → the phone message speaks;
      - the same problem after 6 min → normal wording again.
    - Browser preview: `speechAvailable() = true`; `announce(drowsy, voice on)` → `speechSynthesis.speak` received "Warning. You appear drowsy."; `announce(…, voice off)` → no new speech; no errors.
    - Build + lint are clean.
  - **Not verified:** actually *hearing* the voice. The preview reported 0 installed voices at that moment (Chrome loads voices asynchronously); real Chrome/Android should have system voices. User test in 4.6.
- **Task 4.4 ✅ (Live screen for Phase 4):**
  - **`components/RiskRing.tsx`:**
    - SVG ring: the arc length is ∝ score, with level colours LOW green / MEDIUM amber / HIGH orange / CRITICAL red; the score number is in the middle; `aria-label` "Risk LEVEL, score N".
    - Shows the level text, "Main risk: …", and a 5-row points breakdown (bar = points ÷ that factor's max, plus the number).
    - `FACTOR_LABELS` is kept local, because exporting it from a component file triggered the oxlint `only-export-components` warning.
  - **`components/AlertBanner.tsx`:** `role="alert"`; red with a warning icon for urgent warnings (critical/drowsy/escalated), amber with a speaker icon otherwise. Shows `warning.message`.
  - **`pages/LiveMonitor.tsx`:**
    - Steps 8–9 added after all signals are written:
      - `riskEngine.update(current, now)` → `riskScore`, `riskLevel` (= shownLevel after hysteresis), `topFactor`, `riskPoints`;
      - `warningManager.update(current, shownLevel, now)` → if there is a warning: `announce(warning, true)`, `lastWarning`, `warningsGiven++`, and a `banner` state that is cleared after `BANNER_SECONDS = 6`.
    - **The Phase 1 placeholder beep loop (`BEEP_EVERY_MS`, `playBeep` import) is removed.**
    - On page exit: `clearTimeout(bannerTimer)` and `speechSynthesis.cancel()`.
    - Right column order: calibration banner → alert banner → risk ring → status chip → demo controls → tiles.
    - The voice is hard-coded **on** until Task 4.5.
  - **Verified (browser preview, fake camera + speech calls recorded, simulation + demo mode):**
    - **Env note:** at first nothing updated because the hidden preview pane fired **0 `requestAnimationFrame` callbacks in 3 s**. That's an environment issue, not an app bug. `tabs_select` brought it forward and the loop then ran at 13 FPS.
    1. **No face (= away), speed 0:**
       - spoke "Please keep your eyes on the road."; banner shown; status DISTRACTED!;
       - **score 12 LOW** (40 × 0.3, stopped rule), main risk "Looking away";
       - the same warning repeated after 20 s with the **escalated** wording "Eyes on the road. You keep looking away."
    2. **Slider 80 km/h (limit 60) + still away:**
       - 48 (×1.2) → MEDIUM after 1 s → +overspeed 50 after 3 s → **98 → CRITICAL** after the 1 s hold;
       - main risk Overspeed; spoke "High risk detected. Please slow down and stay alert."
    3. **+ Simulate phone:**
       - points **phone 60 (50×1.2), overspeed 50, looking away 0** (no double counting) → **100 CRITICAL** (capped);
       - main risk Phone use; status PHONE!;
       - critical repeated **8 s** later with the escalated wording "Danger. High risk again…"; the red urgent banner is shown.
    - Build + lint are clean. Test settings were removed and the page reloaded.
  - **Observations for the user (not changed):**
    1. **Warnings while stopped → fixed (the user decided "at red light no warning", 2026-10-04):**
       - In `activeWarningTypes()`, `stopped = speedKmh !== null && speedKmh < STOPPED_SPEED_KMH`, and `phone` / `distraction` are only active if `!stopped`.
       - Unknown speed (no GPS fix) counts as moving (safe side). Drowsy, overspeed, critical and mild are unchanged. *(GPS removed 07 Oct: the slider always gives a speed.)*
       - **Verified:** 6 new scratch checks pass (23/23 total):
         - 0 km/h + looking away → silent; 0 km/h + phone → silent; 4 km/h + phone → silent;
         - 30 km/h + looking away → warned; speed unknown + looking away → warned;
         - 0 km/h + drowsy → warned.
         - Build + lint are clean.
       - **Demo note:** with the Simulation source, the slider starts at 0 km/h = stopped. To demo the looking-away or phone warnings, move the slider above 5 km/h first.
    2. **Phone layout:** the risk ring is below the camera, so the driver must scroll to see it. Candidate for Phase 6 polish (e.g. a compact risk bar overlaid on the video).
- **Task 4.5 ✅ (voice setting + test):**
  - **`settings.ts`:** new `voiceEnabled: boolean` (default **true**), validated in `loadSettings` like the others. Older saved settings without this field fall back to true (checked).
  - **`warnings.ts`:** new `playTestWarnings(voiceEnabled, onMessage)`:
    - schedules all 6 types in priority order, `GAP_MS = 4000` apart, each through the real `announce()`;
    - reports the current text (null at the end);
    - returns `stop()` (clears timers + `speechSynthesis.cancel()`).
  - **`Settings.tsx`:** new "Voice warnings" card:
    - checkbox; the hint says "tone + text only" when off, or warns if the browser can't speak;
    - a **Test warnings / Stop test** button (`stopTest` ref) showing "▶ message";
    - the test stops when leaving the page.
  - **`LiveMonitor.tsx`:** `announce(warning, settings.voiceEnabled)` (was hard-coded `true`).
  - **Verified (browser preview, speech calls recorded):**
    - Old saved settings (no `voiceEnabled`) → the checkbox shows on.
    - Test warnings → spoke all 6 in order, about 4 s apart: critical, drowsy, phone, distraction, overspeed, mild. The on-screen "▶" text followed, and the button reset at the end.
    - Voice switched off → saved `voiceEnabled: false`; test → **nothing spoken** (tone + text only); **Stop test** after 5 s → button reset, no more messages.
    - Layout screenshot OK. Build + lint are clean. Test settings were removed afterwards.
  - **Requires user test:** hearing the voice and tone on the laptop (Chrome/Edge) and the Android phone.

### 4.8 Viva notes
Phase 4 viva notes go in [VIVA_NOTES.md](VIVA_NOTES.md) → "Phase 4".

## Deployment (Vercel) — prepared 2026-10-04, after Phase 4 Task 4.5

**The user uploads to GitHub and deploys on Vercel themselves.** No git or deploy commands are run by Claude (the user's rule).

**Files added/changed for deployment:**
- `app/vercel.json`: rewrite `/((?!models/|assets/).*)` → `/index.html`, so direct links and refreshes of `/live`, `/settings`, `/report`, `/history` don't 404. Model and code files are still served as real files (checked with a regex test).
- Root `.gitignore`: ignores `node_modules/`, `dist/`, **`tools/`** (1 GB Python venv + `yolo11n.pt`; the app only needs `app/public/models/yolo11n.onnx`), `.claude/`, editor folders, logs.
- `app/package.json`: `"engines": { "node": "^20.19.0 || >=22.12.0" }` (the same range Vite 8 requires), so Vercel can't use an older Node.
- Root `README.md` (project overview, only built features, run/deploy steps, YOLO AGPL-3.0 note) and `app/README.md` (replaces the Vite template text).

**Vercel settings:** Import the GitHub repo → **Root Directory = `app`** → framework Vite (auto) → build `npm run build` → output `dist`. No environment variables are needed.

**Checks done (static, no server started — the user declined the local preview server):**
1. Node requirement found (Vite `^20.19.0 || >=22.12.0`) → `engines` added.
2. The `vercel.json` rewrite sends `/`, `/live`, `/settings`, `/report`, `/history` to index.html, and leaves `/models/...` and `/assets/...` as files.
3. **Case-sensitive imports:** all 61 relative imports in `src` match the real file names exactly (Vercel builds on Linux).
4. All model URLs used in the code exist in `public/models` with exact case.
5. **Upload simulation** (copy of only non-ignored files): 58 files, 51 MB; largest 13.6 MB (ORT wasm); **0 files over GitHub's 100 MB limit** (also under the 25 MB browser-upload limit).
6. **Clean `npm ci` + `npm run build`** on that copy (as Vercel does) → ✓ built; `dist/` contains index.html, assets, models (face_landmarker.task, yolo11n.onnx, wasm/, ort/).

**Known, acceptable:**
- **First visit downloads ~40–50 MB** (models + runtimes); later visits use the browser cache.
- Vite also bundles an unused second copy of the ORT `.wasm` into `dist/assets` (+14 MB). **Fixed in Phase 6 Task 6.3** (a build step in `vite.config.ts` removes it).
- The build prints a "chunk > 500 kB" size warning (JS is 168 kB gzipped). Not an error.
- A deployed HTTPS URL removes the self-signed certificate warning, so camera and GPS work directly on phones. *(GPS removed 07 Oct; now this applies to the camera only.)*

**Not verified (user):** the actual Vercel deployment and opening the live URL on laptop + phone.

## Phase 5 — Trip Logging, Report & History

**Status:** ✅ Done (2026-10-06). The user tested it live and reported that everything works.

### 5.1 Goal
- A **Start Trip / End Trip** button on the Live page.
- During a trip, a **logger** records the signals (time series) and every **event** (start, end, duration, speed).
- At the end, a **Trip Report** shows the statistics, a **safety score** and the **most significant risk factor**, with charts.
- Trips are saved in **History** (localStorage), and can be **exported as CSV / JSON**, the dataset for future research.

### 5.2 Tasks (in order — one at a time)

| # | Task | Files | Status |
|---|---|---|---|
| 5.1 | Phase 5 config + trip data types | `config.ts`, `src/core/trip.ts` (types) | ✅ |
| 5.2 | Trip logger: samples + event detection (start/end/duration) | `src/core/logger.ts` (+ PERCLOS fix in `ear.ts`, `config.ts`) | ✅ |
| 5.3 | Trip statistics: summary, attention score, safety score, most significant risk factor | `src/core/tripStats.ts` | ✅ |
| 5.4 | Trip storage (localStorage history, size limit) + CSV/JSON export | `src/core/tripStore.ts` | ✅ (download tested in 5.6) |
| 5.5 | Live page: Start / End Trip (reset counters + calibrate at start; save + open report at end) | `LiveMonitor.tsx`, `App.tsx` (route) | ✅ (real camera: user test) |
| 5.6 | Trip Report page: stat cards + charts (Recharts) + export buttons | `pages/TripReport.tsx`, `components/TripCharts.tsx`, `core/format.ts` | ✅ |
| 5.7 | History page: list of trips → open report, delete | `pages/History.tsx` | ✅ |
| 5.8 | Test (scratch + browser fake-camera trip + user live trip); update docs + User Guide | `docs/*` | ✅ |

### 5.3 Key technical decisions *(planned)*

**a) What is recorded**
- **Samples (time series)**, once per `LOG_INTERVAL_MS`: time (s since start), EAR, MAR, eyes-closed s, PERCLOS, yawning, yaw, pitch, attention, phone visible, phone use, speed, overspeed, risk score, risk level, top factor.
- **Events** (exact times, detected from the signals): `eye_closure`, `drowsiness`, `yawn`, `distraction`, `phone_use`, `overspeed`, and `warning` (with its message). Each has start time, end time / duration, speed at start, and the maximum risk score during it.
- **Trip**: id, start/end date, settings used (speed limit, speed source), the calibration result, samples, events, summary. *(Speed source removed 07 Oct; older saved trips may still contain it, and it is ignored.)*

**b) Event definitions (so every report number is clear)**
| Report line | Counted when |
|---|---|
| Eye-closure events | Eyes closed continuously ≥ 1.5 s (the Phase 1 rule) |
| Drowsiness events | PERCLOS rises to ≥ 15 % (sustained fatigue episode; counted again only after it drops below) |
| Yawning events | A yawn (mouth open ≥ 1.5 s) |
| Distraction events | Looking away ≥ 2 s |
| Phone-related events | Possible phone use (phone + looking away ≥ 1.5 s) |
| Overspeed events | Above limit + 5 km/h for ≥ 3 s (and its duration) |

**c) Trip summary (`tripStats.ts`)**
- Duration, distance, average speed, maximum speed, total overspeed time.
- The 6 event counts above, plus the warnings given.
- **Attention score** = % of trip time looking at the road (the Phase 2 attention monitor, reset at trip start).
- **Time at each risk level** (LOW / MEDIUM / HIGH / CRITICAL, in % of trip time), and the **average risk score**.
- **Most significant risk factor** = the factor with the largest **accumulated risk points over time** (Σ points × seconds). This is the factor that added the most risk during the whole trip; none if the trip had no risk.
- **Safety score (0–100)** — see 5.3.1.

**d) Storage and export (`tripStore.ts`)**
- localStorage key `drivesafe-trips` (approved stack, no database).
- localStorage holds only ~5 MB, so: keep the **last 10 trips**; if saving fails because storage is full, the oldest trips are dropped automatically.
- Export from the report: **CSV** = samples (one row per sample, opens in Excel); **JSON** = the whole trip (summary + events + samples).

**e) Trip lifecycle (Live page)**
- **Start Trip:** reset all counters/monitors, start a 3 s calibration, start the logger.
- **End Trip:** stop the logger → compute the summary → save to History → open the Trip Report.
- Leaving the Live page during a trip also ends and saves it, so data isn't lost.
- Without starting a trip, the Live page works as before (monitoring only, nothing saved).

#### 5.3.1 Decisions that change the original plan — ✅ both approved by the user on 2026-10-06
1. **Logging rate: 1 sample per second** (plan said "about 5 per second").
   - Why: localStorage holds about 5 MB. At 5 Hz a 1-hour trip is about 4–5 MB, so it could not be saved. At 1 Hz it is about 0.9 MB.
   - Events still have **exact times** (detected every frame), so nothing important is lost.
2. **Safety score uses event counts, not "events per hour".**
   - Why: the plan's "events per hour" explodes on short trips (one event in a 3-minute demo = 20 per hour → score 0).
   - Proposed formula: **Safety = 100 − average risk score − event penalties**, clamped 0–100.
   - Penalties per event: eye-closure 8, phone use 8, drowsiness 6, overspeed 5, distraction 4, yawn 2. All in `config.ts`.
   - Example: a 10-minute trip, average risk 8, 1 eye-closure + 2 distractions → 100 − 8 − (8 + 8) = **76**.

### 5.4 Done-when test
- [x] Start Trip → counters reset, calibration runs, "Trip running mm:ss" shown.
- [x] Act out events during a 2–3 minute trip → End Trip → the report's counts match what was acted out.
- [x] Report shows duration, distance, average/max speed, all event counts, attention score, safety score, most significant risk factor, and charts.
- [x] CSV opens in Excel (one row per second); JSON downloads.
- [x] The trip appears in History after a page refresh; opening it shows the same report; delete works.
- [x] Phases 1–4 still work (with and without a trip running).

### 5.5 Fallbacks
- Charts cause trouble → stat cards only.
- Storage full / blocked → the report is still shown for the current trip, and the export still works (not saved to History).
- CSV problems → JSON only.

### 5.6 Work log
- **Decisions (2026-10-06):** the user approved **1 sample/s** and **Safety = 100 − average risk − event penalties** (5.3.1). Both are also in the progress.md decisions log.
- **No git:** the user asked again not to commit or push anything. The project folder is now a git repository (the user set it up), but Claude only ever runs read-only `git status`.
- **Task 5.1 ✅:**
  - **`config.ts`** has a new Phase 5 section:
    - `LOG_INTERVAL_MS: 1000`, `DROWSINESS_EVENT_PERCLOS: 15`;
    - `SAFETY_PENALTIES { eye_closure 8, phone_use 8, drowsiness 6, overspeed 5, distraction 4, yawn 2 }` (keys = event type names);
    - `MAX_SAVED_TRIPS: 10`.
  - **New `src/core/trip.ts`** (types only):
    - `CountedEventType` (6 report event types) + `'warning'` = `TripEventType`; `COUNTED_EVENT_TYPES` list;
    - `TripEvent {type, start, end|null, duration, speedKmh, maxRisk, message?}` (times in s since trip start);
    - `TripSample` (the 1/s time-series row: t, ear, mar, closedSeconds, perclos, yawning, yaw, pitch, attention, phoneVisible, phoneUse, speedKmh, overspeed, riskScore, riskLevel, topFactor);
    - `TripTotals`, collected every frame by the logger: duration, distance, avg/max speed, total overspeed s, attention score, warnings, **riskPointSeconds per factor**, **levelSeconds per level**, riskScoreSeconds;
    - `TripSummary`, computed for the report: counts, averageRisk, levelPercent, mostSignificantFactor, eventPenalty, safetyScore, etc.;
    - `Trip {id, startedAt, endedAt, settings, calibration, samples, events, totals, summary}`.
  - **Design note:** risk totals (points × seconds, time at each level) are summed **every frame** by the logger, not from the 1/s samples, so the most significant factor and the average risk are exact.
  - **Verified:** `tsc --noEmit`, build and lint are clean. No UI change.
- **Task 5.2 ✅ (`core/logger.ts`):**
  - `createTripLogger(firstSignals, startMs)` returns `{ update(signals, now), finish(lastSignals, now) → { samples, events, totals } }`. It only reads `DriverSignals`.
  - **Events:** a `DETECTORS` table per type gives `{counter, active, lasted}`:
    - eye_closure ← `eyeClosureEvents` / drowsy / `closedSeconds`
    - yawn ← `yawnCount` / `isYawning` / `lastYawnSeconds`
    - distraction ← `distractionEvents` / `offRoadSeconds > 0` / `offRoadSeconds`
    - phone_use ← `phoneUseEvents` / `isPhoneUse` / `phoneUseSeconds`
    - overspeed ← `overspeedEvents` / `isOverspeed` / `overspeedSeconds`
    - When a counter goes up, an event opens with **start = now − lasted** (true start time). It closes when `active` becomes false.
    - **drowsiness** is detected by the logger: PERCLOS crosses up through `DROWSINESS_EVENT_PERCLOS`; closes when it drops below.
    - **warning** events: whenever `lastWarning.time` changes, with the message.
    - Each event records the speed at start and the max risk while open. Events still open at `finish` keep `end: null` + their duration so far.
    - **No double counting:** a distraction is *not* opened while a phone_use event is open (the same rule as the risk engine), so penalties aren't doubled.
  - **Counters/distance/overspeed/warnings are measured relative to the values at trip start**, so the logger is correct even if the monitors were not reset.
  - **Totals (every frame, gaps > 2 s skipped):** levelSeconds, riskScoreSeconds, riskPointSeconds per factor, focused seconds → attentionScore, maxSpeed; avgSpeed = distance / duration.
  - **Samples:** every `LOG_INTERVAL_MS`, rounded (EAR/MAR 3 dp, angles/speed/PERCLOS 1 dp) to keep storage small.
  - **Verified — headless end-to-end trip** (the *real* eye/yawn/attention/phone/speed/risk/warning monitors fed scripted numbers at 30 FPS for 60 s, then the logger):
    - Events exact: eye closure 5→8 s; look left 10→14 s; yawn 16→19 s; phone + looking down 20→25 s = **1 phone_use and no extra distraction**; overspeed 30→40 s (speed 80 at start).
    - Warnings recorded with messages. 61 samples.
    - Totals: duration 60 s; **distance 0.778 km** (expected 0.778); max 80; overspeed 10 s; **attention 85 %** (9 s away of 60); level seconds sum to 60 s; warningsGiven = number of warning events. **15/15 pass.**
    - Separate checks: PERCLOS 18 % then 22 % → **2 drowsiness episodes** with exact start/end; a trip ending mid-overspeed → `end: null`, duration kept.
    - Build + lint are clean.
  - **🐞 Bug found by this test and fixed (it existed since Phase 1): PERCLOS at the start of monitoring.**
    - **Cause:** PERCLOS = % closed over the last 60 s, but at the start there are only a few seconds of data. One 3 s eye closure gave 15 % at t = 5.9 s → a false "drowsiness" episode, an early "Please stay alert", and inflated drowsy risk points (it even pushed the risk to a false CRITICAL).
    - **Fix (minimal):** new `CONFIG.PERCLOS_MIN_SECONDS = 30`. `perclosPercent()` in `ear.ts` returns 0 until the stored samples cover ≥ 30 s. Prolonged eye closure detection is unchanged.
    - **After the fix:** no false episode; 4 sensible warnings instead of 7; drowsy point-seconds 1319 → 535.
    - **Phase 1 EAR tests re-run: 8/8 pass**, plus 3 new checks (8 s of data → PERCLOS 0 but drowsy still detected; 33 s → 18.2 %).
    - **Visible change:** the PERCLOS tile shows 0 % for the first 30 s (User Guide updated).
- **Task 5.3 ✅ (`core/tripStats.ts`):**
  - `summarizeTrip({ events, totals }) → TripSummary`, a pure function:
    1. **counts** per `COUNTED_EVENT_TYPES` (warning events excluded; open events count);
    2. **averageRisk** = `riskScoreSeconds / Σ levelSeconds` (time-weighted);
    3. **levelPercent** = level seconds / total × 100 (1 dp);
    4. **mostSignificantFactor** = argmax `riskPointSeconds` (null if all 0);
    5. **eventPenalty** = Σ `SAFETY_PENALTIES[type] × count`;
    6. **safetyScore** = round(clamp(100 − averageRisk − eventPenalty, 0, 100)).
    - Other fields are copied from the totals. No division by zero for empty trips.
  - **Verified (scratch tests, 10/10, hand-calculated):**
    - A) docs example: average risk 8 + eye closure + 2 distractions → penalty 16, **safety 76**; warning events not counted; top = distraction (1500 > 1200 point-s);
    - B) perfect trip → 100, no top factor, LOW 100 %;
    - C) one of each event → penalty 33, safety 67;
    - D) average 60 + 10 phone uses → **clamped 0**;
    - E) level seconds 300/150/120/30 → 50/25/20/5 %, average risk 27.8;
    - F) an open event counts;
    - G) empty trip → 100, average 0, no NaN.
  - **The Task 5.2 end-to-end 60 s trip summarised:** counts eye 1 / yawn 1 / distraction 1 / phone 1 / overspeed 1 / drowsiness 0; penalty 27; average risk 24.7; levels LOW 56.5 / MEDIUM 13.8 / HIGH 29.7 / CRITICAL 0 %; attention 85 %; **safety 48**; most significant = **drowsy**.
  - Build + lint are clean.
- **Task 5.4 ✅ (`core/tripStore.ts`):**
  - **Storage:** localStorage key **`drivesafe-trips`**, a JSON array, newest first.
    - `createTripId()` = time in base36 + 4 random characters.
    - `loadTrips()` returns `[]` for broken JSON or blocked storage; `getTrip(id)`; `deleteTrip(id)`.
    - **`saveTrip(trip) → boolean`:** puts the trip first, removes any older copy with the same id, keeps `MAX_SAVED_TRIPS`. On a `setItem` error (storage full) it **drops the oldest trip and retries**; returns **false** if even the new trip alone doesn't fit (the caller still shows the report and allows export).
  - **Export:**
    - `tripToCsv()`: header + one row per sample, 16 columns `t, ear, mar, closedSeconds, perclos, yawning, yaw, pitch, attention, phoneVisible, phoneUse, speedKmh, overspeed, riskScore, riskLevel, topFactor`; null → empty cell; quotes only when needed.
    - `tripToJson()` (pretty-printed, the whole trip).
    - `tripFileName(trip, 'csv' | 'json')` → `drivesafe-trip-YYYY-MM-DD-HHMM.ext` (local time).
    - `downloadFile(name, content, mime)` = Blob + temporary `<a download>`.
  - **Verified (scratch tests with a fake localStorage that has a size limit, 13/13):**
    - empty → []; 3 saves newest first; getTrip; delete;
    - 12 saves → keeps 10 (t11…t2);
    - **storage full → saved by dropping the oldest** (kept: big, t11, t10, t9);
    - a trip too big alone → `false`, History intact;
    - broken JSON → [];
    - CSV header + rows with 16 columns, nulls empty; JSON round-trip; file name `drivesafe-trip-2026-10-06-1430.csv`; 1000 unique ids.
    - **A 1-hour trip (3600 samples) = 0.88 MB of JSON**, confirming the 1 sample/s decision.
    - Build + lint are clean.
  - **Not verified yet:** `downloadFile` in a real browser (Task 5.6 export buttons).
- **Task 5.5 ✅ (Start / End Trip):**
  - **`LiveMonitor.tsx`:**
    - The buttons set `tripCommand` ('start' / 'end'); the loop handles it **at the top of every tick, before the "new frame" check**, so End works even if the camera has stopped.
    - Monitors are now `let`.
    - **`startTrip(now)`:** recreates eye/yawn/attention/phone-use/speed/risk/warning monitors (all counters → 0, cooldowns cleared); resets `current` to empty signals (keeping `phoneDetector` and `fps`); `calibrator.start(now)` (fresh 3 s calibration); creates `createTripLogger(current, now)`; `setTripSeconds(0)`. The simulated slider value is kept.
    - Loop step **10:** `trip?.logger.update(current, now)` after risk + warnings. The UI throttle also updates `tripSeconds`.
    - **`finishTrip(openReport)`:** `logger.finish` → `Trip` (id, start/end ISO, settings, calibration state + thresholds, samples, events, totals, `summarizeTrip`) → `saveTrip`. If `openReport`: `navigate('/report/:id', { state: { trip, saved } })`, so the report works even if saving failed.
    - **Auto-save without navigating:** in the effect cleanup (leaving the Live page) and on window **`pagehide`** (tab closed / app switched / reload; the listener is removed on cleanup).
    - The `'end'` command only stops the loop if a trip was actually running.
    - New **`TripBar`** component (in LiveMonitor.tsx), at the top of the right column: a green **Start Trip** (disabled until the face model is ready), or a red dot + "Trip running mm:ss" + a red **End Trip**.
  - **`App.tsx`:** new route `/report/:id` (the Report nav link still highlights).
  - **Verified (browser preview, fake camera, simulation + demo; the preview server was restarted because the dev server wasn't running; the pane needed `tabs_select` to draw frames):**
    - Start Trip → **counters reset** (distractions 1 → 0), "Calibrating…" restarted, "Trip running 00:01" + End Trip shown.
    - Acted: 30 km/h (no face = away) → 80 km/h ~5 s → Simulate phone ~3 s → 30 km/h → **End Trip at 00:25**.
    - Navigated to **`/report/<id>`** and the id matches the saved trip; **1 trip in `drivesafe-trips`**.
    - Saved summary: 26.3 s, 0.23 km, avg 31.5, max 80, overspeed 7.1 s; counts **distraction 1 / overspeed 1 / phone_use 1** → penalty 17; average risk 39.7; levels LOW 47.8 / MEDIUM 28.1 / CRITICAL 24.1 %; attention 0 % (no face); most significant = distraction; **safety 43**; 2 warnings.
    - Events: distraction 0→null (face never returned → still open), overspeed 16.2→24.2, phone_use 21.2→24.2, plus 2 warnings.
    - Calibration stored `failed` + defaults 0.30 / 0.60 (correct with no face).
    - 22 samples for 26 s, because samples are taken on drawn frames and the preview pane paused drawing at times. Expect about 1/s on a real device.
    - **Leaving mid-trip:** Start Trip → after ~4 s tapped Home → **2 trips saved**, the newest 3.8 s.
    - No console errors. Build + lint are clean.
    - The test trips and demo settings remain only in the *preview browser's* storage, not the user's Chrome.
  - **Not verified (user):** a trip with a real face/camera; `pagehide` save on a real phone when switching apps.
- **Task 5.6 ✅ (Trip Report page):**
  - **Package:** `recharts` **3.10.1** (approved stack; supports React 19).
    - The JS bundle grew from 168 → **288 kB gzipped**. Acceptable; optional Phase 6 improvement: lazy-load the report page.
  - **New `core/format.ts`:** `formatClock` (m:ss), `formatDuration` ("45 s" / "12 min 34 s" / "1 h 5 min"), `formatDateTime` (locale). Kept out of the component files to avoid the oxlint `only-export-components` warning.
  - **New `components/TripCharts.tsx`:**
    - `RiskChart`: area chart of samples' riskScore vs t, dashed lines at 25/50/75;
    - `EventChart`: bar chart of the 6 counts;
    - `EarMarChart`: EAR + MAR lines with dashed personal thresholds (from `trip.calibration`). If no sample has an EAR (no face in the whole trip) it shows the text "No face was detected…" instead of an empty grid.
    - Dark-theme axis/grid/tooltip; animations off.
  - **`pages/TripReport.tsx`** (replaces the placeholder):
    - **Choosing the trip (`useTrip`):** router `state.trip` (just ended; works even if it wasn't saved) → else `getTrip(id)` for `/report/:id` → else `loadTrips()[0]` (latest) for `/report` → else an empty state with "Go to Live".
    - **Header:** date/time · duration · speed limit (GPS/simulated) + **CSV** / **JSON** download buttons. *(The "(GPS / simulated speed)" label was removed 07 Oct, Task 6.13.)*
    - An amber notice if `saved === false`.
    - **Safety score** card: big number coloured ≥ 80 green / ≥ 50 amber / else red, with the formula line "100 − average risk X − event penalties Y". Plus Main risk factor + Attention score tiles.
    - A **time-at-risk-level** stacked bar + legend.
    - 6 trip-stat tiles (duration, distance, average, max, overspeed time, warnings) and 6 event-count tiles with their definitions as hints.
    - The 3 charts.
    - An **event timeline** table (time, event, duration "(until end)" for open events, speed, max risk); warnings excluded.
  - **Verified (browser preview, using the trips saved in Task 5.5):**
    - `/report` → the **latest** trip (the 4 s one); all 3 charts rendered.
    - `/report/muwtssd7-sger` via **full page load** (read from History) → safety **43** "100 − 39.7 − 17", main risk Looking away, levels 47.8/28.1/0/24.1 %, counts 0/0/0/1/1/1, timeline (Distraction 0:00 26.3 s until end; Overspeed 0:16 8.1 s at 80; Phone use 0:21 3.0 s at 80). These **match the stored summary**.
    - Screenshots: the layout and the risk/event charts look right.
    - **Export (captured via a `URL.createObjectURL` / anchor-click intercept, so no files were written):**
      - CSV `drivesafe-trip-2026-10-06-2050.csv`, `text/csv`, header + 22 rows, nulls as empty cells;
      - JSON `….json`, `application/json`, keys id…summary, 5 events, safety 43.
    - No-face message shown. **Empty state** (trips removed temporarily, then restored) → "No trip to show yet…" + Go to Live.
    - Build + lint are clean.
  - **Not verified (user):** a real download on laptop/phone and opening the CSV in Excel; charts with real face data.
- **Task 5.7 ✅ (History page):**
  - **`pages/History.tsx`** (replaces the placeholder): `useState(loadTrips)`.
    - Header: "N saved trips · stored only on this device · the last 10 are kept".
    - Each trip is a row: a **safety badge** (green ≥ 80 / amber ≥ 50 / red), date-time, duration · distance · max speed, total events · main risk. The whole row is a `Link` to `/report/:id`.
    - A separate **delete** button (`aria-label="Delete trip"`) → `window.confirm('Delete this trip? This cannot be undone.')` → `deleteTrip` + reload the list.
    - Empty state: "No trips yet…" + **Start a trip** (→ /live).
  - **Verified (browser preview):**
    - The preview storage had been reset (new preview session), so the **empty state** was confirmed first.
    - 3 trips were created **with the app's own code** in the page (`createTripLogger` fed scripted signals → `summarizeTrip` → `saveTrip`): a calm trip **100**, 2 distractions **88** (main Looking away), eye closure + phone use **73** (main Phone use).
    - The list shows them **newest first** with the right durations/distances/events/main risk and colours (amber 73, green 88/100) (screenshot).
    - Tapping the first row → `/report/<id>` showing safety 73 "100 − 11.1 − 16", eye closure 0:05 and phone use 0:20.
    - Delete → **Cancel** keeps 3 (confirm text checked); delete the 88 trip → **OK** removes it from the list and storage; **after reload** 2 trips (73, 100) remain.
    - No console errors. Build + lint are clean.

### 5.7 Viva notes
Phase 5 viva notes go in [VIVA_NOTES.md](VIVA_NOTES.md) → "Phase 5".

## Phase 6 — GSAP Polish + Final Testing + Docs

**Status:** ✅ Done 2026-10-07, except the user's real-camera demo run (6.9). User-reported bug fixes on 07 Oct (6.12) also need that run.

### 6.1 Goal
- Fix the three open issues from earlier phases:
  - **Phone layout:** on a phone the risk ring is below the camera, so the driver must scroll to see it (Task 4.4).
  - **Bundle size:** Recharts made the JS 288 kB gzipped (Task 5.6).
  - **Duplicate wasm:** Vite bundles a second, unused copy of the ONNX Runtime `.wasm` (+14 MB in `dist/assets`) (Deployment section).
- Add **GSAP** animations that help the driver understand the state (risk changes, alerts). They must never slow down detection.
- Run the **full 10-step demo test**, fix the bugs it finds, and finish the docs (README, architecture diagram, screenshots, viva notes, User Guide).
- Make sure the build is **ready for Vercel**. The user uploads to GitHub and deploys to Vercel **themselves**.

### 6.2 Tasks (in order — one at a time)
Order approved by the user on 2026-10-06: **fixes → GSAP → test → docs**.

| # | Task | Files | Status |
|---|---|---|---|
| 6.1 | Phone layout: risk ring + alert banner visible without scrolling on a phone | `LiveMonitor.tsx` | ✅ |
| 6.1b | *(added by the user, 2026-10-06)* Light theme + new look; laptop layout of Home and Live. Report/History: colours only, layout unchanged | `index.css`, all pages + components | ✅ |
| 6.1c | *(added by the user, 2026-10-06)* Settings laptop layout + **driver's seat** setting (left / right / auto) to follow only the driver when several faces are visible | `settings.ts`, `faceTracker.ts`, `LiveMonitor.tsx`, `Settings.tsx` | ✅ |
| 6.2 | Lazy-load the Report and History pages (Recharts only loads when needed) | `App.tsx` | ✅ |
| 6.3 | Remove the duplicate ONNX Runtime `.wasm` from the build | `vite.config.ts` | ✅ |
| 6.4 | Install GSAP + `@gsap/react`; a small helper with "reduce motion" support | `package.json`, `src/animations/motion.ts` | ✅ |
| 6.5 | Live page: dashboard entrance, risk-level animation, alert banner slide-in/out | `LiveMonitor.tsx`, `RiskRing.tsx`, `AlertBanner.tsx`, `StatusChip.tsx`, `motion.ts` | ✅ |
| 6.6 | Report page: numbers count up, safety score ring draws itself | `TripReport.tsx`, `MetricTile.tsx`, `motion.ts` | ✅ |
| 6.7 | Soft fade between pages | `App.tsx` | ✅ |
| 6.8 | Speed check: FPS with animations on vs off | — (test only) | ✅ |
| 6.9 | Full 10-step demo test (browser fake camera by Claude; real laptop + phone by the user) + fix bugs | — | 🟡 Claude's part ✅ · user's real-camera run pending |
| 6.10 | README (install + run), architecture diagram + screenshots in `docs/` | `README.md`, `docs/ARCHITECTURE.md`, `docs/screenshots/` | ✅ |
| 6.10b | *(added by the user, 2026-10-07)* Settings: **keep screen on** (Wake Lock), **Your data** card (count, export all, delete all), **speed-limit quick buttons**, balanced two columns | `core/wakeLock.ts` (new), `settings.ts`, `tripStore.ts`, `LiveMonitor.tsx`, `Settings.tsx` | ✅ |
| 6.11 | Final check of VIVA_NOTES / USER_GUIDE / progress against the real code; deployment-readiness check (build, `vercel.json`) | `docs/*` | ✅ (07 Oct) |
| 6.12 | *(user-reported, 2026-10-07)* Bug fixes: warnings repeat per new episode; blinks ignored (drowsy points + PERCLOS); eyes / head direction not judged during calibration; eyes not judged with the head turned > 25°. Checked, kept: red-light rule, PERCLOS-based "Main risk" | `warnings.ts`, `riskEngine.ts`, `ear.ts`, `config.ts`, `LiveMonitor.tsx` | ✅ (real-camera check: user) |
| 6.13 | *(user decision, 2026-10-07)* Remove phone GPS for the time being; speed slider only | `speed.ts`, `config.ts`, `settings.ts`, `signals.ts`, `trip.ts`, `LiveMonitor.tsx`, `Settings.tsx`, `TripReport.tsx`, `Home.tsx` | ✅ |

### 6.3 Key technical decisions *(planned)*
- **GSAP is polish only** (approved stack, 2026-10-03). Animations change only CSS `transform` / `opacity` (cheap for the browser) and never touch the detection loop or `DriverSignals`.
- **Animations start only when something changes** (risk level, a new warning, a page opening). They don't run on every video frame. The Live page already re-renders only a few times per second (UI throttle).
- **Reduce motion:** all GSAP animations go inside `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`. On a device that asks for less motion they don't run, and the page shows its final state.
- **Charts keep their animations off** (as in Phase 5).
- **Fallback:** if GSAP causes any problem → plain CSS transitions or a static UI.

### 6.4 Done-when test
- [x] On a phone-size screen, the risk ring and the warning are visible without scrolling while the camera is on. *(browser 360×640; real phone: user)*
- [x] The first load is smaller (Recharts is not in the main bundle); `dist/` has only one ONNX `.wasm`.
- [x] The animations play; with "reduce motion" on they don't; FPS is the same with and without them. *(Browser test with a fake camera; the real OS setting is for the user.)*
- [ ] The full 10-step demo works on the laptop and the phone (user).
- [x] README, diagram, screenshots, viva notes and User Guide match the real app; `npm run build` is clean. *(07 Oct)*

### 6.5 Fallbacks
- GSAP problems → CSS transitions / static UI.
- Lazy loading problems → keep the normal import (the app works, the first load is just larger).
- Wasm fix problems → leave it (it only affects deployment size, not behaviour).

### 6.6 Work log
- **Decisions (2026-10-06):**
  - The user included all three open notes (phone layout, lazy-load, duplicate wasm).
  - Order: fixes → GSAP → test → docs.
  - Vercel: Claude only checks the build is ready. The user uploads to GitHub and deploys to Vercel themselves.
- **Task 6.1 ✅ (phone layout, `LiveMonitor.tsx`, CSS only, no logic change):**
  - The **AlertBanner + RiskRing + StatusChip** are wrapped in one `div` with `order-first md:order-none`. On a phone (one column) this group moves to just below the camera; on a laptop (`md` and wider) the right-column order is unchanged.
  - The page title "Live Monitoring" is `hidden md:block` (hidden on phones: saves ~48 px, and the active "Live" tab already shows the page).
  - Consequence: on a phone the Trip bar and calibration banner are now below the status label (a short scroll before driving). The User Guide is updated.
  - **Verified (browser preview, the app served on port 5174; the camera is blocked in the pane, but the camera box keeps its 4:3 size):**
    - **360×640 (small phone):** camera 64→310 px, risk ring 326→537, status 549→601; bottom menu starts at 583 → the ring is fully visible.
    - **Worst case with a 2-line warning** (a test banner inserted with JS just to measure, then removed): warning 278→343, ring 355→565 < 583 → both visible without scrolling.
    - **1280×800 (laptop):** title shown; right column order unchanged (Start Trip, calibration, ring, status, demo controls, tiles).
    - `tsc` and the build are clean; `oxlint src` is clean.
    - The only console "errors" are MediaPipe's normal "Created TensorFlow Lite XNNPACK delegate" info line.
  - **Note:** `npm run lint` (whole app folder) now reports errors inside MediaPipe's vendored `public/models/wasm/*.js` (not our code). **Fixed (user approved, 2026-10-06):** `.oxlintrc.json` now has `"ignorePatterns": ["public/**", "dist/**"]` (vendored MediaPipe/ONNX files and build output are not our code). **Verified:** `npm run lint` exits 0 with no warnings.
  - **Not verified (user):** a real phone with the camera on.
- **Task 6.1b ✅ (user request, 2026-10-06): light theme + new look + laptop layout.**
  - **User's request:** a light-background GUI that looks modern and "not typical AI-looking"; do **not** change the layout of the Report and History pages; optimise the Home page and the Live page for laptops (the Live page had the camera on one side and a long list on the other).
  - **Design ("paper and ink"):** warm off-white page (`paper`), white cards with thin hairline borders (`line`), near-black text and primary buttons (`ink`), small corner radius, small uppercase letter-spaced labels, **monospace numbers** (like a car instrument), one road-sign-orange accent (`signal`) for the logo mark. No gradients, glows or purple. **No new library or web font** (system fonts; the app keeps working without internet).
  - **Colour tokens in one place:** `index.css` has a Tailwind v4 `@theme` block: `--color-paper / card / sunk / line / ink / ink-soft / muted / faint` + status colours `ok / warn / high / crit` + `signal`. Tailwind turns each one into classes (`bg-card`, `text-ink`, `border-line`, ...), so the theme is changed in one file (same idea as `config.ts` for numbers).
  - **Risk-level colours** are darker so they can be read on white: LOW `#2e9a5c`, MEDIUM `#e0a500`, HIGH `#e2661a`, CRITICAL `#d1311f` (`RiskRing.tsx`, `TripReport.tsx`, `TripCharts.tsx`, `Home.tsx`).
  - **Report, History, Settings, TripCharts, MetricTile, CameraView:** a mechanical class mapping only (e.g. `bg-slate-900 -> bg-card`, `text-slate-400 -> text-muted`, `rounded-xl -> rounded-lg`); **structure and layout unchanged**. Charts got light axis/grid/tooltip colours; the event bars are ink-black. The camera box stays dark (`bg-ink`) with light text, because the video is dark. Settings icons are all ink.
  - **StatusChip:** calm states are light tints; dangerous states (PHONE!, DROWSY!, DISTRACTED!, OVERSPEED!) are **solid colour with white text** so they stand out at a glance. **AlertBanner:** urgent = solid red; normal = white card with an amber left edge.
  - **NavBar:** light bar, a small rotated orange square + "DriveSafe AI" wordmark (now "DriveSafe" with the subline "Driver Drowsiness Detection System 2.0", 07 Oct); on a laptop the active page has a grey pill.
  - **Home (rewritten):** laptop = two columns: a big headline ("Keep your eyes on the road."), a short description, **Start Monitoring** + **Trip history** buttons and a privacy line on the left; a **risk-level legend** (LOW/MEDIUM/HIGH/CRITICAL with score ranges read from `CONFIG.RISK_*_FROM`) on the right; the four system parts in one row below. Phone = the same content in one column.
  - **Live (layout):**
    - Laptop grid `md:grid-cols-[1.7fr_1fr]`: **camera** top-left; the **driver panel** (trip bar, calibration, warning, risk ring, status, demo controls) on the right with `md:row-span-2` + **`md:sticky md:top-4`** (stays visible while scrolling); the **tiles below the camera**.
    - The tiles are in 4 labelled groups (new small `TileGroup` component in LiveMonitor.tsx): Fatigue (6), Attention (4), Phone (2), Speed (3). The FPS and Model tiles became one `SystemLine` ("30 FPS · face model ready"), next to the title on a laptop and below the tiles on a phone.
    - Phone order is unchanged from Task 6.1 (camera -> warning/ring/status -> trip bar/calibration/demo -> tiles).
    - No logic change: the same values and hints.
  - **Verified (browser preview, the app on port 5174; the camera is blocked in the pane):**
    - **Laptop 1280 px:** Home two-column layout (screenshot); Live: camera left, driver panel right ending at about the camera's height, tile groups below (screenshots); scrolled to the bottom, the risk ring is still on screen (133-344 px) -> sticky works.
    - **Report + History** with 3 test trips made by the app's own `createTripLogger` -> `summarizeTrip` -> `saveTrip` (scores 100 / 75 / 95): the same layout as before, light colours, charts readable (screenshots). The trips are only in the preview browser's storage.
    - **Phone 360x640:** Live: camera 16-262 px, ring 278-489, bottom menu at 583 -> visible without scrolling; Home has no sideways scrolling.
    - Settings looks correct. Console: only MediaPipe's normal XNNPACK info line.
    - `tsc`, build and `npm run lint` are clean.
  - **Not verified (user):** how it looks on the real phone and laptop screens, with the camera on.
- **Task 6.1c ✅ (user request, 2026-10-06): Settings laptop layout + driver's seat.**
  - **User's request:** change the Settings view for a laptop browser; add a left / right driving side so that, with several faces, the focus stays on the driver only.
  - **Naming:** "left/right side driving" is ambiguous (road side vs seat side are opposites: India drives on the left with the driver in the **right** seat). The setting is called **"Driver's seat"** with hints "Right seat — e.g. India, UK" and "Left seat — e.g. USA, Europe".
  - **`settings.ts`:** new `DriverSeat = 'auto' | 'left' | 'right'` and `Settings.driverSeat`. Default **`'auto'`** = the old behaviour (largest face), so nothing changes until the user picks a seat. `loadSettings` falls back to `'auto'` for missing or invalid values (old saved settings keep working).
  - **`faceTracker.ts`:** new pure function **`pickDriverIndex(faces, seat)`**:
    - `auto` → largest face box (unchanged logic, moved from `detectDriverFace`);
    - `left` / `right` → the nose point (landmark 1, as in the minor project) furthest to that side.
    - **Mirroring:** the screen shows the camera mirrored (selfie view), so the driver's seat side = the side of the screen their face is on (a dashboard phone behaves like a mirror). MediaPipe receives the **un-mirrored** frame, so **right seat = smallest raw x**, **left seat = largest raw x**. (The minor project flipped the frame first with `cv2.flip`, then took the leftmost / rightmost face; the result is the same.)
    - `detectDriverFace(tracker, video, ts, seat)` now takes the seat; `LiveMonitor.tsx` passes `settings.driverSeat`.
  - **Live:** the status line now ends with "driver: right seat / left seat / closest face".
  - **`Settings.tsx`:**
    - Laptop: two columns with small section titles: **Driving** (speed limit, speed source, driver's seat) | **Warnings and demo** (voice warnings + test, demo mode). Phone: one column. *(Speed source card removed 07 Oct, Task 6.13.)*
    - New Driver's seat card with 3 options (Right seat, Left seat, Auto).
    - `SourceButton` was renamed **`OptionButton`** because it is now used for two settings. It got `aria-pressed`, and its subtitle is white/70 when selected (before: grey text on the black selected button was hard to read).
  - **`CONFIG.MAX_FACES` 2 → 3** (user decision, 2026-10-06, after this task): driver + front passenger + one more (e.g. back seat), so a third person cannot push the driver out of MediaPipe's results. It costs a little speed with several faces in view. **Verified:** the face model loads with 3 ("face model ready", no errors), `tsc`/lint/build clean. **Not verified (user):** FPS on the real phone with 2–3 people in view.
- **Task 6.2 ✅ (lazy-load Report + History, `App.tsx` only):**
  - `const TripReport = lazy(() => import('./pages/TripReport'))` and the same for `History`; the `<Routes>` are wrapped in `<Suspense fallback={<p>Loading…</p>}>`. React's own `lazy`/`Suspense` (no new library); Vite splits each lazy page into its own file automatically.
  - Home, Live and Settings stay normal imports (Live must start fast; Settings is small).
  - **Build sizes (gzipped):** main JS **290.5 kB → 172.5 kB (−41 %)**; new files `TripReport` 117.9 kB (contains Recharts), `History` 1.4 kB, `format` 0.25 kB (shared helper). Vite still warns that the main file is > 500 kB unminified: that is MediaPipe + ONNX Runtime, which the Live page needs, so it is expected.
  - **Verified (browser preview, this session's own server on port 5174 — the server that was on 5174 had stopped):**
    - On Home, **no** Recharts / TripReport file is downloaded (Resource Timing); after tapping **Report** both are downloaded and the report shows its 3 charts.
    - History opens (3 trips); a row opens `/report/<id>` (safety 95); a **full page reload** on that link shows the same report.
    - **End Trip hand-off:** the real Start/End Trip could not run because the preview pane was in the background (`visibility: hidden` → no animation frames → the detection loop does not tick; the same limit as in Phase 5). Instead, the exact router state End Trip uses (`navigate('/report/:id', { state: { trip, saved: false } })` = history state `{ usr: { trip, saved } }`) was pushed for an **unsaved** test trip: the lazy report loaded and showed it (safety 42) with the "could not be saved" notice and 3 charts.
    - No console errors except MediaPipe's normal info line. `tsc`, lint and build are clean.
  - **Not verified (user):** Start Trip → End Trip with the real camera opening the report (it now downloads the report file the first time; a short "Loading…" may show).
- **Task 6.3 ✅ (remove the duplicate ONNX Runtime `.wasm`, `vite.config.ts` only):**
  - **Cause:** `onnxruntime-web/wasm` (`dist/ort.wasm.bundle.min.mjs`) contains a fallback `new URL("ort-wasm-simd-threaded.wasm", import.meta.url)`. Vite turns every `new URL(..., import.meta.url)` into a copied asset, so `dist/assets/ort-wasm-simd-threaded-<hash>.wasm` (13.6 MB) was emitted. The app never uses it, because `phoneDetector.ts` always sets `ort.env.wasm.wasmPaths` to our copy in `public/models/ort/`.
  - **Options considered:**
    1. Use the package's "external wasm" build (`onnxruntime-web-use-extern-wasm` condition): it has no such line, but it loads its JS loader from an external `.mjs`, which is exactly what failed in the Vite dev server in Task 3.3 → rejected.
    2. Delete our `public/` copy and use Vite's copy: in dev, Vite pre-bundles the package into `.vite/deps`, where the `.wasm` would not be found; it would need extra `optimizeDeps` config → rejected (more risk, it changes working code).
    3. **Chosen:** a tiny build-only Vite plugin `dropUnusedOrtWasm()` (`apply: 'build'`) that deletes `assets/ort-wasm-simd-threaded*.wasm` from the bundle in `generateBundle`. The runtime behaviour is unchanged; the dev server is not affected.
  - **Result:** `dist/` **65 MB → 51 MB**; the only ORT `.wasm` is `dist/models/ort/ort-wasm-simd-threaded.wasm` (plus MediaPipe's 2 in `models/wasm/`). Smaller GitHub upload and Vercel deployment.
  - **Verified (production build served with `vite preview` on port 4173; new launch config `drivesafe-build-preview`):** on `/live` the browser loaded `/models/ort/ort-wasm-simd-threaded.wasm` (200), `/models/yolo11n.onnx` (200), the face model and MediaPipe wasm (200). **No request** to the removed `/assets/ort-…wasm`. No "Could not load the YOLO phone model" error (the app logs this if `loadPhoneDetector()` fails). The YOLO tile still said "loading…" only because the preview pane was in the background (the detection loop, which copies this state to the screen, does not tick then).
  - `tsc`, lint and build are clean.
  - **Not verified (user):** phone detection with a real phone in the camera, on the deployed (Vercel) version.
- **Task 6.4 ✅ (GSAP setup):**
  - **Installed (approved stack):** `gsap` **3.15.0** and `@gsap/react` **2.1.2** (peer deps: gsap ≥ 3.12.5, React ≥ 17; we use React 19). `npm install` reported 0 vulnerabilities.
  - **New `src/animations/motion.ts`:**
    - `gsap.registerPlugin(useGSAP)`; re-exports `gsap` and `useGSAP` so every component imports them from one place.
    - `MOTION_OK_QUERY = '(prefers-reduced-motion: no-preference)'`.
    - **`whenMotionAllowed(animate)`** → `gsap.matchMedia().add(MOTION_OK_QUERY, animate)`; returns a cleanup (`mm.revert()`). The animation runs only when the device has not asked for reduced motion; if the setting changes while the page is open, GSAP reverts or re-runs it automatically.
    - The header comment repeats the rules: no detection-loop / `DriverSignals` access, only `transform` / `opacity`.
  - No page uses it yet (Task 6.5), so the main bundle is unchanged (same file hash, 172.46 kB gzip).
  - **Verified (dev server, the real module in the browser):** GSAP 3.15.0 loads. With motion allowed (the browser's real setting) the callback ran once and moved a test element (`translate(50px, 0px)`, opacity 0.5), and the cleanup removed both styles. With **reduce motion** (the browser's `matchMedia` was temporarily replaced to answer "reduce", then restored) the callback did **not** run and the element was untouched. `tsc`, lint and build are clean.
  - **Not verified:** the real OS "reduce motion" switch (the preview pane cannot change it); this will be checked with the real animations in Task 6.5 / 6.8.
- **Task 6.5 ✅ (Live page animations):**
  - **`motion.ts`:** + `motionAllowed()` (true unless the device asks for reduced motion), for one-off reactions. The entrance uses `whenMotionAllowed` (it also reverts if the setting changes).
  - **Entrance (`LiveMonitor.tsx`):** `useGSAP` with `scope: pageRef` on the `<section>`. Targets = elements marked **`data-enter`**: a new wrapper `<div data-enter>` around `CameraView`, the driver panel, and each `TileGroup` root (6 items). `gsap.set(items, { y: 14, opacity: 0 })` then `gsap.to(items, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' })`.
    - 🐞 **Found by the test and fixed:** the first version used `gsap.from(..., { stagger })`. It hid only the **first** item at once; items 2–6 stayed visible until their turn, then jumped to invisible and faded in = a flicker. `set` + `to` hides all of them first.
    - `clearProps` removes the inline styles at the end (important: the driver panel is `sticky`, and a leftover transform would break that).
  - **Risk ring (`RiskRing.tsx`):** `useGSAP(..., { dependencies: [riskLevel] })` + a `previousLevel` ref, so it runs only when the **level changes** (not on mount, not on score-only changes, not per frame). Level **up** → the ring pulses (`scale 1.12 → 1`, `elastic.out(1, 0.45)`, 0.6 s) and the level word drops in from above; level **down** → only the word rises in (0.3 s). The arc length/colour keep their CSS transition.
    - 🐞 **Found by the test and fixed:** scaling the `<svg>` directly made GSAP write `rotate(-90deg)` into its inline transform *on top of* Tailwind v4's `rotate: -90deg` property → risk of a double (−180°) rotation during the pulse. Now a plain wrapper `<div ref={ringRef}>` around the SVG is scaled; the SVG is never touched by GSAP.
  - **Alert banner (`AlertBanner.tsx`):** local state `shown` keeps the last warning on screen while it slides out (`if (warning && warning !== shown) setShown(warning)` = React's "adjust state during render" pattern). New warning → `fromTo` slide in (y −12 → 0, 0.35 s). Cleared → slide out (0.25 s) then `setShown(null)`. `gsap.killTweensOf(el)` first, so a new warning during a slide-out cancels it. With reduced motion the slide-out duration is **0**, so the banner is still removed.
  - **CSS pulses:** Tailwind `animate-pulse` → **`motion-safe:animate-pulse`** in `StatusChip.tsx` (PHONE!/DROWSY!/DISTRACTED!/OVERSPEED!) and the trip dot in `LiveMonitor.tsx`, so they also respect reduced motion.
  - **Bundle:** GSAP adds ~28 kB gzipped to the main file (172.5 → 200.8 kB; still far below the 290.5 kB before Task 6.2).
  - **Verified (dev server; the preview pane was hidden, so GSAP's clock was stepped by hand with `gsap.ticker.tick()` and `lagSmoothing(0)`):**
    - **Entrance (6 items):** all start at opacity 0 together; frames every ~100 ms: `0.31 0 0 0 0 0` → `0.91 0.80 0.63 0.38 0.05 0` → `1.00 0.99 0.96 0.90 0.78 0.61` → all clean (no inline styles left).
    - **Ring** (the real component mounted alone with the app's React): no animation on mount or on a score change at the same level; LOW → HIGH: wrapper `scale(1.055)` → `0.998` → clean, word opacity 0.31 → 0.96 → clean; HIGH → MEDIUM: no pulse, word only; after the wrapper fix the SVG has **no inline transform** and keeps its −90° CSS rotation.
    - **Banner:** slide in 0.25 → 1; slide out 0.98 → 0.65 → removed; a new warning during the slide-out shows the new text and reaches opacity 1; reduced motion (faked `matchMedia`): appears and is removed immediately.
    - The Live page shows fully after the entrance (screenshot). No console errors. `tsc`, lint and build are clean.
  - **Not verified (user):** how the animations look and feel on the real laptop/phone screens, and with the real OS "reduce motion" setting. FPS impact is measured in Task 6.8.
  - **Real-time check (2026-10-07, user asked "are animations really working?"):** with the pane visible, the entrance played by itself, but it **paused ~0.8 s mid-way**. Measured with a `longtask` PerformanceObserver: the face model file arrives at ~444 ms, then the main thread is **blocked 447–762 ms (315 ms)** while MediaPipe initialises the model. The animation is not slow; the model start-up freezes the page (with or without animation), and the half-faded cards make it visible. Options offered: (1) shorter entrance that ends before ~400 ms, (2) load the models after the entrance (+0.5 s start delay), (3) remove the entrance, (4) leave it. **The user did not choose; left as is (option 4) for now.**
- **Task 6.6 ✅ (Report: count-up numbers + score ring):**
  - **User decision (2026-10-07):** the plan said "a ring draws itself around the score", but the user had asked not to change the Report layout → the ring **replaces the shield icon** (same place, 48 px), with a small shield inside. Card layout unchanged.
  - **`motion.ts` → `countUp(el, duration = 0.9)`:** counts every number in the element's text up from 0, keeping units and decimals ("2.20 km", "2 min 30 s"; text without numbers like "Overspeed" is skipped).
    - The final text comes from the element's **`data-value`** attribute, not from the screen, so an interrupted count (React StrictMode re-run, page left, setting changed) puts back the real value (`onInterrupt` + `onComplete`).
    - It changes the **existing text node's `nodeValue`**, so React keeps owning the element.
    - 🐞 **Found by the real-time test and fixed:** the first version wrote its first value only on the next animation frame; the page was busy drawing the charts, so the **final value flashed** (75) before dropping to 0 and counting up. Now the 0 state is written immediately.
  - **`MetricTile.tsx`:** the value `<p>` has `data-value={value}` (harmless on the Live page: nothing counts there).
  - **`TripReport.tsx`:**
    - New `ScoreRing` (SVG, r 20, `stroke="currentColor"` + `scoreColor()` → green / amber / red like the number; `strokeDasharray = length`, `strokeDashoffset = length × (1 − score/100)`; starts at the top with the SVG attribute `transform="rotate(-90 24 24)"`, not a CSS rotation).
    - The safety score `<p>` has `data-value`.
    - `useGSAP` (scope `pageRef` on the `<section>`) → `whenMotionAllowed`: `countUp` on every `[data-value]`, and `gsap.from('[data-score-arc]', { strokeDashoffset: full length, duration: 0.9, clearProps })` so the ring draws itself. Empty state: nothing to animate (guarded).
  - **Verified (pane visible, real time):**
    - Opening the 75-score trip: score sequence by animation frame `5 → 56 → 58 → … → 74 → 75` (done at ~750 ms), the ring 0 → 66 → 72 → 75 %, "2.20 km" counted 1.93 → 2.12 → 2.19 → 2.20, "2 min 30 s" counted too. At the end **all tiles equal their real values** and no inline style is left on the ring.
    - One jump (5 → 56 between 40 and 350 ms): the page is busy ~300 ms drawing the 3 Recharts charts; the count catches up. The same kind of freeze as on the Live page.
    - **Reduced motion** (faked `matchMedia`, exact query): score 75, ring 75 %, all tiles correct **immediately**. (A first attempt was a test mistake: "prefers-reduced-motion: no-preference" also contains the word "reduce".)
    - Screenshot: the ring in the shield's place, card layout unchanged. No console errors. `tsc`, lint and build are clean. TripReport chunk 118.3 kB gzip (+0.4 kB).
  - **Not verified (user):** the look on real screens; the real OS reduce-motion switch.
- **Task 6.7 ✅ (soft page change, `App.tsx` only):**
  - `useLocation().pathname` + `useGSAP(..., { dependencies: [pathname] })` on a `mainRef` (`<main>`): `gsap.fromTo(main, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out', clearProps: 'opacity' })`, skipped when `!motionAllowed()`.
  - **Fade-in only** (a fade-out would have to hold the old page on screen before switching = more code and a delay). **Opacity only**: a transform on `<main>` would break the Live page's `sticky` driver panel and double up with the Live entrance. The nav bar is outside `<main>`, so it never fades.
  - `useGSAP` runs as a layout effect (before the browser paints), so the new page is never painted at full opacity first.
  - **Verified (pane visible, real time):**
    - Home / Settings / History / Live: opacity 0 → 1 in ~0.25–0.4 s, then `clean` (no inline style left; Live's sticky panel unaffected).
    - **No flash:** looking at the first painted frames (`requestAnimationFrame`) with the page heading, the **old page stays at full opacity until the new page is painted**, and the new page's first painted frame is already at 0–0.12.
    - Reduced motion (faked `matchMedia`, exact query): opacity stays `full` the whole time.
    - No console errors. `tsc`, lint and build are clean. Main bundle +0.3 kB.
  - **Not verified (user):** feel on the real phone/laptop.
  - **Change (user decision, 2026-10-07): no fade on the Live and Report pages** ("it slows down page opening"). `noFade = pathname.startsWith('/live') || pathname.startsWith('/report')`. Home, History and Settings keep the fade. The Live entrance and the Report count-up/ring are unchanged.
    - 🐞 **Found by the test and fixed:** a fade still running from the previous page (e.g. a quick History → Report click) carried on onto the no-fade page. Now every page change first runs `gsap.killTweensOf(main)` + `gsap.set(main, { clearProps: 'opacity' })`.
    - **Verified** (pane hidden, so the worst case: every earlier fade still unfinished): / fade · /live **none** · /history fade · /report **none** · /settings fade · /report **none** · /history fade · /live **none**. `tsc`, lint and build are clean.
- **Task 6.8 ✅ (speed check: FPS with animations on vs off; test only, no code change):**
  - **Method (browser preview, pane visible, dev server):**
    - Fake camera as in Phases 4–5: `getUserMedia` replaced by a 640×480 canvas `captureStream(30)` with a moving circle, so MediaPipe and YOLO run on every frame.
    - Preview-browser settings set temporarily to simulation + demo mode, voice off (restored afterwards).
    - **Same scripted 20 s scenario in each run:** open Live from Home (the entrance plays), wait for "face model ready" + 3 s warm-up, then every 5 s the simulated speed alternates 95 / 30 km/h and every 4 s "Simulate phone" toggles → **6 risk-level changes** (HIGH → CRITICAL → MEDIUM → HIGH → CRITICAL → HIGH) and 4–5 warnings in every run, so the ring pulse and banner slides really ran.
    - FPS read once per second from the app's own counter (the Live status line).
    - "Off" = reduced motion faked via `matchMedia` (the app's own switch for all animations). A GSAP check confirmed: **0 of 200** checks had an animation running when off; **24 of 200** when on.
  - **Results (average FPS over 20 s / lowest second):**

    | Run | Animations | Average | Lowest |
    |---|---|---|---|
    | A1 | on | 15.5 | 6 (first second, models still warming up) |
    | B1 | off | 14.7 | 10 |
    | A2 | on | 15.5 | 10 |
    | B2 | off | 13.8 | 9 |

  - **Conclusion:** the animations do **not** lower the detection FPS. On vs off differs by about 1 FPS, in the *opposite* direction (on was slightly higher), i.e. normal run-to-run variation. This matches the design: animations run only on changes and use transform/opacity.
  - **Note:** ~15 FPS is this test environment (dev server, preview pane, CPU MediaPipe, YOLO every 250 ms), not the real device speed. The comparison is fair because both conditions ran in the same environment with the same scenario.
  - **For the user to repeat on the laptop:** open Live and note the "N FPS" in the status line for ~30 s; then turn **Windows Settings → Accessibility → Visual effects → Animation effects: Off**, reload Live and note it again. (Android: Settings → Accessibility → Remove animations.)
  - **Not verified (user):** the comparison on the real laptop and phone with the real camera.
- **Task 6.9 🟡 (full demo test) — Claude's part ✅ (2026-10-07), user's real-camera run pending:**
  - **Setup (browser preview, pane visible, dev server):** fake camera (canvas `captureStream(30)`, a moving circle, **no face**); preview-browser settings simulation + demo mode + voice on, limit 60 (restored afterwards); `speechSynthesis.speak` replaced by a recorder; downloads captured via `URL.createObjectURL` + `<a download>` click (no files written). The run was **one real trip** through the app's own buttons.
  - **Steps that need a real face (1 Normal, 2 Eyes closed, 3 Yawn, 4 Look left/right/down, 8 Drowsy + overspeed) cannot run with a fake camera** → user checklist in progress.md. (Their logic was verified with scripted signals in Phases 1–5.)
  - **Results (times from the start of the run; trip started at 52.7 s):**
    - Before/at the start: no face → "No face", after 2 s **DISTRACTED!** + "Please keep your eyes on the road." (no face = looking away, by design).
    - **Steps 5/6 — Simulate phone ON at 40 km/h (no face = eyes off the road), 6 s:** status **PHONE!**, level HIGH, spoken **"Please avoid using your phone while driving."** → report: phone use 0:06, 6.1 s.
    - **Step 7 — speed 95 (limit 60), 30 s:** level **CRITICAL** at +4.5 s (overspeed + looking away = 2 factors), spoken "High risk detected. Please slow down and stay alert.", then the escalated "Danger. High risk again…" every ~8 s (critical cooldown). No separate overspeed message: the critical message has priority (`PRIORITY` in `warnings.ts`) — expected; overspeed alone (face on the road) is in the user checklist.
    - **Step 9 — phone ON while at 95:** Risk **CRITICAL 98 → 100**. Phone OFF + 40 km/h → MEDIUM 40 after 4 s.
    - **Step 10 — End Trip:** trip saved (3 → 4 trips), report opened at `/report/<id>`.
      - Report = what was acted: **phone use 2** (0:06 6.1 s; 0:38 6.0 s), **overspeed 1** (0:14, **30.1 s** = 67.0 → 97.1 s, at 95 km/h), **distraction 1** (0:00, 48.4 s, until end — no face), warnings **7** = 7 spoken; max speed 95, overspeed time 30 s; safety **1** = 100 − 73.5 − 25 (penalties 8+8+5+4); main risk Looking away. The screen equals the saved summary.
      - 2 charts + the "No face was detected" text instead of the EAR/MAR chart — correct for a face-less trip.
      - **CSV** `drivesafe-trip-2026-10-07-0020.csv`, `text/csv`, header + **45 rows** (49 s trip), **16 columns in every row**. **JSON** same id, 11 events, 45 samples, safety 1.
      - **History:** the new trip is first and links to its report.
    - FPS during the trip 10–21 (test environment). **No console errors.**
  - **App bugs found: none.** (Two problems were in the test script only: the download recorder blocked normal link clicks; a trip-bar text check didn't match the timer's new line.)
- **Task 6.10 ✅ (README, architecture, screenshots — docs only, no app code changed):**
  - **`README.md` (rewritten, same sections + more):** two screenshots at the top + links to the others; features table including Phase 6; **Requirements** (Node 20.19+/22.12+ from `package.json` engines, browsers, camera/GPS); run commands + a table of all `npm` scripts (dev, dev:phone, build, preview, lint); a "first run" and "indoor demo" paragraph; Vercel; folder structure incl. `src/animations` and `docs/screenshots`; links to the User Guide and Architecture. All links checked to exist. `app/README.md` unchanged (still correct).
  - **New `docs/ARCHITECTURE.md`:** (1) big-picture **Mermaid** diagram (inputs → detectors → `DriverSignals` → risk engine / warnings → live screen / logger / report); (2) the **10 steps of the per-frame loop**, matching the numbered comments in `LiveMonitor.tsx` (YOLO every 250 ms, UI 10×/s); (3) trip data-flow Mermaid diagram (logger → tripStats → tripStore → Report / History / export) + the safety-score formula; (4) folder map; (5) technology table with reasons; (6) the 7 design rules. Facts checked against `config.ts` and the code.
    - **Mermaid check:** both diagrams parsed and rendered with the official Mermaid 11 (loaded from jsDelivr in the preview, test only). A clipped repeated edge label ("personal limits" ×3) was replaced by one line in the calibration box.
  - **`docs/screenshots/` (PNG):**
    - `01-home-laptop.png`, `02-live-laptop.png` (full page, demo: phone + 95 km/h → CRITICAL, warning banner), `03-live-phone.png` (390×844 @2x), `04-report-laptop.png` (full page), `05-history-laptop.png`, `06-settings-laptop.png` — 1280 px wide.
    - `architecture.png`, `trip-data-flow.png` — the two Mermaid diagrams rendered at 2× (for slides; linked from ARCHITECTURE.md).
  - **How the screenshots were made:** the preview pane draws emulated sizes too small, so a scratch Node script (not in the project) drove the **installed Chrome in headless mode** via the DevTools Protocol (Node 24 built-in WebSocket; no new package), with a **temporary profile** (deleted afterwards; the user's Chrome is untouched) and Chrome's **fake camera** (`--use-fake-device-for-media-stream`; green test video, no face). Example trips (8 min with eye closure, yawn, glance, phone use, 25 s overspeed and 4 warnings → safety 70; 6 min → 94; 5 min → 100) were generated with the app's own `createTripLogger` → `summarizeTrip` → `saveTrip`. For the two Live shots, CSS animations were paused just before capture so the pulsing status label is not caught half-faded (screenshot only).
  - **Note for the user:** `02` and `03` show the test video; for the presentation they can be replaced with shots of the real face (same file names).
- **Task 6.11 ✅ (2026-10-07) — reviews, deployment check and doc fixes done:**
  - Three read-only reviewers compared VIVA_NOTES, USER_GUIDE and progress/README/ARCHITECTURE with the code. **No code bugs; all config numbers and warning texts correct.** About 50 stale/inaccurate doc statements (Phase 6 "not built", "dark theme", "2 faces", missing Phase 6 decisions, demo timings). Behaviour facts confirmed in the code: HIGH from eye closure only shows at ~2.7 s (drowsy points 60 × closed/2 s, +1 s raise hold); no face → "No face" then DISTRACTED! after 2 s; the trip is auto-saved on page leave/`pagehide` only (app switching on a phone may not save it).
  - **Deployment check ✅:** the 75 upload files (git ls-files incl. untracked, minus `.gitignore`), 52 MB, largest 13.6 MB; in a scratch copy `npm ci` (0 vulnerabilities) + `npm run build` + lint pass; `dist/` complete with one ORT `.wasm`; `vercel.json` rewrite skips `models/` and `assets/`. **Warning given to the user:** many new files are untracked in git (logger.ts, trip.ts, tripStats.ts, tripStore.ts, format.ts, TripCharts.tsx, animations/, ARCHITECTURE.md, screenshots/) — they must be added and committed before pushing, or the Vercel build fails.
  - **Doc fixes ✅ (07 Oct):** the ~50 fixes were applied to USER_GUIDE, VIVA_NOTES, progress, README, app/README, ARCHITECTURE and this file (e.g. Phase 6 status, light theme, 3 faces, Phase 6 decisions, demo timings, `npm run lint`, keep screen on). Docs only, no code changed.
- **Task 6.10b ✅ (user request, 2026-10-07): Settings features + balanced layout.**
  - **User asked** for meaningful/required features because the Settings page looked uneven (left 490 px vs right 220 px). Claude suggested 5 (keep screen on, your data, speed quick buttons, device check, reset); the user chose **your data + the layout with keep screen on and quick buttons**.
  - **Keep screen on — new `core/wakeLock.ts`:** `wakeLockSupported()` and `keepScreenOn()` → requests `navigator.wakeLock.request('screen')` and **requests it again on `visibilitychange` → visible** (the browser drops the lock when the page is hidden); returns a stop function (releases, removes the listener). A refused request is ignored (monitoring continues). `settings.ts`: `keepScreenOn: boolean`, default **true**. `LiveMonitor.tsx`: `useEffect(() => settings.keepScreenOn ? keepScreenOn() : undefined)` — only while the Live page is open. Browser API, no package.
  - **Your data — `tripStore.ts`:** `deleteAllTrips()`, `tripsStorageKb()`, `allTripsToJson(trips)`, `allTripsFileName()` (`drivesafe-all-trips-YYYY-MM-DD.json`). Settings card: "N of 10 trips saved · about X kB · stored only in this browser", **Export all trips (JSON)** and **Delete all trips** (confirm "Delete all N saved trips? This cannot be undone."); both disabled when there are none.
  - **Speed-limit quick buttons:** 40 / 60 / 80 / 100 (`SPEED_PRESETS`), the current one solid black (`aria-pressed`); kept in one group so on a phone all four wrap to the next line together.
  - **Layout:** left **Driving** (speed limit, speed source, driver's seat) | right **Warnings, screen and data** (voice warnings, keep screen on, demo mode, your data). New small `SwitchCard` component for the two on/off cards. *(Speed source card removed later on 07 Oct, Task 6.13.)*
  - **Verified (headless Chrome via DevTools Protocol, temporary profile, 2 example trips made by the app's own code):** columns **517 / 512 px** (before 490 / 220); quick button 80 → saved 80, box 80, only "80" pressed; Export all → `drivesafe-all-trips-2026-10-07.json`, `application/json`, 2 trips with samples, same ids/order as storage; Delete all → Cancel keeps 2, OK → storage empty, "0 of 10", both buttons disabled; Live with the setting on → wake-lock `screen` request granted (request → release → request = React StrictMode in dev; held at the end); setting off → **no** request; phone 390 px: no sideways scroll, quick buttons on their own line (screenshot). `tsc`, lint and build clean. `06-settings-laptop.png` retaken.
  - **Not verified (user):** that the phone screen really stays on during a trip on the real phone.
  - **Verified:**
    - **`pickDriverIndex` scratch test in the browser (the real module), 8/8:** a small face on the right of the screen beats a larger face on the left with "right seat" (in both input orders); "left seat" picks the other; "auto" picks the larger; 3 faces → the right-most one; a single face → index 0.
    - **`loadSettings`:** missing → auto, invalid "middle" → auto, "right" → right (the user's saved settings were restored afterwards).
    - **Settings UI (1280×800):** two columns (screenshot); clicking Right seat → saved `driverSeat: "right"` and the button shows as selected (`aria-pressed`). 360 px phone: no sideways scrolling.
    - **Live:** status line "… · driver: right seat".
    - No console errors. `tsc`, lint and build are clean.
  - **Not verified (user):** a real test with two people in the camera (driver + passenger) on the phone and laptop.

- **Bug fix (2026-10-07, reported by the user): "drowsy" spoken only once.**
  - **Cause:** `createWarningManager` (`warnings.ts`) applied the 20 s `WARNING_COOLDOWN_SECONDS` from the last spoken drowsy warning, so a **new, separate** closure within 20 s returned `null` → no voice, no beep. Reproduced with the real `ear.ts` + `riskEngine.ts` + `warnings.ts` in the browser: closures at 0 / 10 / 40 / 50 s → warned only at 0 and 40 s.
  - **Fix (warnings.ts only):** first a `wasDrowsy` flag (drowsy only); then, after the user asked to check all warnings, generalised: `EPISODE_TYPES = ['drowsy', 'phone', 'distraction', 'overspeed']` + `activeBefore` (types active on the previous update). A type that is top priority and was **not** active on the previous update is a new episode → its cooldown is skipped. `critical` (8 s cooldown, a level that can move up/down) and `mild` (slow PERCLOS / yawn-rate state that could hover at its limit) keep the plain cooldown. Escalation wording unchanged.
  - **Why it cannot nag:** each episode type already needs persistence to become active (drowsy 1.5 s, phone 1.5 s, distraction 2 s, overspeed 3 s), and each new episode is also counted as a new event in the report → "every counted event gets a warning".
  - **Verified (real `ear` / `mar` / `attention` / `phoneEvent` / `speed` / `riskEngine` / `warnings` modules in the browser, 30 FPS simulated):**
    - Separate episodes at 0 / 10 / 40 s: before → the 10 s one silent for drowsy, distraction, phone, overspeed; after → all warned (escalated from the 2nd).
    - Continuous 45 s episode of each type → 0 / 20 / 40 s (unchanged Phase 4 behaviour).
    - Red-light rule (3 km/h, phone + looking down) → silent; phone flickering every 0.5 s → no phone warnings (never reaches 1.5 s), distraction once per 20 s; yawns → mild every 20 s; critical every 8 s — all unchanged.
    - Build + lint clean. **Not verified (user):** hearing it live with the real camera.

- **Bug fix (2026-10-07, reported by the user): the Drowsiness bar moved on every blink.**
  - **Cause:** `computeSeverities` (`riskEngine.ts`) used `closedSeconds / DROWSY_FULL_CLOSURE_SECONDS` for any closure, so a 0.3 s blink = 9 drowsy points (bar ~15 %, score up, "Main risk" could flip to Drowsiness, and a little drowsiness risk went into the trip's average risk). Events, warnings and the status chip were not affected (they start at 1.5 s).
  - **Fix:** new `CONFIG.BLINK_MAX_SECONDS = 0.5`; in `computeSeverities`, a closure ≤ 0.5 s counts as 0 s. Longer closures keep the old points.
  - **Verified (real modules in the browser):** drowsy points by closure 0.1 / 0.3 / 0.5 s → 0, 0.6 → 18, 1 → 30, 1.5 → 45, 2 → 60; a 3 s closure → "You appear drowsy" at 1.5 s, HIGH at 2.7 s after the closure began (unchanged). Build + lint clean.
  - **Found while checking:** PERCLOS included blink time, so after 30 s normal blinking (0.2 s every 4 s ≈ 5 %) gave a steady ~11 drowsy points (LOW). Options: A leave it (textbook PERCLOS includes blinks) / B leave blinks out. **User chose B (07 Oct).**
  - **Change B (`ear.ts` only, + config comment):** `longClosure = closed && closedSeconds > BLINK_MAX_SECONDS`; the sample is pushed with `closed: longClosure`, and when `longClosure` is true the samples since `closedSince` are re-marked `closed = true`, so the first 0.5 s of a long closure also counts. Closure timer, eye state and events unchanged.
  - **Verified (real `ear.ts` in the browser):** blinks only (0.2 s/4 s and 0.4 s/3 s) → 0 %; 15 s closed of 60 s → 25.0 % at 30 and 10 FPS (Phase 1 check unchanged); blinks + three 1 s closures → 5.0 %; 0.8 s closures every 4 s → 20.4 % (still triggers "Please stay alert"). Build + lint clean. **Not verified (user):** live, with the real camera.

- **Bug fix (2026-10-07, reported by the user): on the phone, DROWSY! before calibration finished.**
  - **Cause:** calibration starts on the first face frame and lasts 3 s; until it finishes `calibrator.getResult()` returns `DEFAULT_CALIBRATION` (EAR limit 0.30, tuned on the laptop webcam). The eye monitor already judged the eyes with it. A phone camera looks up at the face, so the normal open-eye EAR can be < 0.30 → "closed" from the first frame → DROWSY! at 1.5 s (+ drowsy event + "You appear drowsy"), back to open at 3 s with the personal limit.
  - **Fix (`LiveMonitor.tsx`, step 4):** `const calibrating = calibrator.getState() === 'calibrating'`; `eyeMonitor.update(calibrating ? null : ear, …)`. `null` already means "no reading" (timer reset, eyes open, sample not added to PERCLOS). The EAR tile and calibration still get the real EAR.
  - **Verified:** simulation with the real `calibration.ts` + `ear.ts`, open-eye EAR 0.26 ± 0.01: before → calibrating/closed at 0 s, DROWSY! at 1.5 s, 1 event; after → open throughout, 0 events, limit 0.20 from 3 s. Live page loads, no console errors; build + lint clean. **Not verified (user):** the real phone.
  - **Same fix for head direction (user asked, 07 Oct):** before calibration `neutralPose` is null, so the raw angles were used; with a phone below the face the road position reads e.g. pitch +28° → "up" → DISTRACTED! at 2 s + a false distraction event. `null` could not be used here (null = no face = "away" = a distraction), so `attentionPose = calibrating && pose ? { yaw: 0, pitch: 0, roll: 0 } : pose` is passed to `attentionMonitor.update`. The yaw/pitch tiles still show `pose`. Phone use (needs looking away) is also not triggered during the 3 s.
    - **Verified (real `calibration` / `headPose` / `attention`):** road pose yaw 3 / pitch 28: before → up, DISTRACTED! at 2.0 s, 1 event; after → focused during calibration, 0 events; a real look left 6–9 s → DISTRACTED! at 8 s, 1 event; face lost during calibration → away + DISTRACTED! as before. Live page loads (only MediaPipe's info line); build + lint clean. **Not verified (user):** the real phone.

- **Bug fix (2026-10-07, reported by the user): head turned far left/right → "Eyes closed" / DROWSY!.**
  - **Cause:** EAR uses the 2-D eye points. At a large yaw the far eye is hidden behind the nose; MediaPipe still returns 478 points but guesses the hidden eye, whose points collapse → that eye's EAR → ~0 → the average falls below the limit → "closed", DROWSY! after 1.5 s (DROWSY! outranks DISTRACTED! in the status and warnings). The baseline `drowsyfinal.py` (lines 169–180) uses the same averaged EAR with no head check → same weakness, nothing to port. MediaPipe options (`faceTracker.ts`) are fine; no setting can make a hidden eye visible. Not measured on a real face here (camera blocked in the preview).
  - **Fix:** `CONFIG.EYE_CHECK_MAX_YAW_DEG = 25` (same as `YAW_LIMIT_DEG`, separate so it can be tuned). In `LiveMonitor.tsx` step 4 the relative pose is now computed before the eye monitor; `headTurned = |pose.yaw| > EYE_CHECK_MAX_YAW_DEG` → `eyeMonitor.update(null, …)` ("no reading", like calibration). Pitch is not gated: a drowsy driver's head drops forward with the eyes closing, which must stay DROWSY.
  - **Verified (real ear / attention / riskEngine / warnings, limit 0.21):** far left (yaw −50°, EAR 0.12) 5 s → before "Eyes closed" → DROWSY! + "You appear drowsy" + "High risk"; after → Left → DISTRACTED! at 2 s + "Please keep your eyes on the road". Eyes closed facing the road / head down (pitch −30°) / small turn (yaw 15°) → DROWSY! at 1.5 s in both versions. Live page loads (only MediaPipe's info line); build + lint clean. **Not verified (user):** real camera, laptop and phone.

- **Check (2026-10-07, user asked "is drowsiness overpowering the other features?") — no code change, user kept the current behaviour.**
  - **Measured (real modules, 200 s at 40 km/h: 1 eye closure 2 s, 6 glances 3 s, 1 phone use 4 s, normal blinks):** voice warnings drowsy 1 / distraction 6 / phone 1; status label seconds DROWSY! 1 / DISTRACTED! 6 / PHONE! 3 → balanced. But "Main risk" on the ring: drowsy 55 s / distraction 17 s / phone 4 s, and risk point-seconds (picks the report's main risk) drowsy 569 / distraction 371 / phone 148 → the report would say Drowsiness.
  - **Cause:** PERCLOS keeps a closure for 60 s; even ~3 % PERCLOS adds ~7 drowsy points every moment, so ~85 % of drowsy's total came after the closure ended (also ~2 points off the safety score via the average risk).
  - **Option offered, not chosen:** PERCLOS adds drowsy points only from 15 % (`MILD_FATIGUE_PERCLOS`), scaled to full at 30 % → same trip: main risk = Looking away; a really tired driver (6 closures in 1 min) still = Drowsiness.
  - **Status-label priority** (DROWSY! first) kept: it only matters when two problems happen at the same moment, and closed eyes = no vision at all.

- **Home page polish (2026-10-07, user requests):**
  - **Rename:** "DriveSafe AI" → **"DriveSafe"**, subline **"Driver Drowsiness Detection System 2.0"**: `index.html` title, `NavBar.tsx` wordmark (name + subline, laptop only), Home text, all docs.
  - **Spacing (`Home.tsx`):** the orange "Driver safety monitor" label above the headline removed; the section's extra `md:pt-6` removed (menu bar → headline 48 → 24 px, like the other pages); `md:items-center` kept so the risk-level card is centred against the introduction (37 px above and below, measured).
  - **Feature cards:** GSAP entrance in `Home.tsx` (same pattern as the Live entrance: `whenMotionAllowed`, `gsap.set` all hidden, then `gsap.to` with `stagger: 0.08`, `clearProps`); hover with Tailwind only (`group`): an orange `bg-signal` line grows along the top (`scale-x-0 → 100`, `motion-reduce:transition-none`), the icon sits in a tile that turns ink with a white icon, the number turns orange, the card background → `paper`; a `tech` line per card (monospace, e.g. "EAR · PERCLOS · MAR · head pose").
  - **One screen on a laptop (user: "home page becomes scrollable"):** measured 715 px of content (menu bar → card bottom + padding) vs ~640–660 px visible on a 1366×768 laptop. Changes (classes only): card header = icon tile + title + number in one row (−48 px), laptop headline `md:text-5xl` (was 6xl), intro `md:gap-4`, section `md:gap-6`, cards `md:py-4` → cards end at 605 px; fits from 620 px visible height (600 px still scrolls 14 px). The cards' slide-in cannot add a scrollbar: their grid has `overflow-hidden`.
  - **Follow-ups (user):** (1) Home-only wider page (`max-w-7xl` via a route check in `App.tsx`) + cards pinned to the screen bottom (`justify-between`) — **reverted** ("not looking nice"); `App.tsx` is identical to git again. (2) Headline back to `md:text-6xl`, intro gap 20 px, section `md:gap-10` (40 px above the cards, as before); kept: one-row card headers, `md:py-4`, animations. Page height 667 px → fits 1280×670 (the user's laptop, Windows scaling 150 %), 1280×800, 1536×730; scrolls a few px at 1366×657 / 640.
  - **Verified (browser; pane hidden, so GSAP's clock was stepped by hand):** card opacities 0 0 0 0 → 0.56 0.18 0 0 → … → 1 1 1 1 at ~0.8 s, no inline styles left; hover on card 2: its line `scale 1`, the others `0 1`, icon tile ink, number orange (screenshot); phone 375 px: one column, no sideways scroll. Build + lint clean. **Not verified (user):** the look on the real screens; reduce motion uses the same `whenMotionAllowed` helper already tested in Task 6.4–6.5.

- **Phone detection check (2026-10-07, user: "very slow; a tilted or slightly far phone is not detected").**
  - **Measured:** one YOLO run ≈ 180 ms on the laptop (single WASM thread, preview browser) → with `PHONE_DETECT_INTERVAL_MS` 250 and no overlapping runs ≈ 1 result per ~430 ms (a phone is slower). Simulation with the real `phoneEvent.ts`, driver looking down the whole time: if YOLO sees the phone in 60 % of runs → phone use after a median **5.2 s** (not 1.5 s); 40 % → median 20 s, 52 % never within 20 s.
  - **Causes:** (1) **slow** = one missed YOLO run set `phoneVisible` false and restarted the 1.5 s timer; (2) **far** = the 640×480 frame is shrunk to 320×240 for the model (`imgsz` 320), so a phone ~1 m away is only ~20–30 px → low confidence; (3) **tilted** = COCO phones are mostly upright/handheld → lower confidence. (2) and (3) fell under `PHONE_CONFIDENCE` 0.4 (Ultralytics' default is 0.25). No sample photo with a phone was available, so (2)/(3) are reasoned, not measured.
  - **Fix:** `PHONE_HOLD_MS: 1000` — `LiveMonitor.tsx` keeps `lastPhoneSeenAt`; a phone seen in the last second still counts as visible. Simulation with the hold: 60 % → 1.5 s, 40 % → 2.0 s (laptop) / 2.3 s (phone). `PHONE_CONFIDENCE` 0.4 → **0.25**. The phone box drawing still shows only the latest YOLO result.
  - **False-alarm check:** official Ultralytics (`tools/yolo-venv`) with our `yolo11n.onnx`, imgsz 320, conf 0.25, on `bus.jpg` and `zidane.jpg` → no "cell phone" (other objects normal). A false phone alone gives no warning (phone use also needs looking away ≥ 1.5 s); "phone visible" adds at most 15 risk points (LOW).
  - **Not changed (options for later):** bigger model input (imgsz 480/640: sees far phones better but ~2–4× slower per run), multi-threaded ONNX Runtime (needs cross-origin-isolation headers on the dev server and Vercel), a phone-specific trained model (future work). Build + lint clean. **Not verified (user):** a real phone, tilted and at 1–1.5 m, on laptop and phone.

- **Task 6.13 ✅ (user decision, 2026-10-07): phone GPS removed for the time being; speed comes only from the speed slider.**
  - **Files changed:** `core/speed.ts`, `core/config.ts`, `core/settings.ts`, `core/signals.ts`, `core/trip.ts`, `core/warnings.ts` (comment only), `pages/LiveMonitor.tsx`, `pages/Settings.tsx`, `pages/TripReport.tsx`, `pages/Home.tsx`, `vite.config.ts` (comment only).
  - **Removed:** `speed.ts` Part 1 (`startGpsWatch` with `navigator.geolocation.watchPosition`, `haversineKm`, the accuracy filter and smoothing); config `GPS_MAX_ACCURACY_M` and `SPEED_SMOOTHING_SAMPLES`; the `SpeedSource` type and the `speedSource` / `gpsStatus` fields in `signals.ts`; `settings.speedSource` and its touch-device default; `Trip.settings.speedSource` (older saved trips may still contain it; it is ignored); `gpsRef` and the GPS `useEffect` in `LiveMonitor.tsx`; the "Speed source" card in Settings (with its MapPin / SlidersHorizontal icons); the "(GPS / simulated speed)" label in the Trip Report header.
  - **Changed:** the Live "Demo controls" panel is now **always shown** with the speed slider (0–160 km/h, starts at 0); "Simulate phone detected" still appears only with Demo mode on. Settings cards: Speed limit (+ quick buttons), Driver's seat, Voice warnings, Keep screen on, Demo mode, Your data. Home speed card: "Simulated speed compared with your speed limit.", tech line "speed slider · limit + 5 km/h · 3 s". `vite.config.ts` comment: phones only allow the camera on HTTPS.
  - **Unchanged:** `createSpeedMonitor` (overspeed = > limit + 5 km/h for ≥ 3 s, distance, average/max speed), the risk engine speed context and the red-light rule (speed < 5 km/h) — all now driven by the slider.
  - **Verified:** `npm run build` (tsc + vite) and `npm run lint` clean. In the browser: Settings shows Speed limit / Driver's seat / Your data with no speed-source option, even when old saved settings contain `speedSource: 'gps'`; Live shows the slider with Demo mode off, Simulate phone hidden, Speed tile hint "limit 60 · simulated", no "GPS" text; the real `speed.ts` module exports only `createSpeedMonitor`; slider 90 with limit 60 → overspeed after 3.0 s, 1 event, distance 0.149 km in 6 s.
  - **Not verified (user):** the change on the real laptop and phone.
- **Settings card evenness (2026-10-07, user request: "manage card evenness, move trip history to the left"):** after the GPS removal the columns were 361 px (left) vs 512 px (right). The "Your data" card (saved trips) moved to the end of the left column; titles now **Driving and data** | **Warnings and screen**. The grid no longer uses `md:items-start`, so both columns get the row height, and the right column has `md:[&>*:not(:first-child)]:flex-1`, so its 3 cards share the extra space. **Verified (1280×800):** both columns 158–659 px; right cards 150 / 150 / 150 px; phone 375 px: one column, natural heights, no sideways scroll. Build + lint clean.

- **Trip Report → PDF export (2026-10-07, user request; user chose browser print over jsPDF + html2canvas):**
  - **`TripReport.tsx`:** a **PDF** button (lucide `FileText`) before CSV / JSON; `exportPdf(trip)` sets `document.title` to `tripFileName(trip, 'pdf')` without `.pdf` (Chrome uses the title as the suggested file name), restores it on `afterprint`, calls `window.print()`. A print-only header line (`hidden print:block`); the button group is `print:hidden`. A `beforeprint` listener runs `gsap.globalTimeline.getChildren(true, true, false).forEach(t => t.progress(1))` so the count-up / score-ring animations end first (also for Ctrl+P). `tripStore.tripFileName` accepts `'pdf'`. `NavBar.tsx`: `print:hidden`.
  - **`index.css` `@media print`:** A4, 12 mm margins; white background + `print-color-adjust: exact`; `main` without padding / max-width; grid items `min-width: 0`; `break-inside: avoid` on the report cards; charts: `.recharts-responsive-container > div` gets `width: 100%; height: auto` (Recharts wraps each chart in a **0 × 0 px** measuring box — capping the chart at 100 % of that box made it 0 px = blank), `.recharts-wrapper` and its SVG `max-width: 100%; height: auto` (the SVG has a viewBox, so it scales down).
  - **Found while testing (headless Chrome `--print-to-pdf` of an example trip made with the app's own logger → `summarizeTrip` → `saveTrip`):** (1) numbers printed as 0 (count-up not finished) → beforeprint fix; (2) right edge cut off — charts keep the pixel width measured on screen (1080 px) and are not redrawn for paper → CSS fit; (3) first CSS attempts printed blank charts (the 0 × 0 box) → fixed as above; (4) giving the page paper width before printing so the charts redraw was tried and dropped (the charts did not redraw within 300 ms, and the screen layout at that width still differs from the print layout); (5) `width: 100%` (scaling small charts up) made them twice as tall and overlap → kept `max-width` only, so the two small charts print at their screen size.
  - **Verified:** final print = 2 pages; page 1 safety score 63, all statistics and event counts; page 2 the 3 charts drawn and inside the page, timeline; equal 34/35 pt margins; on screen: buttons PDF / CSV / JSON, menu visible, print header hidden, chart boxes unchanged; the PDF button suggests `drivesafe-trip-2026-10-07-2236` and restores the title. Build + lint clean. Test pages and the 2 example trips removed. **Not verified (user):** the print window on the real laptop and Android phone.

- **Bug fix (2026-10-07, reported by the user): looking up / down shown reversed.**
  - **Cause:** `headPoseFromMatrix` returned `pitch = atan2(r21, r22)`. MediaPipe's metric 3D space is right-handed with **y up** and the face looking at the camera (+z); nodding down tips the face's forward vector towards −y, i.e. `Rx(+θ)` → positive pitch. `attention.ts` (and the hint "pitch + = up") use + = up, so down ↔ up were swapped. The 04 Oct fix only flipped yaw (in `getHeadPose`). The landmark fallback (`(midY − nose.y)`, image y down) already had + = up. Consequence: looking down at a phone read as `up`, which is not in `phoneEvent.ts` LOOKING_AWAY → phone use could not trigger from looking down.
  - **Fix:** `pitch: -toDegrees(Math.atan2(r[2][1], r[2][2]))` in `headPoseFromMatrix`, with a comment. Calibration's neutral pose comes from the same function, so relative angles stay consistent.
  - **Verified (real `headPose` / `attention` / `phoneEvent`, column-major 4×4 matrices with translation z = −50):** Rx(+30) (forward 0, −0.5, 0.87) → pitch −30 → `down`; Rx(−30) → +30 → `up`; Ry(±40) → yaw ∓40 → `left` / `right` (unchanged); identity → `focused`; phone + `down` 2 s → phone use; fallback with the nose below centre → −23.6 → `down`. Build + lint clean. **Not verified (user):** live, with the real camera.

- **Push readiness re-check (2026-10-07, user asked "is it ready to push / deploy?"):** `.gitignore` already excluded the heavy, unneeded folders (`tools/` 1.0 GB Python venv + PyTorch model, `node_modules/` 383 MB, `dist/` 51 MB, `.claude/`). Added preventive rules: `*.tsbuildinfo`, `.vite/`, `coverage/`, `.env` / `.env.*`, `__pycache__/`, `*.pyc`, `venv/`, `.venv/`, `*.pt`, plus a note that `app/public/models/` (~51 MB) must stay committed (YOLO has no internet fallback). Upload = **76 files, ~53 MB**, largest 13.6 MB. A fresh copy of exactly those files: `npm ci` (0 vulnerabilities) + build + lint pass, `dist/models` complete. Remote `origin` = github.com/Navkaur-codes/driverdrowsiness, branch `main`. Claude did not commit or push.

### 6.7 Viva notes
Phase 6 viva notes go in [VIVA_NOTES.md](VIVA_NOTES.md) → "Phase 6".

---

## Final plan — Steps 1–10 (from 2026-11-19)

> The approved plan is [FINAL_PLAN.md](FINAL_PLAN.md). Work **one step at a time**; after each step update progress.md, this section, VIVA_NOTES.md and (for visible changes) USER_GUIDE.md, then wait for the user. Claude never commits or pushes.

### Step 1 — Fix A: continuous loud alarm at CRITICAL ✅ (2026-11-19)
- **`core/beep.ts`:**
  - `playBeep(frequency = 1000, durationMs = 400, volume = 0.3, type: OscillatorType = 'sine')` — the old calls work unchanged.
  - `startAlarm()` — does nothing if already running (`alarmTimer !== null`); otherwise plays one beep at once, then `setInterval` every `ON_MS + OFF_MS` (400 ms). Each beep is a square wave at `CRITICAL_ALARM_VOLUME`, alternating `CRITICAL_ALARM_HIGH_HZ` / `CRITICAL_ALARM_LOW_HZ`.
  - `stopAlarm()` — clears the interval; safe to call every frame.
- **`core/config.ts`:** `CRITICAL_ALARM_HIGH_HZ: 1400`, `CRITICAL_ALARM_LOW_HZ: 1000`, `CRITICAL_ALARM_ON_MS: 250`, `CRITICAL_ALARM_OFF_MS: 150`, `CRITICAL_ALARM_VOLUME: 0.6`.
- **`pages/LiveMonitor.tsx`:** right after `riskEngine.update` → `if (risk.shownLevel === 'CRITICAL') startAlarm() else stopAlarm()`; `stopAlarm()` in the main effect's cleanup.
- **`core/warnings.ts` `announce()`:** critical gives no beep any more (voice + banner unchanged); other warnings keep the 1000 Hz beep rules.
- **Rules:** the shown (hysteresis) level drives the alarm, so it starts after CRITICAL holds 1 s and stops 3 s after it falls; it ignores the voice setting.
- **Verified / not verified:** see progress.md → Final plan → Step 1.

### Step 2 — Fix B: the risk ring matches the shown level ✅ (2026-11-19)
- **Cause:** `RiskRing` drew the arc and number from `signals.riskScore` (instant), while the level word is `signals.riskLevel` = the engine's `shownLevel` (hysteresis 1 s up / 3 s down).
- **`components/RiskRing.tsx`:**
  - `LEVEL_BANDS: Record<RiskLevel, [min, max]>` built from `CONFIG.RISK_MEDIUM_FROM / RISK_HIGH_FROM / RISK_CRITICAL_FROM` → LOW 0–24, MEDIUM 25–49, HIGH 50–74, CRITICAL 75–100.
  - `scoreInLevelBand(score, level)` = `Math.round(score)` clamped into the band (rounded first, so MEDIUM 49.6 shows 49, not 50).
  - `shownScore` is used for the arc length, the centre number and the aria-label.
- **Display only:** nothing else reads `shownScore`; the logger, trip data, Trip Report charts and safety score keep the real `riskScore`.
- **Verified / not verified:** see progress.md → Final plan → Step 2.

### Step 3 — Supabase database ✅ (2026-11-19)
- **Keys:** `app/.env` (git-ignored) holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (publishable key). Claude never reads them aloud or types credentials. Without them `db.ts` creates no client and the app is offline-only.
- **`supabase/schema.sql`** (run by the user in the SQL Editor; safe to re-run):
  - `participants` (id, code, glasses, beard, head_covering, notes), `sessions` (id, participant_id → participants, device, lighting, lux, eyewear, passenger, created_at), `trips` (id, session_id → sessions or null, started_at, ended_at, totals jsonb, summary jsonb), `trip_events` (id = trip id + "-" + index, trip_id → trips, type, start_s, end_s, duration_s, speed_kmh, max_risk, message), `test_trials` (id, session_id, trial, detector, expected, detected, cue_t, event_t, delay_s), `test_results` (id, session_id or condition, detector, tp, fp, fn, tn, accuracy, precision, recall, f1, mean_delay).
  - All ids are **text made by the app** (`createTripId()`), so a re-sent row is ignored, never duplicated. `end` is an SQL keyword → `start_s` / `end_s` / `duration_s`.
  - RLS on for all tables; the `anon` role has SELECT + INSERT policies only (no UPDATE / DELETE).
- **`core/db.ts`:**
  - Row types `ParticipantRow`, `SessionRow`, `TripRow`, `TripEventRow`, `TestTrialRow`, `TestResultRow` (same column names as the SQL).
  - Queue: localStorage `drivesafe-db-queue` = `{ table, row }[]`. Save helpers (`saveParticipant`, `saveSession`, `saveTripToDb(trip, sessionId)`, `saveTestTrials`, `saveTestResults`) add to the queue, then call `syncQueue()` without waiting. `saveTripToDb` queues the trip before its events.
  - `syncQueue()`: one run at a time; uploads `queue[0]` with `upsert(row, { onConflict: 'id', ignoreDuplicates: true })`; on success removes it; on status 400 / 409 moves it to `drivesafe-db-rejected` and continues; on any other error stops (rows wait). `startDbSync()` (called in `main.tsx`) = sync once + on `window 'online'`.
  - Load helpers `loadParticipants`, `loadSessions(participantId?)`, `loadDbTrips(sessionId?)`, `loadTripEvents(tripId)`, `loadTestTrials(sessionId?)`, `loadTestResults(sessionId?)` → cloud rows + queued rows not yet uploaded; on error / offline → queued rows only.
- **`pages/LiveMonitor.tsx`:** after `saveTrip(result)` → `saveTripToDb(result, null)` (null = not a test session; Step 5 will pass the session id).
- **Unchanged:** `tripStore.ts` / History stay in localStorage. Samples are not uploaded. "Delete all trips" deletes local copies only.
- **Verified / not verified:** see progress.md → Final plan → Step 3.

### Step 4 — Session logs saved as project files ✅ (2026-11-19)
- **`app/vite.config.ts` → `saveLogEndpoint()`** (`apply: 'serve'`, so dev / dev:phone only):
  - `POST /api/save-log` with JSON `{ participant, sessionId, files: { 'session.json': text, 'trials.csv': text, ... } }`.
  - Writes to `<project>/evaluation/results/<participant>/<sessionId>/` (`PROJECT_ROOT` = one level above `app/`). Replies `{ ok: true, folder, written }`.
  - Rules: `isSafeName` = `/^[A-Za-z0-9_-]{1,64}$/` for both folder names (else 400); only `LOG_FILES` (the 5 names) are written; body over `MAX_LOG_BYTES` (20 MB) → 413; non-POST → 405.
- **`core/sessionLog.ts`:**
  - `SessionLog` = `{ participant: ParticipantRow, session: SessionRow, trip: Trip | null, trials: TestTrialRow[], results: TestResultRow[] }`.
  - `buildSessionLogFiles(log)` → `session.json` (participant, session, trip settings / calibration / totals / summary), `trials.csv`, `events.csv` (`tripEventRows`, same columns as `trip_events`), `samples.csv` (`tripToCsv`), `results.csv`.
  - `saveSessionLog(log)` → POST; if the reply isn't `{ ok: true }` JSON (no dev server, Vercel, no connection) → `downloadFile` for each file as `drivesafe-<participant>-<session>-<file>`. Returns `'project' | 'download'`.
- **Small exports:** `tripEventRows(trip)` in `db.ts` (used by `saveTripToDb` and events.csv); `csvCell` in `tripStore.ts`.
- **Not called yet** — Step 5 calls it at the end of a test session.
- **Verified / not verified:** see progress.md → Final plan → Step 4.

### Step 5 — Test mode ✅ (2026-11-19)
- **`core/testMode.ts`:**
  - `TEST_SCRIPT: ScriptTrial[]` (19 trials, FINAL_PLAN 7.3): `{ trial, detector, expected: 'yes' | 'no' | 'HIGH', cue, seconds, overspeed? }`. `'HIGH'` = level HIGH or CRITICAL expected.
  - Fixed timeline: `REST_SECONDS` (5) before each trial; `SCRIPT_SECONDS` = 287.
  - `createTestRunner()`: `update(nowMs, tripStartMs)` → `TestStatus { index (-1 = rest), nextIndex, trial, newCue, secondsLeft, done }`; records each trial's `cueT` / `endT` in **seconds since the trip start** (same time base as the events). `finish()` closes an open trial (stopped early).
  - `testSpeedKmh(trial, limit)`: overspeed trials `limit + OVERSPEED_TOLERANCE_KMH + 15`; otherwise `max(STOPPED_SPEED_KMH + 10, limit − 20)`.
  - `speakCue(text)`: `speechSynthesis.cancel()` then speak (the cue starts at once; the text is also on screen).
  - `testTrialRows(sessionId, records)` → `test_trials` rows, id `<sessionId>-<index>`; `detected`, `event_t`, `delay_s` = null (Step 6).
  - Prepared session (localStorage `drivesafe-test-session`): `{ enabled, participant, conditions: { device, lighting, lux, eyewear, passenger } }`; `createSessionRow()`.
- **`components/TestSetup.tsx`** (Settings → Research): Test mode switch; participant drop-down (`loadParticipants()`) + add by code (`/^[A-Z0-9_-]{1,12}$/`, upper-cased, unique, because it becomes the log folder name) with glasses / beard / head covering / notes; session conditions. Saves at once.
- **`pages/LiveMonitor.tsx`:**
  - `testSetup` (read once) → `TestBar` replaces `TripBar`: before = participant + conditions + "Start test session"; during = "Calibrating" → "Trial n of 19" + cue (large) / "Rest — Next: …" + seconds left + Stop.
  - `startTrip`: creates the sessions row and queues participant (again; duplicates ignored) + session.
  - Loop: once calibration is `done` / `failed`, `runner.update()` each tick; `newCue` → `speakCue`; `done` → `finishTrip(true)`. Speed = `testSpeedKmh(testTrial, limit)` instead of the slider.
  - `finishTrip`: `saveTripToDb(result, session.id)`, `saveTestTrials(rows)`, `saveSessionLog({ ..., results: [] })`.
  - Performance: `current.frameMs` = time from the tick start to after the warnings; `current.yoloMs` = each YOLO run; `numFaces` / `faceX` from `detectDriverFace`.
  - Warning delay: `announce(warning, voice, () => trip?.logger.noteSpeechStart(warning.time, performance.now()))`.
- **Logger / trip:** samples + `fps, frameMs, yoloMs, numFaces, faceX` (optional in the type: old trips lack them); warning events + `speechDelay` (s); `totals.performance` = `{ avgFps, avgFrameMs, avgYoloMs, multiFacePercent }` (averages of the samples).
- **Database:** `trip_events.speech_delay_s`, `test_trials.end_t` (in `schema.sql` as `alter table ... add column if not exists`). `syncQueue` sets a row aside only for PostgreSQL error classes 22 / 23.
- **Verified / not verified:** see progress.md → Final plan → Step 5.

### Step 6 — Metrics + Results page ✅ (2026-11-19)
- **`core/testMetrics.ts`** (pure):
  - `DETECTOR_EVENT`: drowsiness → eye_closure, yawning → yawn, attention → distraction, phone → phone_use, overspeed → overspeed. `DETECTORS` adds 'risk'.
  - `scoreTrial(trial, trip)`: window `[cue_t, end_t + TEST_MATCH_TOLERANCE_SECONDS]`; first event of the type with `start` in the window → `detected 'yes'`, `event_t`, `delay_s = start − cue_t`, `warning_delay_s = warning.start + speechDelay − event.start` (first warning after the event in the window whose `warningType` is in `DETECTOR_WARNINGS[detector]` — the detector's own warning or critical; yawning → mild; events without a type = older trips accept any). Risk: `detected` = highest `riskLevel` in the window's samples, `event_t` = first HIGH+ sample.
  - `isPositive` (expected ≠ 'no'), `wasDetected` (risk: ≥ HIGH). `metricsFor(trials)` → TP/FP/FN/TN, accuracy, precision, recall, F1 (= 2TP / (2TP + FP + FN)), FPR, FNR, delay + warningDelay (`MeanSd` of the TPs); `null` when a value can't be calculated.
  - `sessionResultRows(sessionId, trials)` → `test_results` rows, id `<session>-<detector>`. `riskTable`, `meanSd` (sample SD), `percent`, `formatMeanSd`.
- **`pages/LiveMonitor.tsx` finishTrip (test session):** `testTrialRows(...).map(scoreTrial)` → `saveTestTrials`, `sessionResultRows` → `saveTestResults`, both into `saveSessionLog`.
- **Driver selection:** `SessionConditions.driverSide` (TestSetup, shown when a passenger is ticked) → `sessions.driver_side`. Each frame in such a session: `current.driverCorrect = isSeatSideFace(face, side)` when 2+ faces (right seat = smallest nose x, as `pickDriverIndex`). Logger: `performance.driverCorrectPercent`.
- **`pages/TestResults.tsx`** (`/results`, lazy) — **simplified 2026-11-20:** `loadTestTrials()` → one table, a row per detector (`metricsFor` of that detector's trials) + an **Overall system** row (`metricsFor(all trials)`), then 4 cards (overall accuracy / precision / recall / F1) and a CSV download. Nothing else; read-only. *(Earlier version, removed:)* loaded participants, sessions, trials and trips (`db.ts` load helpers); `buildView(data, filters, dimension)` (exported for tests) returns the summary, tables (`{ name, title, note?, columns, rows }` — the same object is rendered and exported as CSV) and chart data. Save all → `saveResultFiles` → `POST /api/save-results` (vite.config.ts; names `/^[a-z0-9_-]{1,40}\.csv$/`) → `evaluation/results/summary/`, else download.
- **DB:** `sessions.driver_side`, `test_trials.warning_delay_s`; `totals.performance.avgSpeechDelayS`.
- **Verified / not verified:** see progress.md → Final plan → Step 6.

### Fix — speech in test mode (2026-11-22)
- **`core/warnings.ts`** is the only place that talks: `speakInterrupting(u)` (if something is speaking: `cancel()`, then speak after `CONFIG.SPEECH_RESTART_DELAY_MS`; newer interrupting messages replace waiting ones), `speakAfterCurrent(u)` (queue after the current message, keeping order behind a waiting one), `speakCueText(text)` (cue: interrupts warnings, sets `cueSpeaking` until `onend` / `onerror` or `CUE_MAX_SPEAK_SECONDS`), `stopSpeech()` (cancel + clear the waiting list; used by the Live page cleanup and the warning test).
- **`announce()`:** `cueSpeaking` → `speakAfterCurrent`, else `speakInterrupting`. `onSpeechStart` (logger speech delay) still fires at the real voice start.
- **TestBar rest text:** "Get ready for the next trial…" (the next cue is not shown early).
- **Verified / not verified:** see progress.md → Final plan → Fix — warnings out of sync.

### Step 8 — The 3 enhancements ✅ (2026-11-19)
- **Camera alert:** `faceTracker.frameBrightness(video)` (32 × 24 canvas, luma `0.299R + 0.587G + 0.114B`). LiveMonitor: every `BRIGHTNESS_CHECK_MS` → `current.brightness`; `lastFaceSeenAt`; `current.cameraProblem` = 'dark' (< `DARK_BRIGHTNESS_LIMIT`) / 'no_face' (≥ `FACE_LOST_ALERT_SECONDS`) / null. `warnings.ts`: new `WarningType` 'camera' (PRIORITY after drowsy; in EPISODE_TYPES); active when `cameraProblem !== null`. "Camera" tile.
- **Head tilt:** `headDown = pose.pitch < −EYE_CHECK_MAX_DOWN_PITCH_DEG` → `eyeMonitor.update(null, ...)` like `headTurned`.
- **Blink rate:** `ear.ts` — on reopening, a closure ≤ `BLINK_MAX_SECONDS` → `blinkCount++` + time; `blinkRate` = blinks in the last `BLINK_RATE_WINDOW_SECONDS` × 60 / window. Signals `blinkCount`, `blinkRate`; "Blinks" tile; samples `blinkRate`, `brightness`.
- **Verified / not verified:** see progress.md → Final plan → Step 8.
