# docs/CLAUDE.md — DriveSafe AI Project Guide (progressive)

> **How this file works**
> - The root `CLAUDE.md` holds the fixed global development rules. Always follow it.
> - **This file** is the *project* guide. It grows phase by phase: a new "Phase N" section is added when that phase starts and updated as work happens.
> - `docs/progress.md` is the checklist/status tracker, updated after every completed task.
> - `docs/PLAN.md` is the full approved plan (architecture, risk engine, warnings, fallback table).
> - `docs/VIVA_NOTES.md` holds the viva notes: plain-language explanations and likely examiner questions with answers, one section per phase. Add to it whenever something is built.
> - Only write what is actually built. Planned items are marked *(planned)*; items checked by a real test are marked *(verified)*.

---

## 0. Project Context (fixed)

**DriveSafe AI** is a 4th-year CSE major project. It extends the minor project `drowsyfinal.py`, which used Python + OpenCV + MediaPipe Face Mesh + EAR with a fixed 0.3 threshold, 15 consecutive frames and a fixed beep.

DriveSafe AI is a **mobile-first web app** (it also runs on a laptop) with these parts:
- **Fatigue and attention (MediaPipe):** EAR, eye closure, PERCLOS, MAR/yawning, head pose.
- **Phone detection:** pretrained YOLO detects the phone *object*.
- **Speed:** GPS overspeed against a user-set limit, with a slider for demos.
- **Decision:** a rule-based multimodal risk engine with four levels (LOW / MEDIUM / HIGH / CRITICAL).
- **Warnings:** adaptive voice warnings.
- **Output:** trip report, history and CSV/JSON export.

**Deadline:** all must-have features working by **2026-10-04**. The research evaluation is future work.

**Positioning statement:** *"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, GPS-based speed monitoring, multimodal risk assessment, and adaptive voice warnings."*

### Approved tech stack (ask the user before adding anything else)
- **App:** React + TypeScript + Vite + Tailwind CSS + lucide-react + react-router-dom
- **Face:** `@mediapipe/tasks-vision` FaceLandmarker
- **Phone:** pretrained YOLO11n/YOLOv8n → ONNX (imgsz 320) → `onnxruntime-web` (WASM), class 67 "cell phone" only
- **Speed:** Geolocation API + simulation slider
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
  src/core/               # pure logic (no React): config, camera, faceTracker, ear, mar, headPose,
                          # attention, phoneDetector, phoneEvent, speed, riskEngine, warnings, logger, tripStats
  src/pages/              # Home, LiveMonitor, TripReport, History, Settings
  src/components/         # CameraView, MetricTile, StatusChip, RiskRing, AlertBanner, charts
  src/animations/         # small GSAP helpers (Phase 6)
docs/
  CLAUDE.md               # this file (progressive project guide + viva notes)
  progress.md             # checklist + status (update after every task)
  PLAN.md                 # approved full plan
  VIVA_NOTES.md           # viva explanations + Q&A, per phase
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
  - **Cleanup:** removed the template demo files (`App.css`, `src/assets/*`, `public/icons.svg`); title set to "DriveSafe AI"; `App.tsx` is a temporary "Setup OK" page.
  - **Dev preview:** `.claude/launch.json` at the project root runs `npm run dev --prefix app`.
  - **Verified:** `npm run build` passes (tsc + vite). The dev server starts and serves the page over HTTPS at `https://localhost:5173`, and the network URL `https://192.168.1.11:5173` is shown.
  - **Not verified yet:** the visual page in a browser (the in-app browser preview was blocked by a policy check) and phone access. The user should test both.
- **User rule:** do **not** use git in this project (no init/commit).
- **Task 1.3 ✅:**
  - **Routing:** `main.tsx` wraps the app in `BrowserRouter`. `App.tsx` holds `NavBar` + `<Routes>` for `/`, `/live`, `/report`, `/history`, `/settings`.
  - **`NavBar.tsx`:** one component. On phones it is a fixed bottom tab bar (icons + labels). From the `md` width up it becomes a top bar with the "DriveSafe AI" brand. The active link is green.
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
| 3.5 | GPS speed: watchPosition, smoothing, accuracy filter, haversine distance/fallback speed, overspeed events + durations; simulation source | `src/core/speed.ts` | ✅ (real GPS to test on the phone) |
| 3.6 | Settings: speed limit, speed source (GPS / Simulation), demo mode; saved in localStorage | `src/core/settings.ts`, `src/pages/Settings.tsx` | ✅ |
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
4. Keep candidates whose **class 67 ("cell phone")** score ≥ `PHONE_CONFIDENCE` (0.4) → simple **NMS** (IoU 0.45) → convert back to normalised video coordinates (0–1).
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
| `PHONE_CONFIDENCE` | 0.4 | Minimum YOLO score to accept a phone box |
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
  - unknown speed (no GPS fix) → no change (treated as moving, the safe choice).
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
      - GPS unknown → no speed factor (40);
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
    - critical → two 1200 Hz beeps;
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
       - Unknown speed (no GPS fix) counts as moving (safe side). Drowsy, overspeed, critical and mild are unchanged.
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
- Vite also bundles an unused second copy of the ORT `.wasm` into `dist/assets` (+14 MB). Optional cleanup later.
- The build prints a "chunk > 500 kB" size warning (JS is 168 kB gzipped). Not an error.
- A deployed HTTPS URL removes the self-signed certificate warning, so camera and GPS work directly on phones.

**Not verified (user):** the actual Vercel deployment and opening the live URL on laptop + phone.

## Phase 5 — Trip Logging, Report & History
*(Section is added when Phase 5 starts.)*

## Phase 6 — GSAP Polish + Final Testing + Docs
*(Section is added when Phase 6 starts.)*
