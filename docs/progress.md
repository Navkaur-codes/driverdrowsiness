# DriveSafe — Project Progress

**Driver Drowsiness Detection System 2.0**

> **Read this first in every new chat.** This file tracks what is done, what is next, and what to say in the viva.
> Full plan: [PLAN.md](PLAN.md) · Project guide (per phase): [CLAUDE.md](CLAUDE.md) · Viva notes: [VIVA_NOTES.md](VIVA_NOTES.md) · User guide: [USER_GUIDE.md](USER_GUIDE.md) · Global rules: [../CLAUDE.md](../CLAUDE.md)

---

## 1. The project in one paragraph

My minor project was a Python program that watched the driver's eyes through a webcam (using MediaPipe face landmarks). It used the **EAR (Eye Aspect Ratio)** to beep if the eyes stayed closed for 15 frames.
For the major project I am turning it into **DriveSafe — Driver Drowsiness Detection System 2.0**, a web app that runs on a **phone (mounted on the dashboard) or a laptop**. It does five things:
1. Checks for **drowsiness** (eyes closing, yawning).
2. Checks whether the driver is **looking at the road** (head direction).
3. Uses **YOLO** to see if a **mobile phone** is in view while the driver looks down.
4. Checks for **overspeeding** using a **speed slider** (simulated speed; phone GPS removed for now, 07 Oct).
5. Combines all of this into one **risk level** (LOW / MEDIUM / HIGH / CRITICAL) and **speaks a warning** that fits the situation.

After the trip it shows a **safety report**.

**Positioning statement (use this in the presentation):**
*"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, speed monitoring against a user-set limit, multimodal risk assessment, and adaptive voice warnings."*

**Original target:** **2026-10-04** (Phases 1–4 met it). Phase 5 done 06 Oct; Phase 6 done 06–07 Oct (only the user's real-camera run is left).

---

## 2. Overall status

Status key: ⬜ Not started · 🟡 In progress · ✅ Done · ⚠️ Done using fallback

| # | Phase | What it means in simple words | Target time | Status |
|---|---|---|---|---|
| 0 | Planning & docs | Make the plan, this progress file and CLAUDE.md | 03 Oct, ~10 min | ✅ |
| 1 | Foundation + camera + EAR | Create the web app, open the camera, bring the minor-project eye logic into it | 03 Oct, ~2.5 h | ✅ |
| 2 | Yawning + head direction | Detect yawns and whether the driver is looking away from the road | 04 Oct, ~2.5 h | ✅ |
| 3 | Phone (YOLO) + speed (GPS; GPS removed 07 Oct, slider only) | Spot a phone in the camera, read the speed and catch overspeeding | 04 Oct, ~3 h | ✅ |
| 4 | Risk engine + voice warnings | Join everything into one risk level and speak the right warning | 04 Oct, ~2 h | ✅ |
| 5 | Trip log + report + history | Record the trip, show the safety report, save past trips, export data | 06 Oct | ✅ |
| 6 | Animations + final testing + docs | Make the UI smooth with GSAP, test everything, prepare the viva material | 06–07 Oct | ✅ (user's real-camera run pending) |
| F | Final plan ([FINAL_PLAN.md](FINAL_PLAN.md)) Steps 1–10 | Two fixes, database, test mode, results page, enhancements, evaluation | from 19 Nov | 🟡 Steps 1–6 + 8 ✅ (user checks pending); 7, 9 = user; 10 left out |

---

## 3. Phase details

### Phase 0 — Planning & Docs ✅

- [x] Read the minor project code (`drowsyfinal.py`) and understand how it works
- [x] Decide the final scope, tech stack and architecture (see [PLAN.md](PLAN.md))
- [x] Create `docs/progress.md` (this file), the global `CLAUDE.md` (fixed rules) and `docs/CLAUDE.md` (project guide, grows phase by phase)
- [x] Save the approved plan as `docs/PLAN.md`
- [x] Create `docs/VIVA_NOTES.md` (viva explanations + Q&A, per phase)
- [x] Write the Phase 1 section in `docs/CLAUDE.md` and the Phase 1 viva notes

---

### Phase 1 — Foundation + Camera + EAR Baseline ✅

**What we are building:**
A new web app (React) that opens the phone/laptop camera and shows the live video. Inside it, the same eye-closing logic as the minor project runs using MediaPipe, so the minor project now "lives" inside the new app.

**Why it is needed:**
Everything else (yawning, phone, risk, report) is built on top of this. It also proves the major project is a real extension of the minor project.

**Checklist:**
- [x] **Move the old code** — put `drowsyfinal.py` into the `baseline/` folder so the minor project stays safe and can be shown in the viva.
- [x] **Create the app** — make a new React + TypeScript project with Vite (the tool that runs the website on our computer).
- [x] **Add Tailwind CSS** — a quick way to style the pages so they look modern (first a dark look; replaced by a light "paper and ink" theme in Phase 6).
- [x] **Turn on HTTPS for the phone** — phones only allow camera and GPS on secure (https) pages, so we add a small plugin (`basic-ssl`). *(GPS removed 07 Oct; now only the camera needs it.)*
- [x] **Create the 5 pages (empty for now)** — Home, Live Monitoring, Trip Report, History, Settings, with a menu to move between them (bottom tab bar on phones, top bar on laptops).
- [x] **Open the camera** (`camera.ts`) — ask permission and show the front camera like a mirror. If it fails, show a clear message with a "Try again" button. *(Error screen checked; live feed to be confirmed on laptop + phone.)*
- [x] **Show FPS** — frames per second, which tells us how fast the app is running.
- [x] **Settings file** (`config.ts`) — one place that holds all numbers (thresholds, timings) so they are easy to change and explain.
- [x] **Shared notice board** (`signals.ts`) — one `DriverSignals` object where every detector writes what it found; later the risk engine, warnings and logger read from it.
- [x] **Load MediaPipe Face Landmarker** (`faceTracker.ts`) — the same face-point technology as the minor project, now running inside the browser. Model files are stored inside the app, so it works offline. *(Model loading checked; face detection on live camera to be confirmed.)*
- [x] **Pick the driver's face** — if more than one face is visible, choose the biggest (closest) face. *(06 Oct: the minor project's left/right choice was added to Settings as "Driver's seat" — see Phase 6.)*
- [x] **EAR calculation** (`ear.ts`) — measures how open the eyes are, using the *same formula and same eye points* as the minor project. *(Checked: gives exactly the same numbers as the Python minor-project code.)*
- [x] **Eyes-closed timer** — instead of counting 15 frames, count **seconds** (e.g. eyes closed ≥ 1.5 s = drowsy). This works the same on slow and fast phones. *(Checked with simulated 30 FPS and 10 FPS: same result.)*
- [x] **PERCLOS** — the percentage of time the eyes were closed in the last 60 seconds. A standard tiredness measure. *(Checked: 15 s closed out of 60 s = 25 %.)*
- [x] **Live screen v1** — show the camera with face points drawn on it, a status (No face / Awake / Eyes closed / DROWSY!), tiles for EAR, eyes-closed time, PERCLOS, drowsy events and FPS, and play a simple beep while drowsy *(Phase 6: now 15 tiles in 4 groups; FPS moved to a status line)*. *(Layout checked on phone + laptop size; live behaviour to be tested with a real camera.)*

**How we test it:**
- Open the app on the laptop → camera shows and the EAR number changes when blinking.
- Close the eyes for 2 seconds → the status turns **Drowsy** and the beep plays.
- Open the app on the phone (`https://<laptop-ip>:5173`) → the same thing works.

**Fallback if stuck:**
- If the camera fails, use any available camera and show a clear permission message.
- If MediaPipe won't load from local files, load it from the official CDN link.

**Viva talking points:**
- "Phase 1 brings my minor project's EAR logic into a modern web app that runs on phones too."
- "I changed frame counting to time counting, so detection behaves the same at any FPS."
- "I added PERCLOS, a standard fatigue measure used in driver-monitoring research."

**Notes / what actually happened:**
- Built the React + Vite web app with HTTPS for phones (laptop uses http://localhost, so there is no certificate warning).
- MediaPipe FaceLandmarker runs from files stored inside the app (works offline), picking the largest face as the driver.
- EAR gives exactly the same numbers as the Python minor project; drowsiness is now measured in seconds (1.5 s) instead of 15 frames, and PERCLOS was added.
- Live screen: face points over the video, status label, tiles (EAR, eyes-closed time, PERCLOS, drowsy events, FPS) and a placeholder beep. *(Phase 6: now 15 tiles in 4 groups; FPS moved to a status line.)*
- **The user tested it on 2026-10-03 and reported that everything works.** EAR_THRESHOLD stays at 0.3.

---

### Phase 2 — Yawning + Head Direction (Attention) ✅

**What we are building:**
Detect **yawns** using the mouth points (MAR), and detect **where the driver is looking** (straight, left, right, down) using the head angle from MediaPipe.

**Why it is needed:**
Yawning is an early sign of tiredness, before the eyes start closing. Looking away from the road for more than 2 seconds is one of the biggest causes of accidents.

**Checklist:**
- [x] **New settings + notice-board fields** — added the Phase 2 numbers to `config.ts` (yawn, calibration and head-angle limits) and the new fields to `DriverSignals` (MAR, yawns, head angles, attention, calibration).
- [x] **MAR calculation** (`mar.ts`) — Mouth Aspect Ratio, which measures how wide the mouth is open (like EAR, but for the mouth). *(Checked with known test points.)*
- [x] **Yawn detection** — mouth wide open for ≥ 1.5 seconds = one yawn. Count yawns, how long they last, and yawns per 10 minutes. *(Checked with simulated data: 1 s open = no yawn, 2 s = 1 yawn, same at 30 and 10 FPS. Live check comes with the screen update.)*
- [x] **Quick calibration at start** (3 seconds) — the driver looks at the road normally; the app remembers their normal eye opening, mouth and head position. Different people have different eye sizes, so this makes detection personal: eye limit = 75 % of their normal EAR. If it fails (no face, eyes closed), the fixed default limits are used. A **Recalibrate** button repeats it. *(Logic checked with simulated data; live check pending.)*
- [x] **Head angle** (`headPose.ts`) — get yaw (left/right turn), pitch (up/down nod) and roll (tilt) from MediaPipe's face matrix. Backup: a rough estimate from the nose position if the matrix is missing. *(Checked with known angles; which way is + or − to be confirmed live.)*
- [x] **Attention state** (`attention.ts`) — decide: Focused / Looking left / Looking right / Looking down / Looking up / Away (no face). *(Checked with test angles.)*
- [x] **Distraction timer** — if the driver looks away from the road for ≥ 2 seconds, count it as one distraction event. Quick mirror checks (< 2 s) are not counted. The longest glance is also remembered. *(Checked: 1 s glance = 0 events, 3 s = 1 event, same at 30 and 10 FPS.)*
- [x] **Attention score** — how much of the time the driver was looking at the road. *(Checked: looking at the road 8 of 10 s = 80 %.)*
- [x] **New tiles on the Live screen** — MAR, yawns, head angles (yaw/pitch), where the driver is looking, distraction events and attention score. The status label now also shows **YAWNING** and **DISTRACTED!** (the most serious state wins). *(Layout checked; live test pending.)*
- [x] **Live test of Phase 2** — calibrate, yawn, look left/right/down, check the numbers and directions are correct. *(User tested 04 Oct: everything works.)*

**How we test it:**
- Yawn → the yawn count goes up by 1.
- Look left, right or down for 3 seconds → a distraction event is counted and the state shows the correct direction.
- Quick glances (< 2 s) are **not** counted.

**Fallback if stuck:**
- Calibration problems → use the fixed thresholds from `config.ts`.
- The head-angle matrix gives strange values → use a simple estimate from the nose position compared to the eyes.

**Viva talking points:**
- "MAR is the mouth version of EAR, so it is a natural extension of my minor project."
- "Calibration makes thresholds personal instead of one fixed value for everyone."
- "Eyes off the road for more than 2 seconds is a known high-risk behaviour, so I use 2 s as the distraction limit."

**Notes / what actually happened:**
- Added MAR + yawn detection (mouth open ≥ 1.5 s = 1 yawn), head angles from the MediaPipe matrix (with a nose-position backup), attention state (Road/Left/Right/Down/Up/Away), distraction events (≥ 2 s away) and an attention score.
- Added a 3-second personal calibration (eye limit = 75 % of normal EAR, mouth limit from normal MAR, head "road" position) with a safe fallback to fixed limits and a Recalibrate button.
- Live screen: 12 tiles *(Phase 6: now 15 tiles in 4 groups; FPS moved to a status line)*; the status shows the most serious state (DROWSY > DISTRACTED > YAWNING).
- **The user tested it live on 2026-10-04:** calibration, yawns, distraction events and drowsiness work.
- **Fix (04 Oct):** looking RIGHT showed "Left". Cause: MediaPipe measures the head in the camera image, which is not mirrored, so the driver's right is the image's left. Fixed by flipping the left/right (yaw) sign in one place (`getHeadPose` in `headPose.ts`). *(User re-tested 04 Oct: works.)*
- **Not changed:** leaving the camera view for ≥ 2 s also counts as a distraction ("Away"); Phase 5 Start Trip will reset counters.

---

### Phase 3 — Phone Detection (YOLO) + Speed (GPS) ✅

> **07 Oct 2026 — phone GPS removed (user decision, for the time being).** Speed now comes only from the speed slider; the GPS items below are kept as the record of what was built and tested in Phase 3.

**What we are building:**
Use a **ready-made (pretrained) YOLO model** to find a mobile phone in the camera image. Use the phone's **GPS** to read the speed and warn when it is above the limit the user sets.

**Why it is needed:**
Phone use and overspeeding are two major causes of accidents. They are also new "senses" that the minor project didn't have, which makes the system **multimodal**.

**Checklist:**
- [x] **New settings + notice-board fields** — added the phone and speed numbers to `config.ts` and the new fields to `DriverSignals`.
- [x] **Get the YOLO model** — converted the pretrained YOLO11n model to ONNX format with one Python command (no training needed), in a separate Python environment (`tools/yolo-venv`) so the main Python stays untouched. Saved as `app/public/models/yolo11n.onnx` (10 MB). Checked: class 67 = "cell phone". Also installed `onnxruntime-web` (runs the model in the browser) and stored its files inside the app.
- [x] **Run YOLO in the browser** (`phoneDetector.ts`) — using ONNX Runtime Web, about 4 times per second (every 250 ms) (not every frame, to keep the app fast). *(Model loads in the browser in about 2 s; one detection takes about 100 ms on the laptop. Checked against the official Ultralytics Python code on a sample photo: same objects found, box positions within 1 %.)*
- [x] **Keep only "cell phone"** — YOLO knows 80 objects; we only use class 67, "cell phone". Duplicate boxes for the same phone are removed (NMS). *(No false phone in the test photo; a real phone is tested with the camera later.)*
- [x] **Draw the phone box** on the camera view — orange box with "phone NN%" (the label is flipped back so it reads correctly on the mirrored video). *(To be checked with a real phone.)*
- [x] **Phone-use rule** (`phoneEvent.ts`) — the phone is visible **AND** the driver is looking down/away **AND** this lasts ≥ 1.5 s → "possible phone use". (YOLO only finds the phone; MediaPipe tells where the driver looks; the rule combines both.) *(Checked with simulated data: phone + looking at the road = no event; looking down without a phone = no event; phone + down 2.5 s = 1 event.)*
- [x] **"Simulate phone" switch** (demo mode) — pretend a phone is detected, so the whole warning chain can be shown even if YOLO is slow. Shown on the Live page when Demo mode is on. *(Checked in the browser: switch on + driver looking away → PHONE! and 1 phone-use event.)*
- [x] **Read GPS speed** (`speed.ts`) — use the browser's location feature to get speed in km/h, smoothed (average of the last 5 readings) so it doesn't jump around. Inaccurate readings (worse than 50 m) are ignored. If the phone gives no speed, it is calculated from the distance between two GPS points. *(Checked with fake GPS data; real GPS to be tested on the phone.)* *(removed 07 Oct)*
- [x] **Distance travelled** — speed × time, added up continuously (works the same for real GPS and the demo slider). Also average and max speed. *(Checked: 60 km/h for 1 minute = 1.00 km.)* *(GPS part removed 07 Oct; the slider part is unchanged)*
- [x] **Settings page** — the user sets their **speed limit** (10–200 km/h, default 60), chooses the **speed source** (Phone GPS or Simulation slider; phones start on GPS, laptops on Simulation) and turns **Demo mode** on/off. Saved in the browser, so it is remembered. *(Checked: values are remembered after reload; an invalid limit is rejected.)* *(speed source option removed 07 Oct)*
- [x] **Overspeed rule** — speed > limit + 5 km/h for ≥ 3 seconds → overspeed event, and record how long it lasted. Also the total overspeed time. *(Checked: 64 km/h with a 60 limit = OK; 70 km/h for 5 s = 1 event.)*
- [x] **Speed slider** (demo mode) — a laptop has no GPS, so a slider (0–160 km/h) lets us set a fake speed for testing and the demo. Shown when the speed source is Simulation. *(Checked in the browser: 80 km/h with a 60 limit → OVERSPEED after 3 s, 1 event.)* *(07 Oct: GPS removed — the slider is now the only speed and is always shown)*
- [x] **Live screen update** — new tiles for Phone, Phone use, Speed, Overspeed and Distance; the status now also shows **PHONE!** and **OVERSPEED!** (priority: Drowsy > Phone > Distracted > Overspeed > Yawning).
- [x] **Live test of Phase 3** — real phone in front of the camera, real GPS on the Android phone, note FPS with YOLO on laptop and phone. *(User tested 04 Oct on laptop and phone: everything works.)* *(GPS removed 07 Oct)*

**How we test it:**
- Hold a phone in front of the camera → a box appears with "cell phone".
- Hold the phone + look down for 2 s → a "possible phone use" event.
- Move the speed slider above the limit for 3 s → an overspeed event.
- Check that FPS stays usable on the phone.

**Fallback if stuck:**
- YOLO too slow on the phone → run it less often (1–2 times per second) or on a smaller image; worst case, YOLO runs on the laptop only, and the phone uses the "Simulate phone" switch.
- No GPS signal (indoors) → use the speed slider.

**Viva talking points:**
- "YOLO detects the phone **object**; it doesn't claim the driver is using it. The decision comes from combining YOLO with head direction and time."
- "I used a pretrained model, so no training was needed. That keeps the system lightweight and free."
- "GPS adds a third sense (speed), apart from the face and objects." *(07 Oct: GPS removed for now; speed comes from the slider, same overspeed logic.)*

**Notes / what actually happened:**
- Exported the pretrained YOLO11n to ONNX once (separate Python venv), and run it in the browser with ONNX Runtime Web (WASM-only build) about 4 times per second. Checked against the official Ultralytics Python code on a sample photo: same detections.
- Phone-use rule = phone (YOLO or demo switch) + looking away (MediaPipe) + ≥ 1.5 s. *(2026-11-24: a phone near the face also counts — see Final plan section.)*
- GPS speed (accuracy filter, smoothing, haversine fallback) or a demo speed slider → overspeed events, distance, average/max speed. Settings page for speed limit, speed source and demo mode.
- Fixed while testing: wrong ONNX Runtime build (needed the WASM-only one) and the runtime helper file path.
- **The user tested it live on 2026-10-04 on the laptop and the Android phone: everything works** (phone box, phone use, overspeed, GPS, FPS acceptable).

---

### Phase 4 — Risk Engine + Adaptive Voice Warnings ✅

**What we are building:**
A **"brain"** that looks at all the signals together (drowsy, yawning, distracted, phone, overspeed) and gives one **risk level**: LOW, MEDIUM, HIGH or CRITICAL. Then the app **speaks a warning** that matches the problem, instead of always beeping.

**Why it is needed:**
This is the **main contribution** of the major project. One problem alone is risky, but two at the same time (e.g. sleepy + overspeeding) is much worse. A constant beep annoys drivers, so they ignore it; specific voice messages are clearer.

**Checklist:**
- [x] **New settings + notice-board fields** — added all risk points, limits, rules and warning timings to `config.ts`, and risk score / level / top factor / last warning to `DriverSignals`.
- [x] **Score each problem from 0 to 1** (`riskEngine.ts`) — e.g. eyes closed for 2 s = 1.0 (full), 1 s = 0.5.
- [x] **Risk points (0–100)** — each problem has a maximum number of points by how dangerous it is: drowsy 60, phone 50, overspeed 50, looking away 40, yawning 20. Score = sum of (points × how serious it is right now), max 100. *(Changed from the plan's percentage weights on 04 Oct — see decisions log.)*
- [x] **Context rules** — the vehicle is stopped → phone/looking-away count less (× 0.3); above 60 km/h → more (× 1.2); phone use isn't counted twice as "looking away"; two serious problems at once → CRITICAL.
- [x] **Risk levels** — LOW (<25), MEDIUM (25–50), HIGH (50–75), CRITICAL (75+). *(Checked: all 12 example situations give the expected level, e.g. eyes closed 2 s = 60 HIGH, drowsy + overspeed = 95 CRITICAL, phone use while stopped = 15 LOW.)*
- [x] **No flickering** — the level must stay for 1 s before going up and 3 s before going down. *(Checked with simulated timing.)*
- [x] **Top reason** — show which problem contributes most (e.g. "Main risk: Drowsiness"). *(Calculated by the engine; shown on screen in the Live screen task.)*
- [x] **Voice warnings** (`warnings.ts`) — the browser speaks messages such as: *(Each message checked by test; hearing the voice is checked live.)*
  - "Please stay alert."
  - "Warning. You appear drowsy."
  - "Please keep your eyes on the road."
  - "Please avoid using your phone while driving."
  - "You are exceeding the speed limit."
  - "High risk detected. Please slow down and stay alert."
- [x] **Don't repeat too often (cooldown)** — the same message waits at least 20 s (8 s for critical). *(Checked: drowsy for 45 s → spoken at 0, 20 and 40 s only; critical every 8 s.)*
- [x] **Most important first (priority)** — only one message at a time; the most dangerous wins. If the most important problem was just warned about, the app stays quiet instead of saying a less important message. *(Checked.)*
- [x] **No warning at a red light** — when the vehicle is stopped (below 5 km/h), "keep your eyes on the road" and the phone warning are not spoken (drowsy, overspeed and high-risk warnings still are). If the speed is unknown, it is treated as moving. *(User decision 04 Oct; checked by test. In demo mode, move the speed slider above 5 km/h to hear these warnings.)*
- [x] **Get stronger if repeated (escalation)** — the same problem again within 5 min → stronger words + a beep. *(Checked: the 2nd drowsy warning says "Warning again. You appear drowsy. Please take a break.")*
- [x] **Live screen** — big risk ring (score 0–100, coloured by level, main reason, points from each problem), the warning text shown in a banner, and the status label. The old Phase 1 beep is removed — the voice warnings replace it. *(Checked in the browser with a test video: looking away → "keep your eyes on the road"; + 80 km/h → CRITICAL 98 + "High risk detected"; + phone → 100 CRITICAL, phone 60 + overspeed 50, looking away not counted twice.)*
- [x] **Voice on/off + "Test warnings" button** in Settings — voice is on by default; off = tone + on-screen text only. "Test warnings" plays all 6 messages one by one (4 s apart) so the voice can be checked before driving; it can be stopped. *(Checked in the browser; hearing the voice to be checked on laptop and phone.)*
- [x] **Live test of Phase 4** — hear the warnings on laptop and phone; act out the situations and check the risk level and message. *(User tested 04 Oct: works well.)*

**How we test it:**
Act out each situation and check that the level and message are as expected:
- Eyes closed → drowsy message
- Look away → eyes-on-road message
- Phone + look down → phone message
- Slider over the limit → speed message
- Eyes closed + slider over the limit → HIGH/CRITICAL message

Also check that the same message is not repeated within the cooldown.

**Fallback if stuck:**
- Context rules buggy → use the points total only.
- Voice not available on a device → beep + on-screen text banner.

**Viva talking points:**
- "The risk engine is rule-based and transparent. I can explain exactly why it gave any level, which is better than a black-box model for safety."
- "Each problem has maximum risk points by how dangerous it is: eyes closed 60, phone 50, overspeed 50, looking away 40, yawning 20. One serious problem alone reaches HIGH, and two together reach CRITICAL. All numbers are in one config file, and tuning them by experiment is future work."
- "Adaptive warnings replace the minor project's fixed beep: they depend on the type of risk, how serious it is, and how often it repeats."

**Notes / what actually happened:**
- Built the multimodal risk engine: severity 0–1 per problem → max points (drowsy 60, phone 50, overspeed 50, looking away 40, yawning 20) → speed context (× 0.3 stopped, × 1.2 above 60 km/h), no double counting of phone + looking away, combination rule (2 serious problems → CRITICAL) → LOW / MEDIUM / HIGH / CRITICAL with anti-flicker hold and the top reason. Checked with 26 automatic tests.
- Built adaptive voice warnings: 6 messages + stronger repeat wording, priority, 20 s cooldown (8 s critical), escalation within 5 min, tone fallback, no looking-away/phone warning at a red light. Checked with 23 automatic tests.
- Live screen: risk ring, warning banner; the old Phase 1 beep is removed. Settings: voice on/off + Test warnings.
- Changes vs the plan (user decisions): points instead of percentage weights; no warnings at a red light. Bug found by tests and fixed: the "2 yawns" mild-fatigue trigger.
- Also prepared the app for Vercel deployment (vercel.json, .gitignore, Node version, READMEs) and wrote the User Guide.
- **The user tested it live on 2026-10-04: Phase 4 works well.**

---

### Phase 5 — Trip Logging, Report & History ✅

**What we are building:**
A **Start Trip / End Trip** button. During the trip the app records everything. At the end it shows a **Trip Report**, saves the trip to **History**, and lets us **download the data** (CSV/JSON).

**Why it is needed:**
Drivers (and fleet owners) can see how safely they drove. The saved data is also what we will use later for the research paper.

**Checklist:**
- [x] **New settings + trip data types** — logging rate, event definitions, safety penalties and the 10-trip History limit in `config.ts`; the shape of a saved trip (samples, events, totals, summary) in `trip.ts`.
- [x] **Data recorder** (`logger.ts`) — **once per second** (changed from 5/s on 06 Oct so trips fit in browser storage), save the time, EAR, MAR, eyes-closed time, PERCLOS, yawning, head angles, attention, phone, speed, overspeed, risk score and level. Also keep a list of **events** with exact start/end times (eye closures, drowsiness, yawns, distractions, phone use, overspeed, warnings spoken). Looking down at a phone is recorded as phone use only, not also as a distraction. *(Checked with a simulated 60 s trip: every event at the right time, distance and attention score exact.)*
- [x] **Bug fix found by the trip test: PERCLOS at the start** — in the first seconds there is too little data, so one long blink looked like severe tiredness (false "stay alert" and a false high risk). Now PERCLOS shows 0 % until 30 s of data exist. *(Phase 1 tests still pass.)*
- [x] **Trip calculations** (`tripStats.ts`) — duration, distance, average speed, max speed, and counts of each event type. Also the average risk score and the % of time at each risk level (LOW / MEDIUM / HIGH / CRITICAL).
- [x] **Attention score** — % of the trip spent looking at the road. *(Measured every frame during the trip.)*
- [x] **Overall safety score (0–100)** — 100 − average risk score − points for each event (eye-closure 8, phone 8, drowsiness 6, overspeed 5, distraction 4, yawn 2). *(Formula approved 06 Oct.)* *(Checked with hand-calculated examples, e.g. average risk 8 + 1 eye closure + 2 distractions = 76; a very bad trip stops at 0.)*
- [x] **Most significant risk factor** — the problem that added the most risk during the trip. It is the problem with the most risk points added up over time (e.g. a long eye closure beats a short glance).
- [x] **Start Trip / End Trip** on the Live page — Start resets all counters, runs a fresh 3-second calibration and starts recording ("Trip running mm:ss"). End Trip calculates the summary, saves the trip to History and opens its report. Leaving the Live page (or closing the tab) during a trip saves it automatically. *(Checked in the browser with a test video: a 25 s trip with overspeed + phone use was saved with the right events and summary.)*
- [x] **Trip Report page** — all the numbers above as cards: a big **safety score** (green / amber / red, with its formula shown), main risk factor, attention score, a bar showing time at each risk level, trip statistics, the 6 event counts, and an **event timeline** with times. Opens after End Trip, from History, or shows the latest trip from the Report menu. *(Checked: the report of a saved trip shows exactly its saved numbers.)*
- [x] **Charts** (Recharts) — risk over time, event breakdown, EAR/MAR over time. The EAR/MAR chart shows your personal limits as dashed lines. *(Checked: all 3 charts draw.)*
- [x] **Trip saving + export code** (`tripStore.ts`) — saves trips in the browser (last 10; if storage is full, the oldest trips are removed automatically), and makes the CSV (one row per second) and JSON (whole trip) files. *(Checked: a 1-hour trip is about 0.9 MB, so it fits.)*
- [x] **History page** — list of past trips (saved in the browser's localStorage), newest first, each with its safety score (coloured), date, duration, distance, events and main risk. Tap a trip to open its report; the bin button deletes it (asks first). *(Checked in the browser: open, delete with Cancel / OK, still correct after reload.)*
- [x] **Live test of Phase 5** — do a real 2–3 minute trip on the laptop (and phone), act out some events, check the report, the History list and the CSV in Excel. *(User tested 06 Oct: everything works.)*
- [x] **Export buttons** — download CSV (one row per second, opens in Excel) and JSON (the whole trip) from the report. *(Checked in the browser: correct file names, types and content; opening in Excel is for the user to try.)*

**How we test it:**
- Do a 3-minute test trip with a few acted events → the report counts match what we did.
- The downloaded CSV opens in Excel.
- The trip appears in History after a page refresh.

**Fallback if stuck:**
- Charts cause trouble → show stat cards only.
- History problems → show the current trip report only.
- CSV problems → JSON export only.

**Viva talking points:**
- "Every signal is logged with a timestamp, so the system already produces a dataset for future research."
- "The safety score and the top risk factor give the driver simple feedback after each trip."

**Notes / what actually happened:**
- Built the trip recorder (1 sample per second + events with exact start/end times + per-frame risk totals), trip statistics (event counts, attention score, average risk, time per risk level, most significant risk factor, safety score = 100 − average risk − event penalties), trip storage (last 10 trips in the browser, oldest dropped when storage is full) and CSV / JSON export.
- Live page: Start Trip / End Trip with a timer; trips are saved automatically when leaving the page or closing the app.
- New pages: Trip Report (safety score, main risk factor, stats, event counts, 3 Recharts charts, event timeline, downloads) and History (open / delete trips).
- User decisions: 1 sample per second (instead of 5) so trips fit in browser storage; safety score uses event counts (not per hour) so short trips are scored fairly.
- Bug found by the trip test and fixed: PERCLOS was misleading in the first seconds (one long blink looked like heavy fatigue) — now shown only after 30 s of data.
- Phone use is not double-counted as a distraction in the report (same rule as the risk engine).
- **The user tested it live on 2026-10-06: everything works.**

---

### Phase 6 — GSAP Animations + Final Testing + Docs ✅ (user's real-camera run pending)

**What we are building:**
Make the app **look polished** with smooth GSAP animations, test the full demo on the phone and laptop, fix bugs, and prepare the presentation material.

**Why it is needed:**
A smooth, professional UI makes the demo impressive. Final testing makes sure nothing breaks in front of the examiners.

**Checklist:**
*Order agreed 06 Oct: small fixes first, then animations, then testing, then docs.*
- [x] **Phone layout** — on a phone the risk ring was below the camera, so the driver had to scroll. Now the warning, risk ring and status label come right below the camera, and the page title is hidden on phones. The laptop layout is unchanged. *(Checked in the browser on a small 360×640 screen: the ring and a 2-line warning fit above the bottom menu. A real phone test is for the user.)*
- [x] **New light look** *(asked by the user on 06 Oct)* — the whole app now has a light "paper and ink" theme: off-white background, white cards, dark text, instrument-style numbers, no flashy gradients. All colours are named once in `index.css`. Report and History keep exactly the same layout (only colours changed). **Laptop:** the Home page is a two-column start screen with a risk-level legend; on the Live page the detail tiles moved under the camera in 4 labelled groups, and the right side holds only the driver panel (trip, calibration, warning, risk, status, demo), which stays in view while scrolling. *(Checked in the browser on laptop and phone sizes; the real-screen check is for the user.)*
- [x] **Settings page for laptops + driver's seat** *(asked by the user on 06 Oct)* — on a laptop Settings now has two columns (Driving | Warnings and demo). New setting **Driver's seat: Right (India, UK) / Left (USA, Europe) / Auto**: when a passenger is also in the camera, only the face on the driver's side is followed, like the LEFT/RIGHT choice in the minor project. Auto (the default) keeps the old rule: the largest face. The Live page shows which face is followed. The app now looks for up to **3 faces** (was 2), so a person in the back seat can't hide the driver. *(Checked: the face-choice logic with test faces 8/8, saving the setting, laptop and phone layout. A real test with two people is for the user.)*
- [x] **Settings: keep screen on, your data, quick speed buttons** *(asked by the user on 07 Oct)* — **Keep screen on** (on by default) stops the phone screen from sleeping while the Live page is open, so monitoring never stops on the dashboard. **Your data** shows how many trips are saved and lets you **export all trips in one JSON file** or **delete all trips**. **Quick buttons** 40 / 60 / 80 / 100 km/h set the speed limit in one tap. The two columns are now the same height. *(Checked in Chrome: buttons, export, delete with Cancel/OK, and the screen lock request; the real phone staying awake is for you to check.)*
- [x] **Faster first load** — the Report and History pages (and the charts library) are now loaded only when they are opened. The main app file went from 290 kB to 172 kB (−41 %) (about 202 kB after the animations and Settings features were added — still about 30 % smaller), so Home and Live open faster, especially on a phone. *(Checked: on Home the charts are not downloaded; Report, History, a page reload on a report link and the End Trip hand-off all still work.)*
- [x] **Smaller build** — the build contained an unused second copy of the YOLO runtime file (~14 MB). A small build step in `vite.config.ts` now removes it: the build went from 65 MB to 51 MB. The app still loads the runtime from the same place as before. *(Checked on the production build: the YOLO files load, no errors.)*
- [x] **Install GSAP** *(approved stack)* — `gsap` 3.15 + `@gsap/react` 2.1, plus one small helper file (`src/animations/motion.ts`) that every animation will use. It runs an animation only if the device has not asked for "reduce motion". *(Checked: runs normally, does not run when reduced motion is requested, and cleans up after itself.)*
- [x] **Dashboard entrance** — when the Live page opens, the camera, the driver panel and the tile groups fade and slide up one after another (about half a second). *(Checked frame by frame; a flicker found in the first version was fixed.)*
- [x] **Risk-level animation** — the ring's arc and colour already change smoothly; now, when the level goes **up**, the ring gives a short pulse and the level word drops in; when it goes down, the word just eases in. It only runs when the level changes. *(Checked with the real component.)*
- [x] **Alert banner** — slides in when a warning happens and slides out when it ends (before, it just vanished). A new warning during the slide-out replaces it cleanly. *(Checked, also with reduced motion.)*
- [x] **Counting numbers** — when a report opens, the safety score and every number tile count up from 0 to their real value (units like "km" and "min" stay). *(Checked: they always end on the exact real value; a brief flash of the final number was found and fixed.)*
- [x] **Safety score ring** — *(07 Oct: changed with the user so the Report layout stays the same)* the shield icon next to the score is now a small ring in the score's colour that fills up to the score while the number counts. *(Checked; with reduced motion it shows the final state at once.)*
- [x] **Smooth page changes** — when you open another page, it fades in softly (a quarter of a second). The menu bar stays still. *(Checked frame by frame: no flash of the new page before the fade.)* **07 Oct, user decision:** no fade on the **Live** and **Report** pages, so they appear at once; Home, History and Settings keep it.
- [x] **Respect "reduce motion"** — every animation (page fade, Live entrance, Home feature cards (07 Oct), risk ring, warning banner, report count-up and ring, flashing status label) is skipped when the device asks for less animation; the page then shows the final state at once. *(Checked for each animation with a simulated setting; the real phone/laptop setting is for the user to try.)*
- [x] **Check speed** — make sure FPS stays the same with animations on and off (animations must never slow down detection). *(Measured 07 Oct in the browser with a test video, the same 20-second scenario run twice each way, with real risk changes and warnings: animations **on 15.5 / 15.5 FPS**, **off 14.7 / 13.8 FPS** → no slowdown; the small difference is normal variation. To repeat on your laptop: note the FPS on the Live page, then turn Windows "Animation effects" off and compare.)*
- [ ] **Full demo test on laptop and phone:** 🟡 Claude's browser part done 07 Oct; your real-camera run is pending.
  1. Normal
  2. Eyes closed
  3. Yawn
  4. Look left / right / down
  5. Phone visible
  6. Phone + look down
  7. Overspeed
  8. Drowsy + overspeed
  9. Many problems → CRITICAL
  10. End trip → report → export

  **07 Oct — Claude's part ✅ (browser, test video without a face):** steps **5, 6, 7, 9, 10** ran as one real trip: phone → PHONE! + phone warning; overspeed → CRITICAL (with "looking away", because the test video has no face); phone + overspeed → CRITICAL 100; End Trip → saved, report matched exactly what was acted (2 phone uses, 1 overspeed of 30 s, 7 warnings), CSV (one row per second, 16 columns) and JSON downloaded, trip shown in History. No errors, no app bugs found.

  **Your part (real camera — laptop, then phone).** Settings first: **Demo mode** on, voice on, Driver's seat as needed. On the phone, keep the screen on and the sound up.

  | Step | Do this | You should see / hear |
  |---|---|---|
  | 0 | Open Live, look at the road for 3 s, tap **Start Trip** | "Calibrated · EAR limit … · MAR limit …", "Trip running 00:0x", status **Awake**, risk **LOW**. **No DROWSY! / DISTRACTED! while "Calibrating"** (fix 07 Oct; check on the phone especially) |
  | 1 Normal | Drive normally for ~20 s, speed 40, blink normally | LOW, no warnings; **Drowsiness bar 0 and PERCLOS 0 %** while only blinking (fix 07 Oct) |
  | 2 Eyes closed | Close your eyes ~3 s, open ~5 s, close again ~3 s | **DROWSY!** at 1.5 s, risk HIGH at about 2.7 s (a higher level must hold 1 s), "Warning. You appear drowsy."; the **second** closure is warned too: "Warning again…" (fix 07 Oct) |
  | 3 Yawn | Yawn (mouth wide open ≥ 1.5 s) | **YAWNING**, Yawns tile +1 |
  | 4 Look away | Look left, then right, then down, 3–4 s each (turn the head **fully**) | Looking tile shows the direction, **DISTRACTED!**, "Please keep your eyes on the road." for **each** look (fix 07 Oct); **never "Eyes closed" / DROWSY!** while turned far left/right (fix 07 Oct). Speed must be > 5 km/h |
  | 5 Phone visible | Hold a real phone in view, eyes on the road (or tick Simulate phone) | Phone tile "visible / YOLO nn%", **no** phone warning while looking at the road |
  | 6 Phone + look down | Look down at the phone ≥ 3 s | **PHONE!**, "Please avoid using your phone while driving." |
  | 7 Overspeed | Slider to 90 km/h for 5 s, eyes on the road | **OVERSPEED!**, "You are exceeding the speed limit." |
  | 8 Drowsy + overspeed | Keep 90 km/h and close your eyes 2–3 s | Risk **CRITICAL**, "High risk detected. Please slow down and stay alert." |
  | 9 Many problems | 90 km/h + look down at the phone | CRITICAL, score near 100 |
  | 10 End trip | Slider to 30, wait 5 s, tap **End Trip**, then CSV and JSON | Report counts match what you did; CSV opens in Excel; trip in History |
- [ ] **Fix bugs** found in testing. *(Claude's run found no app bugs. 07 Oct: you reported issues from your own use; 6 fixed below, 2 checked and kept as designed. Stays open until your full real-camera run.)*
  - [x] **07 Oct — warning given only once** *(found by the user for drowsy; Claude then checked all warnings)*: a second episode within 20 s of the last warning of the same type gave no voice and no beep — **drowsy, phone use, looking away and overspeed** all had this. Cause: the 20 s cooldown in `warnings.ts` also blocked a **new** episode. Fix: a new episode of these 4 types skips the cooldown; one continuous episode still repeats only every 20 s. Critical (8 s) and mild tiredness keep their plain cooldown. *(Checked with the real modules for every type: episodes at 0 / 10 / 40 s → all warned (before: the 10 s one was silent); continuous 45 s → 0 / 20 / 40 s as before; red-light rule still silent; a flickering phone gives no extra phone warnings. Hearing it live is for you.)*
  - [x] **07 Oct — the Drowsiness bar jumped on every blink** *(found by the user)*. Cause: the risk engine turned **any** eye closure into drowsy points (0.3 s blink = 9 points). Fix: closures ≤ 0.5 s (`BLINK_MAX_SECONDS`, a normal blink) add no drowsy points; longer closures keep the same points (1 s = 30, 2 s = 60). *(Checked: 0.1–0.5 s → 0 points; 0.6 s → 18; a 3 s closure still warns at 1.5 s and reaches HIGH. Seeing it live is for you.)*
  - [x] **07 Oct — blinks left out of PERCLOS** *(user chose option B)*: normal blinking gave ~5 % PERCLOS → a steady ~11 drowsy points for an alert driver. Now a closure counts in PERCLOS only once it lasts > 0.5 s, and then its whole duration counts (`ear.ts`). *(Checked: blinks only → 0 %; 15 s closed of 60 s → 25 % at 30 and 10 FPS (Phase 1 check unchanged); blinks + three 1 s closures → 5 %; slow 0.8 s closures every 4 s → 20 %.)*
  - [x] **07 Oct — phone showed DROWSY! before calibration finished** *(found by the user)*. Cause: during the 3 s calibration the eyes were judged with the fixed EAR limit 0.30 (tuned on the laptop); on a phone the camera looks up at the face, so open eyes can read below 0.30 → "closed" → DROWSY! at 1.5 s (+ a false drowsy event and warning), until the personal limit arrived at 3 s. Fix (`LiveMonitor.tsx`, 1 line): while calibrating, the eye monitor gets "no reading", so eyes are judged only after calibration. *(Checked with the real calibrator + eye monitor, open-eye EAR 0.26: before → DROWSY! at 1.5 s, 1 event; after → open throughout, 0 events, personal limit 0.20 from 3 s. Live page loads, no errors. The real phone test is for you.)*
  - [x] **07 Oct — same fix for head direction** *(user asked)*: before calibration there is no "road" head position, so on a phone below the face the raw angles read "Looking up" → DISTRACTED! at 2 s + a false distraction event. Fix (`LiveMonitor.tsx`): while calibrating, a visible face counts as looking at the road (all angles 0) for the attention check; no face still = Away; the yaw/pitch tile still shows the real angles. *(Checked with the real calibrator + headPose + attention, road pitch +28°: before → "up", DISTRACTED! at 2 s, 1 false event; after → Road, 0 events; a real 3 s look left afterwards → DISTRACTED!, 1 event; no face during calibration → Away as before.)*
  - [x] **07 Oct — head turned far left/right showed "Eyes closed" / DROWSY!** *(found by the user)*. Cause: at a large turn the far eye is hidden behind the nose; MediaPipe guesses its points, they collapse and EAR drops as if closed (the baseline `drowsyfinal.py` has the same averaged-EAR logic with no head check, so it has the same weakness; MediaPipe's settings were fine). DROWSY! also outranks DISTRACTED!. Fix: new `EYE_CHECK_MAX_YAW_DEG: 25`; beyond that turn the eyes are not judged (`LiveMonitor.tsx`), and the turn is reported as looking away. Looking down is not excluded (a drowsy head drops). *(Checked with the real modules: far left with collapsed EAR → before DROWSY! + critical warning, after DISTRACTED! + "keep your eyes on the road"; real closures facing the road, with the head down and with a 15° turn → still DROWSY!. The real camera test is for you.)*
  - [x] **07 Oct — looking up / down shown reversed** *(found by the user)*. Cause: MediaPipe's 3D space has y pointing up, so looking down gives a **positive** angle from the face matrix, while `attention.ts` uses "+ pitch = up" (same kind of sign mix-up as the 04 Oct left/right fix, which only flipped yaw). Side effect: looking down at a phone read as "Up", so phone use could not trigger from looking down. Fix: pitch sign flipped in `headPoseFromMatrix` (`headPose.ts`); the nose-position fallback was already correct. *(Checked with the real modules and MediaPipe-style matrices: nod down 30° → pitch −30 → Down; tilt up → Up; left / right unchanged; phone + looking down → phone use; fallback agrees. Live check is for you.)*
  - [x] **07 Oct — phone GPS removed (user decision, for the time being)**: speed now comes only from the slider, which is always shown on Live; the Speed source setting is gone. *(Checked: build + lint clean; Settings has no speed source even with old saved settings; Live shows the slider with Demo mode off; slider 90 / limit 60 → overspeed after 3 s.)*
- [x] **README** — how to install and run: requirements, all commands, first run, indoor demo, Vercel, folder structure, with screenshots at the top.
- [x] **Architecture diagram + screenshots** in `docs/` — new [ARCHITECTURE.md](ARCHITECTURE.md) with two diagrams (whole system; trip data flow), the 10 steps that run on every video frame, a folder map and the design rules. Picture versions for slides and 6 app screenshots (Home, Live laptop + phone, Report, History, Settings) are in `docs/screenshots/`. *(The Live screenshots show Chrome's test video; you can replace them with your real face for the presentation.)*
- [x] **Trip Report → PDF export** *(user request, 07 Oct)* — a **PDF** button next to CSV / JSON opens the browser's print window ("Save as PDF"; suggested file name `drivesafe-trip-YYYY-MM-DD-HHMM`). Print layout: menu and buttons hidden, a "DriveSafe — Driver Drowsiness Detection System 2.0" header, white A4 page with 12 mm margins, colours kept, cards not split, charts fitted to the page; count-up animations finished before printing. *(Checked by printing an example trip with headless Chrome: real numbers (safety 63), 2 pages, equal margins, all 3 charts drawn and inside the page; the on-screen report is unchanged. Printing from the real browser/phone is for you to try.)*
- [x] **Objective 1 literature analysis PDF** *(user request, 07 Oct)* — [Objective1_Literature_Analysis.pdf](Objective1_Literature_Analysis.pdf) (6 pages): analysis of Soukupová & Čech 2016 (EAR blink detection), Lugaresi et al. 2019 (MediaPipe) and Zhou et al. 2022 (MobileYOLO — an object-detection paper for autonomous driving, not drowsiness) + the minor project; 19 limitations with what DriveSafe does (solved / partly / open); viva answer in simple and technical language.
- [x] **Viva guide PDF** *(user request, 07 Oct)* — [DriveSafe_Viva_Guide.pdf](DriveSafe_Viva_Guide.pdf) (9 pages): the project in one minute, minor vs major, tech stack, architecture diagram + the 10 per-frame steps, every module with its formulas, risk engine with examples, warnings, trip report and safety score, design decisions, tests and bugs fixed, limitations, 16 likely viva questions, key-numbers cheat sheet. All numbers taken from `config.ts`. *(If the code changes, the PDF must be regenerated; it is not updated automatically.)*
- [x] **Final check of VIVA_NOTES, USER_GUIDE, progress, README and ARCHITECTURE against the real code** — 3 reviews found no code bugs; ~50 outdated doc statements fixed (07 Oct).
- [x] **Ready for Vercel** — clean install + build of exactly the files that would be uploaded passed (75 files, 52 MB, largest 13.6 MB). **Before pushing, add and commit all new files** (several are untracked). *(The user uploads to GitHub and deploys to Vercel themselves.)*

**How we test it:**
The full 10-step demo works from start to finish on both the laptop and the phone.

**Fallback if stuck:**
- GSAP causes problems → use plain CSS transitions or a static UI. Functionality is more important.

**Viva talking points:**
- "Animations are used only where they help the driver understand the state, for example risk changes and alerts. They never interfere with real-time detection."

**Notes / what actually happened:**
- Phone layout: warning, risk ring and status right below the camera; page title hidden on phones.
- New light "paper and ink" theme; Home and Live re-laid out for laptops (Live tiles in 4 groups under the camera, sticky driver panel).
- Driver's seat setting (Right / Left / Auto) and `MAX_FACES` 3.
- Settings: two columns, keep screen on, your data (export / delete all trips), quick speed buttons.
- Report and History lazy-loaded (main file −41 %); removed the duplicate ONNX wasm (build 65 → 51 MB).
- GSAP animations (Live entrance, risk ring, warning banner, report count-up + score ring, page fade) that respect "reduce motion".
- **07 Oct (user request): Home page polish** — renamed to "DriveSafe" (subline in the menu bar), the small label above the headline removed, the top gap reduced to 24 px, the risk-level card centred against the introduction; the 4 feature cards got a GSAP entrance (one after another), a hover effect (orange top line, ink icon tile, orange number; CSS only) and a small monospace line with the technology each part uses. *(Checked in the browser: stagger 0 → 1 over ~0.8 s, no styles left; hover on one card only; phone 375 px without sideways scroll.)* **One screen on a laptop:** the page needed 715 px, so a 1366×768 laptop (~650 px visible) had to scroll; now the icon and title share one row in each card and the cards have a little less padding. *(Then, user's choice: headline back to `md:text-6xl` and the 40 px gap above the cards restored → 667 px: fits the user's laptop (1280×670) and larger; a 1366×768 laptop window (~657 px) scrolls a few px. A wider Home / cards pinned to the screen bottom were tried and reverted — user did not like the look.)*
- FPS with animations on 15.5 / 15.5 vs off 14.7 / 13.8 → no slowdown.
- Demo steps 5 / 6 / 7 / 9 / 10 passed in the browser; no app bugs found.
- README, ARCHITECTURE.md (2 diagrams) and screenshots added.
- User decisions 07 Oct: no page fade on Live / Report; a score ring instead of the shield icon; the Live entrance pause during model start-up is left as is.
- **Bug fixes 07 Oct (from the user's own use):**
  - drowsy / phone / looking-away / overspeed warnings now repeat for every new episode (`warnings.ts`);
  - a blink no longer moves the Drowsiness bar, and blinks are left out of PERCLOS (`BLINK_MAX_SECONDS`, `riskEngine.ts`, `ear.ts`);
  - no false DROWSY! / DISTRACTED! during the 3 s calibration on the phone (`LiveMonitor.tsx`);
  - no false "Eyes closed" / DROWSY! with the head turned far left/right (`EYE_CHECK_MAX_YAW_DEG`, `LiveMonitor.tsx`).
  - **phone detection slow / misses a tilted or far phone:** one missed YOLO run restarted the 1.5 s phone-use timer (YOLO sees the phone 60 % of the time → 5.2 s instead of 1.5 s); far/tilted phones scored below the 0.4 cut-off. Fix: a phone seen in the last 1 s still counts (`PHONE_HOLD_MS`), confidence 0.4 → 0.25 (Ultralytics' default). *(Simulation: 60 % → 1.5 s, 40 % → 2.0 s; no false phone in the 2 Ultralytics sample photos at 0.25. A real tilted / far phone is for you to test.)*
  - Checked and **kept as designed** (user decision): no phone / looking-away warning below 5 km/h (red-light rule; the demo slider starts at 0); PERCLOS keeps "Main risk" on Drowsiness for up to 60 s after a closure.
  - All checked with the real modules + build + lint; **not yet checked with the real camera.**

---

### Final plan — Steps 1–10 🟡 (started 2026-11-19, see [FINAL_PLAN.md](FINAL_PLAN.md))

- [x] **Step 1 — Fix A: continuous loud alarm at CRITICAL** (2026-11-19)
  - **Why:** at CRITICAL the app only played two short, quiet 1200 Hz beeps (gain 0.3) plus speech, repeated every 8 s — not noticeable enough for the most dangerous level.
  - **Files:** `core/beep.ts` (`playBeep` gets `volume = 0.3`, `type = 'sine'`; new `startAlarm()` / `stopAlarm()`), `core/config.ts` (`CRITICAL_ALARM_HIGH_HZ` 1400, `CRITICAL_ALARM_LOW_HZ` 1000, `CRITICAL_ALARM_ON_MS` 250, `CRITICAL_ALARM_OFF_MS` 150, `CRITICAL_ALARM_VOLUME` 0.6), `pages/LiveMonitor.tsx` (start/stop after the risk engine, `stopAlarm()` in the effect cleanup), `core/warnings.ts` (the two critical beeps removed; critical voice + banner stay).
  - **Behaviour:** follows the **shown** level (hysteresis: starts after CRITICAL holds 1 s, stops 3 s after it drops). Plays even with voice off. Stops when leaving the Live page or ending the trip (page change).
  - **Verified:** `npm run build` + `npm run lint` clean (the >500 kB chunk warning is old). In the browser (dev server) with the real `beep.ts` module: `startAlarm()` called twice → only one alarm (4 beeps in 1.3 s, not 8); tones alternate 1400 / 1000 Hz; square wave; volume 0.6; a beep every ~400 ms (250 on + 150 off); after `stopAlarm()` no more beeps. The Live page loads with no console errors.
  - **Not verified (user must test):** hearing it live — reach CRITICAL (slider 80 + simulate phone + look away) → alarm starts; risk drops → stops ~3 s later; leave the page → stops; Voice warnings off → alarm still plays. Also check the loudness on the phone.
- [x] **Step 2 — Fix B: the risk ring matches the shown level** (2026-11-19)
  - **Cause:** the ring and the number used the instant `riskScore` (changes every frame), while the level word uses the shown level (hysteresis: 1 s up / 3 s down). So "HIGH" could show with a score of 12 and an almost empty ring.
  - **File:** `components/RiskRing.tsx` only. New `LEVEL_BANDS` (from `CONFIG.RISK_*_FROM`: LOW 0–24, MEDIUM 25–49, HIGH 50–74, CRITICAL 75–100) and `scoreInLevelBand(score, level)` = the rounded score clamped into the band. `shownScore` is used for the arc, the centre number and the aria-label.
  - **Display only:** `signals.riskScore` (logger, trip samples, Trip Report charts, safety score) still holds the real score.
  - **Verified:** build + lint clean. In the browser, the real `RiskRing` rendered with test signals: HIGH + 12 → 50 (arc 50 %); HIGH + 90 → 74; HIGH + 60 → 60; LOW + 3 → 3; LOW + 40 → 24; MEDIUM + 49.6 → 49; CRITICAL + 10 → 75; CRITICAL + 100 → 100; LOW + 24.4 → 24. Number, arc and aria-label always agree.
  - **Not verified (user):** live with the camera. When the risk rises or falls, the number should stop at the level's edge (e.g. 50 at HIGH) until the level changes, then move on.
- [x] **Step 3 — Supabase database** (2026-11-19)
  - **Why:** Objective 3 needs one shared place for participants, sessions, trials and results from the phone and the laptop. localStorage stays as the offline fallback.
  - **User did:** created the Supabase project, put `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` (publishable key) in `app/.env` (git-ignored), approved `@supabase/supabase-js`, ran `supabase/schema.sql` in the SQL Editor.
  - **Files:** new `supabase/schema.sql` (6 tables: participants, sessions, trips, trip_events, test_trials, test_results; text ids made by the app; RLS on; anon may only SELECT + INSERT), new `app/src/core/db.ts` (client, localStorage queue `drivesafe-db-queue`, `syncQueue()`, `startDbSync()`, save + load helpers per table), `main.tsx` (calls `startDbSync()`), `pages/LiveMonitor.tsx` (after `saveTrip(result)` also `saveTripToDb(result, null)`).
  - **Behaviour:** every save goes to the queue first, then uploads in order with `upsert(..., { ignoreDuplicates: true })`. A temporary failure (offline, missing table, server error) stops the upload and the rows wait; it retries on app start, on the next save and on the browser's `online` event. A row Supabase refuses as wrong (status 400/409, e.g. missing participant) is moved to `drivesafe-db-rejected` so it can't block the queue. Load helpers return cloud rows + rows still queued; offline → queued rows only. Trip samples are not uploaded (too big). History (`tripStore.ts`) is unchanged.
  - **Verified** (real `db.ts` loaded through Vite in Node, against the real project): build + lint clean. Before the tables existed: a test participant stayed queued (404, "upload paused") and loading fell back to the queue. After running the schema: the queued row uploaded; a session, a trip with 2 events, 2 trials and 1 result uploaded and loaded back; the same participant saved again with a different code was ignored (still TEST01); a session with an unknown participant was refused (foreign key) and set aside, and the next row still uploaded; queue empty at the end. With the app's key, UPDATE and DELETE on `participants` → 401 permission denied, row unchanged.
  - **Not verified (user must test):** in the real browser / phone — end a trip → the trip appears in the Supabase Table Editor (`trips`, `trip_events`); a phone trip shows up when read from the laptop; airplane mode → end a trip → reconnect → it uploads. Not measured: how much supabase-js adds to the main bundle.
  - **Test rows to delete** (Table Editor, ids starting with `TEST-`, children first): `trip_events` TEST-t1-0, TEST-t1-1 → `test_trials` TEST-tr1, TEST-tr2 → `test_results` TEST-r1 → `trips` TEST-t1 → `sessions` TEST-s1 → `participants` TEST-p1.
  - **Open points for the user:** Settings → "Delete all trips" only deletes the copies on this device; cloud copies stay (no delete permission). For Vercel, add the two env vars in the Vercel project settings, or the deployed app runs offline-only.
- [x] **Step 4 — Session logs saved as project files** (2026-11-19)
  - **Why:** the results analysis (and the report appendix) needs each test session as plain files on the laptop, not only in the browser or the database. A browser can't write into the project folder, but the Vite dev server (Node) can.
  - **Files:** `app/vite.config.ts` (new `saveLogEndpoint()` plugin, dev server only: `POST /api/save-log` writes to `evaluation/results/<participant>/<session-id>/`), new `app/src/core/sessionLog.ts` (`buildSessionLogFiles()` → `session.json`, `trials.csv`, `events.csv`, `samples.csv`, `results.csv`; `saveSessionLog()` POSTs them, otherwise downloads them), `core/db.ts` (`tripEventRows(trip)` split out of `saveTripToDb` so events.csv and the database use the same rows), `core/tripStore.ts` (`csvCell` exported).
  - **Safety:** folder names may only contain letters, digits, - and _ (no `../`); only the 5 known file names are written; 20 MB limit; POST only. The endpoint only exists in `npm run dev` / `dev:phone`, not in the built app.
  - **Not called yet:** Step 5 (test mode) calls `saveSessionLog()` when a test session ends.
  - **Verified** (the real `vite.config.ts` dev server started from a Node test script + the real `sessionLog.ts`): build + lint clean. A test session POSTed → 200, all 5 files written to `evaluation/results/TEST01/TEST-s1/` with the right columns; a comma + quotes in a warning message were quoted correctly in events.csv; an extra file name (`evil.sh`) was not written; participant `../../hack` → 400, nothing written outside; GET → 405. The test folder was deleted afterwards.
  - **Not verified (user must test, after Step 5):** a real test session in the browser → files appear on the laptop; from the phone (`npm run dev:phone`) → files appear on the laptop; on the deployed app → the 5 files download (Chrome may ask once to "allow multiple downloads").
  - **Open point for the user:** whether `evaluation/results/` is committed to git (it has codes, no names or images) or added to `.gitignore`. Nothing is ignored for now.
- [x] **Step 5 — Test mode** (2026-11-19)
  - **Why:** Objective 3 needs ground truth. Each spoken cue is a trial with a known expected result, so the detections can be scored without labelling video.
  - **Files:** new `core/testMode.ts` (the 19-trial script from FINAL_PLAN 7.3, fixed-timeline runner, `testSpeedKmh`, `speakCue`, `testTrialRows`, prepared session in localStorage `drivesafe-test-session`), new `components/TestSetup.tsx` (Settings → Research → Test mode: participant list + add by code, session conditions), `pages/Settings.tsx` (Research section; "Your data" text now says trips are also uploaded when the database is set up), `pages/LiveMonitor.tsx` (`TestBar`; script runs after calibration; speed set by the script; at the end: trip with session id, trials to the database, 5 log files), `core/signals.ts` (`frameMs`, `yoloMs`, `numFaces`, `faceX`), `core/faceTracker.ts` (`numFaces`, `noseX`), `core/trip.ts` + `core/logger.ts` (new sample columns; warning `speechDelay` from the utterance `onstart`; `totals.performance`), `core/warnings.ts` (`announce(..., onSpeechStart)`), `core/tripStore.ts` (5 new CSV columns), `core/db.ts` + `core/sessionLog.ts` + `supabase/schema.sql` (new columns `trip_events.speech_delay_s`, `test_trials.end_t`).
  - **Script:** 19 trials, a 5 s rest before each, 287 s (≈ 4.8 min) after calibration. Cues interrupt any warning being spoken, so the cue time is the real start. Speed: limit − 20 km/h normally (min 15, so "moving"); limit + 5 + 15 km/h in the two overspeed trials.
  - **Trials are saved with `detected` / `event_t` / `delay_s` empty** — Step 6 (`testMetrics.ts`) matches them with the events.
  - **Also changed (db.ts):** a row is now set aside only when PostgreSQL rejects the data itself (error class 22 / 23). A missing table or column (e.g. before the schema is re-run) makes rows wait instead of being set aside.
  - **Verified** (real modules loaded through Vite in Node, no camera): `tsc`, build and lint clean. Runner on a simulated 30 FPS clock: all 19 cues once and in order; first cue at 5 s, second at 30 s; rest shows the next cue; done at 287 s; trial times in seconds since the trip start; a session stopped early keeps the reached trial with its end time. Trial rows (ids `<session>-<n>`, combined trials expected HIGH). Speeds 70 / 30 km/h at limit 50, 15 at limit 20. Prepared session saved and loaded. Logger: warning speech delay 0.25 s (a second onstart ignored); new sample columns; performance totals (avg FPS, frame ms, YOLO ms, % samples with 2+ faces). `trip_events` row and samples CSV carry the new columns. Settings and the Live page render on the server: the Research card shows, and with a prepared session the Live page shows "Start test session" with the participant and conditions instead of "Start Trip". Against the real Supabase: a missing participant (class 23) → set aside; a row with the not-yet-created `end_t` column → waits in the queue.
  - **Not verified (user must test):** a full test session with the camera (cues spoken and shown, rests, speed changes, the report at the end); Settings → add a participant and choose conditions in the browser; the rows in Supabase (`sessions`, `trips.session_id`, `test_trials`, `trip_events.speech_delay_s`) and the files in `evaluation/results/<code>/<session>/`; on the phone. Real FPS / frame / YOLO numbers.
  - **Schema re-run by the user** (2026-11-19): checked that `test_trials.end_t` and `trip_events.speech_delay_s` exist, and that the app key still cannot update rows (401).
- [x] **Step 6 — Metrics + Results page** (2026-11-19)
  - **Files:** new `core/testMetrics.ts` (`scoreTrial`, `metricsFor`, `sessionResultRows`, `riskTable`, `meanSd`), new `pages/TestResults.tsx` (route `/results`, lazy-loaded; added to `App.tsx` and `NavBar.tsx` after History), `pages/LiveMonitor.tsx` (at the end of a test session every trial is scored against the trip and the per-detector results go to `test_results` and `results.csv`), `core/testMode.ts` + `components/TestSetup.tsx` (driver's seat for passenger sessions = truth for driver selection), `core/faceTracker.ts` (`allNoseX`, `isSeatSideFace`), `core/logger.ts` / `trip.ts` (`driverCorrect` per sample; `performance.driverCorrectPercent`, `avgSpeechDelayS`), `core/sessionLog.ts` (`saveResultFiles`), `app/vite.config.ts` (`POST /api/save-results` → `evaluation/results/summary/<name>.csv`), `core/db.ts` + `supabase/schema.sql` (new columns `sessions.driver_side`, `test_trials.warning_delay_s`), `core/config.ts` (`TEST_MATCH_TOLERANCE_SECONDS` 2).
  - **Scoring rule:** a trial's window = cue → end of trial + 2 s. Detected = an event of the detector's type (drowsiness → eye_closure, yawning → yawn, attention → distraction, phone → phone_use, overspeed → overspeed) **starting** in the window. Risk trials: highest shown level in the window (from the samples); HIGH or CRITICAL = detected. Detection delay = event start − cue. Warning delay = (first warning in the window after the event + its speech delay) − event start. F1 = 2·TP / (2·TP + FP + FN) (= 2PR/(P+R), but 0 instead of "unknown" when nothing was detected).
  - **Results page simplified (user request, 2026-11-20):** only the per-detector table (Detector, Trials, TP, FP, FN, TN, Accuracy, Precision, Recall, F1) with an **Overall system** row (all trials together), 4 equal cards (overall accuracy, precision, recall, F1) and a CSV button. Only `pages/TestResults.tsx` changed; the page only reads data (database not affected). Checked in the browser on 4 real sessions / 44 trials: overall TP 13, FP 2, FN 16, TN 13 → 59.1 % / 86.7 % / 44.8 % / 0.59, recalculated by hand; no sideways page scroll at 375 px. `saveResultFiles` and `/api/save-results` are now unused (left in place, not removed).
  - *(Before the simplification)* **Results page:** filters (participant, lighting, eyewear, passenger, device); summary cards; tables per detector, per condition (choose lighting / eyewear / passenger / device), per participant (+ F1 mean ± SD), performance per device, driver selection (alone vs passenger), risk level (expected vs highest shown); 2 charts (F1 per detector × condition, delays per detector); CSV per table + "Save all tables" (dev server → `evaluation/results/summary/`, otherwise download). Data = database + rows still in the local queue.
  - **Verified** (real modules through Vite in Node; 32 checks): hand-made trials 3 TP / 1 FP / 1 FN / 2 TN → accuracy 5/7, precision = recall = F1 = 0.75, FPR 1/3, FNR 1/4, delay 2.00 ± 1.00 s; no trials / only negatives → no division by 0; risk trials and risk table; `scoreTrial` on a made-up trip (event in window, just outside, inside the tolerance, warning delay 24.0 + 0.3 − 22.5 = 1.8 s, risk CRITICAL with first HIGH at 3 s); per-session results rows; the Results calculations (`buildView`) on 3 made-up sessions: totals, per-detector row, per-condition F1 (low light F1 0.00 — this found the "–" instead of 0 problem, fixed), per-participant mean ± SD, driver selection, risk table, filters; `/api/save-results` writes only simple `.csv` names (`../evil.csv`, `.sh` refused; test file deleted). Build (`TestResults` chunk 11 kB; Recharts shared with the Report) + lint clean. Pages render on the server (Results shows "Loading results…" first; NavBar has Results; Settings shows the driver's seat when a passenger is ticked).
  - **Not verified (user):** the Results page in the browser with real sessions (charts, filters, CSV buttons, Save all); the new columns in Supabase (re-run `schema.sql` first).
- **Results page + phone rule fix (user request, 2026-11-24)** after the first 3 real sessions (phone 0 of 6 caught):
  - Results page: the "N test sessions · N trials" line under the heading is removed; the **risk** row is removed and risk trials are left out of the Overall system row too (all risk trials expect a high level, so they have no negatives). Risk trials are still saved in the database. Checked in the browser on the real data: 5 detector rows, overall 51 trials, TP 24, FP 1, FN 9, TN 17 → 80.4 % / 96.0 % / 72.7 % / 0.83.
  - Cause of the phone misses: phone use needed phone + looking away, so a phone **at the ear** or held **in front of the face** (driver still facing the road) could never count; no phone-use event happened in any phone trial. Fix (`phoneEvent.ts`, `LiveMonitor.tsx`, `config.ts` `PHONE_NEAR_FACE_MARGIN` 0.75): a phone box whose centre is near the face box also counts as evidence (still ≥ 1.5 s). The old rule (phone + looking away) is kept. *(Checked with the real module: ear / in front of face / just below the chin = near; mount in the low corner / far side = not near; near face 2 s = phone use, 1 s = not yet; mount + road = no phone use; phone + down = phone use. Typecheck and build pass.)*
  - **Not verified (user):** a real test session with the camera. YOLO must still see the phone: a phone mostly hidden by the hand at the ear may not be found. Old sessions keep their old results (they were scored when they ended).
- **Browser run of a full test session** (2026-11-19, built-in browser, main-folder dev server; the pane blocks the camera, so a synthetic grey camera with **no face** was used — this checks the flow, not detection accuracy): Settings → Test mode → add TEST01 (uploaded) → Live shows the test panel → Start → calibration (failed, no face) → rest → 19 trials in order → auto-finish after 4 min 50 s → report. Speed 40 km/h normally, 80 km/h in trial 16. Camera alert spoken/shown with no face. Saved: 5 files in `evaluation/results/TEST01/<session>/`; Supabase: session (driver_side right), trip (performance 24.6 FPS, 24.1 ms/frame, YOLO 94 ms, warning→voice 0.22 s), 21 events (all 18 warnings with speech delay), 19 trials, 6 results; queue empty, nothing rejected. Results page: all tables + 2 charts, Save all → 6 CSVs in `evaluation/results/summary/`; no sideways scroll at 609 px.
  - **Logic review (user request, 2026-11-19):** formulas re-checked (accuracy, precision, recall, F1 = 2TP/(2TP+FP+FN), FPR, FNR, sample SD, TP-only delays; windows cannot overlap because the 2 s tolerance < 5 s rest). Browser session re-calculated by hand from trials.csv: accuracy 8/19 = 42.1 %, mean F1 (5 detectors) 0.20, TEST01 F1 = 4/15 = 0.27 — all match the page. **Bug fixed:** the warning delay used the first warning of any kind (in the browser run, a camera warning gave overspeed 4.33 s). Warning events now store `warningType` (logger) and `scoreTrial` only uses the detector's own warning or the critical one (`DETECTOR_WARNINGS`; yawning → mild). Checked: wrong-type warning ignored (3.2 s instead of 1.2 s), critical counts, only wrong-type → no warning delay, old trips without the type still work; all earlier metric tests pass; build + lint clean. Notes: "Overall accuracy" pools all trials incl. the 2 risk trials; "Mean F1 (detectors)" averages the 5 detectors (not risk); per-participant F1 pools all of a participant's trials.
  - **Found (for the user to decide):** detection delay = event start − cue (FINAL_PLAN formula), but event starts are back-dated to when the behaviour began, so it measures the participant's reaction, not the detector (overspeed shows 0.00 s); the warning delay includes the detector's confirmation time.
- [ ] Step 7 — Pilot test (user)
- [x] **Step 8 — The 3 enhancements** (2026-11-19)
  - **1. "Face not visible / camera too dark" alert:** `frameBrightness(video)` in `faceTracker.ts` (frame drawn at 32 × 24, average luma 0–255) every `BRIGHTNESS_CHECK_MS` (500); `cameraProblem` = 'dark' if below `DARK_BRIGHTNESS_LIMIT` (40), else 'no_face' if no face for `FACE_LOST_ALERT_SECONDS` (3). New warning type `camera` (priority after drowsy, episode type): "Face not visible or the camera is too dark. Please check the camera." Shown in the existing `AlertBanner` (no change needed); new "Camera" tile (OK / too dark / no face, light value).
  - **2. Head-tilt check:** eyes are not judged while the pitch is below −`EYE_CHECK_MAX_DOWN_PITCH_DEG` (20°), same as the ±25° yaw check; the attention check already reports it as looking down (same 20° limit).
  - **3. Blink rate:** `ear.ts` counts a blink when the eyes reopen after a closure ≤ `BLINK_MAX_SECONDS` (0.5 s); `blinkRate` = blinks in the last `BLINK_RATE_WINDOW_SECONDS` (60) per minute. "Blinks" tile; `blinkRate` and `brightness` logged in the samples / CSV.
  - **Verified** (Node): 0.2 s and 0.3 s closures → 2 blinks, a 1.0 s closure → not a blink; rate 2/min, back to 0 after 60 s; with no face the active warnings are camera, then distraction; with no problem no camera warning; samples carry blinkRate / brightness; build + lint clean; the Live page renders the Blinks and Camera tiles.
  - **Not verified (user):** dark room / covered camera → alert and voice; walk away → alert after 3 s; look down at the phone → no false DROWSY; normal blinking raises the blink count. The brightness limit 40 may need tuning in the pilot (Step 7).
- [x] **Fix — warnings out of sync in test mode** (2026-11-22, user report)
  - **Found in the real session data (Supabase):** (1) 9 warnings were logged with no voice start (`speech_delay_s` empty) — every one came while a cue or another warning was being spoken (e.g. 99.31 s after a cue at 98.71 s; 111.71 s at the same moment as a cue; 146.56 s during the 145.45 s warning). `announce()` and `speakCue()` both did `speechSynthesis.cancel()` and `speak()` at once, which cut off the cue and can make the browser drop the new message silently: banner shown, nothing heard. (2) In PO1's second session the drowsy warning came at the very cue time (44.37 s; 57.47 s vs a 57.22 s cue): the rest screen showed "Next: Close your eyes…", so the participant acted before the cue and the event fell outside the trial window.
  - **Files:** `core/warnings.ts` (one speech place: `speakAfterCurrent`, `speakInterrupting` with a `SPEECH_RESTART_DELAY_MS` pause after `cancel()`, `speakCueText`, `stopSpeech`; `announce()` waits while a cue is spoken, otherwise the newest warning replaces the older one as before), `core/testMode.ts` (`speakCue` uses `speakCueText`), `core/config.ts` (`SPEECH_RESTART_DELAY_MS` 150, `CUE_MAX_SPEAK_SECONDS` 8), `pages/LiveMonitor.tsx` (`stopSpeech()` on leaving the page; the rest shows "Get ready for the next trial…" instead of the next cue). No database or schema change.
  - **Verified** (real `warnings.ts` in Node with a silent fake speech engine that drops a message spoken in the same moment as cancel(), like the data shows): warning during a cue waits and the cue is not cut; cue during a warning cuts the warning and is spoken; a newer warning replaces an older one and is spoken; cue + warning in the same moment → cue, then warning; with nothing speaking a warning starts at once; `stopSpeech` also cancels a waiting message; voice off → nothing spoken; the old code's cancel-then-speak drops the message in this engine. Earlier metric / logger / Step 8 tests (24) and the warning-type tests pass; tsc, lint and build clean.
  - **Not verified (user):** hearing it in a real test session (laptop and phone). A warning given during a cue is now spoken right after the cue, so its speech delay includes that wait (it is the real delay the driver hears).
- [ ] Step 9 — Full data collection (user)
- [ ] Step 10 — Results into report and poster *(left out for now — user decision 2026-11-19)*
- **Schema re-run by the user** (2026-11-19): checked that `sessions.driver_side`, `test_trials.end_t`, `test_trials.warning_delay_s` and `trip_events.speech_delay_s` exist, and that the app key still cannot update rows (401).

## 4. Minor project → Major project (comparison for the viva)

| What | Minor project | Major project |
|---|---|---|
| Face points | MediaPipe Face Mesh | MediaPipe Face Landmarker (same points) |
| Tiredness | EAR, fixed 0.3, 15 frames | EAR + time-based closure + PERCLOS + yawning (MAR), personal calibration |
| Attention | — | Head direction → looking away detection |
| Phone | — | Pretrained YOLO finds the phone + head direction + time rule |
| Speed | — | Speed slider (simulated speed; phone GPS removed 07 Oct) + user's speed limit → overspeed |
| Driver choice | LEFT/RIGHT typed at start | Driver's seat setting (Right / Left / Auto = closest face) |
| Decision | One rule | Multimodal risk engine (LOW / MEDIUM / HIGH / CRITICAL) |
| Warning | Same beep every time | Voice messages that depend on the problem, with cooldown, escalation and no nagging at a red light |
| Output | OpenCV window | Light dashboard with animations, trip report, history, data export |
| Runs on | Windows laptop | Phone + laptop (browser) |

---

## 5. Decisions log

| Date | Decision | Reason |
|---|---|---|
| 2026-10-03 | Build as a **web app** (React + Vite) instead of a desktop Python app | Drivers use phones; the same app works on the phone and laptop with no installation |
| 2026-10-03 | **Keep MediaPipe** as the face backbone | Continuity with the minor project; gives eyes, mouth and head angle in one model |
| 2026-10-03 | Use a **pretrained YOLO** (no training) for phone detection only | Lightweight, free, no dataset needed; YOLO finds the object, the rules decide usage |
| 2026-10-03 | **User-set speed limit** (no map API) + speed slider for demos | Simple and reliable; a laptop has no GPS |
| 2026-10-03 | **Rule-based** risk engine (no ML model) | Transparent and easy to explain; ML is future work |
| 2026-10-03 | **Research evaluation = future work**; the app only logs data now | Short deadline (original target 04 Oct); working system first |
| 2026-10-03 | Every feature has a **fallback/demo mode** | A blocker should simplify a feature, never stop the whole system |
| 2026-10-03 | GSAP for UI polish only, done last | Functionality first; animations must not slow detection |
| 2026-10-03 | **No git** in this project | User's instruction |
| 2026-10-03 | Laptop runs on **plain HTTP** (`npm run dev`); phone uses **HTTPS** (`npm run dev:phone`) | The self-signed certificate caused a "connection is not private" warning; localhost doesn't need HTTPS for the camera, and only the phone does |
| 2026-10-03 | Tailwind **v4** with the `@tailwindcss/vite` plugin (no config file) | The current version that Vite installs; simpler setup |
| 2026-10-04 | Risk score = **maximum points per factor** (drowsy 60, phone 50, overspeed 50, distraction 40, yawn 20; sum capped at 100) instead of the plan's normalised weights | With normalised weights, a single serious hazard (eyes closed 2 s) only scored 30 = MEDIUM; with points it reaches HIGH by itself and combinations reach CRITICAL naturally. The order of importance is unchanged. |
| 2026-10-04 | **Prepared for Vercel deployment** (vercel.json for page links, root .gitignore excluding the 1 GB `tools/` folder, Node version in package.json, READMEs). The user uploads to GitHub and deploys themselves. | Share a live HTTPS link of the progress so far; HTTPS also removes the certificate warning on phones |
| 2026-10-04 | **No "eyes on the road" or phone voice warning when the vehicle is stopped** (known speed < 5 km/h, e.g. a red light); drowsy/overspeed/critical warnings still speak; unknown speed counts as moving | User decision; matches the original plan; avoids nagging the driver while parked |
| 2026-10-04 | Mild-fatigue trigger written as **"2 yawns in 10 min"** (`MILD_FATIGUE_YAWNS_PER_10MIN: 2`) instead of a severity fraction 0.67 | The test showed 2 ÷ 3 = 0.6667 < 0.67, so the rounded fraction never triggered; a plain count is clearer |
| 2026-10-04 | YOLO export done in a **separate Python venv** (`tools/yolo-venv`) | Keeps the global Python (and the minor project's setup) untouched; the venv is only needed once |
| 2026-10-06 | **PERCLOS only reported after 30 s of eye data** (`PERCLOS_MIN_SECONDS`) — bug fix | At the start, a few seconds of data made one long blink look like 15 %+ PERCLOS → false fatigue warnings and false high risk (found by the Phase 5 trip test) |
| 2026-10-06 | Trip logger records **1 sample per second** (plan said ~5/s); events keep exact times | localStorage holds ~5 MB: 5/s ≈ 4–5 MB per hour (would not fit), 1/s ≈ 0.9 MB per hour |
| 2026-10-06 | **Safety score = 100 − average risk score − event penalties** (eye-closure 8, phone 8, drowsiness 6, overspeed 5, distraction 4, yawn 2), clamped 0–100 — instead of "events per hour" | Events per hour explode on short trips (1 event in 3 min = 20/h → score 0) |
| 2026-10-06 | **The user manages git / GitHub / Vercel**; Claude never commits or pushes (read-only `git status` only) | User's instruction; the user set up the repository themselves |
| 2026-10-06 | Phase 6 order: **small fixes → GSAP → testing → docs** | Functionality first; polish only after the fixes |
| 2026-10-06 | **Phone layout:** warning, risk ring and status right below the camera; page title hidden on phones | The driver had to scroll to see the risk ring |
| 2026-10-06 | **oxlint ignores `public/` and `dist/`** | They hold vendored MediaPipe / ONNX files and build output, not our code |
| 2026-10-06 | **Report and History pages lazy-loaded** (React `lazy` + `Suspense`) | Recharts is only needed there; the main file got 41 % smaller, so Home and Live open faster |
| 2026-10-06 | A small **build-only Vite plugin drops the unused ONNX Runtime `.wasm`** copy | The app always loads its own copy from `public/models/ort/`; the build went from 65 to 51 MB |
| 2026-10-06 | **Animations run only on changes** (level change, new warning, page opening) and **respect "reduce motion"** | Animations must never slow detection; some users ask for less motion |
| 2026-10-06 | **"Driver's seat" setting (Right / Left / Auto)** decides which face is the driver when several are visible; default Auto = largest face (old behaviour). Named by **seat** (not "left/right driving") because road side and seat side are opposite | User request; brings back the minor project's LEFT/RIGHT choice. Mirrored screen → seat side = screen side; MediaPipe's raw x is the opposite |
| 2026-10-06 | **`MAX_FACES` 2 → 3** | User decision: with 3 people in view, searching only 2 faces could miss the driver; small speed cost |
| 2026-10-06 | **Light "paper and ink" theme** replaces the dark theme; colours are named once as Tailwind `@theme` tokens in `index.css`; no new library or web font. Report/History layout unchanged; Home and Live re-laid out for laptops | User request: a light, modern look that doesn't look like a typical AI template; better use of laptop width |
| 2026-10-07 | **No page fade on the Live and Report pages** (Home, History, Settings keep it) | User decision: the fade made these pages feel slower to open |
| 2026-10-07 | A **score ring replaces the shield icon** next to the safety score (Report layout unchanged) | User decision: the plan's ring around the score would have changed the Report layout |
| 2026-10-07 | The **Live entrance pause during model start-up is left as is** | The pause is MediaPipe blocking the page ~0.3 s while it starts, not the animation; the user chose not to change it |
| 2026-10-07 | **Keep screen on** (Wake Lock, `wakeLock.ts`), on by default, only while the Live page is open | A phone on the dashboard must not go to sleep during monitoring; browser API, no package |
| 2026-10-07 | **Blinks (≤ 0.5 s) add no drowsy risk and are left out of PERCLOS** (`BLINK_MAX_SECONDS`); a longer closure counts in full | User report: the Drowsiness bar moved on every blink; normal blinking alone gave ~5 % PERCLOS (~11 drowsy points). Differs from textbook PERCLOS (which includes blinks) — user chose this |
| 2026-10-07 | **Eyes are judged only while the head is within ±25° left/right** (`EYE_CHECK_MAX_YAW_DEG`); not for looking down | At a far turn the hidden eye's landmarks collapse → false DROWSY!; the turn is already reported as looking away. A drowsy head drops forward, so pitch is not excluded |
| 2026-10-07 | **Kept: PERCLOS adds drowsy risk at any level** (not only from 15 %), so after an eye closure "Main risk" can stay Drowsiness for up to 60 s | User decision after a check: status label and voice warnings were balanced (1 closure + 6 glances + 1 phone → 1 / 6 / 1 warnings); only "Main risk" favoured drowsiness (one 2 s closure outweighed six 3 s glances). Option "PERCLOS counts only from 15 %" was offered and not chosen |
| 2026-10-07 | **Renamed "DriveSafe AI" → "DriveSafe"** with the subline **"Driver Drowsiness Detection System 2.0"** (browser tab title, menu-bar wordmark, Home text, all docs). The small orange "Driver safety monitor" label above the Home headline was removed (user request) so the headline starts at the top | User request: shows the link to the minor project (drowsiness detection, version 2) |
| 2026-10-07 | **Phone: 1 s hold after each detection (`PHONE_HOLD_MS`) + confidence 0.4 → 0.25** | User report: phone use was slow / tilted or far phones missed. One missed YOLO run restarted the timer; 0.25 is YOLO's default. Bigger input / multi-threading not done (slower or needs server headers) |
| 2026-10-07 | **Phone GPS removed for the time being; speed comes only from the speed slider** (Speed source setting, GPS reading, accuracy filter, smoothing and haversine fallback removed; the slider is always shown on Live) | User decision. Overspeed, risk engine speed context and the red-light rule are unchanged and now use the slider |
| 2026-10-07 | **Settings: "Your data" moved to the left column**; columns renamed "Driving and data" / "Warnings and screen"; both end at the same height (the right-hand cards share the extra space) | User request after the GPS removal left the left column short (361 vs 512 px). Now both 158–659 px at 1280 px |
| 2026-10-07 | **Trip Report → PDF** via the browser's print window ("Save as PDF") + a print layout in `index.css`; no PDF library | User request; user chose this over jsPDF + html2canvas (a new ~400 kB dependency, charts as pictures) |
| 2026-10-07 | Settings: **Your data** card (export all / delete all trips) + **quick speed buttons** 40 / 60 / 80 / 100 | User request: useful features and balanced Settings columns |
| 2026-11-19 | **Continuous loud alarm while the shown risk is CRITICAL** (square wave, 1400 / 1000 Hz, 250 ms on / 150 ms off, volume 0.6); the two short critical beeps in `announce()` removed; alarm plays even with voice off | FINAL_PLAN D8 Fix A: two quiet beeps every 8 s were not noticeable enough at the most dangerous level. Uses the shown (hysteresis) level so it does not stutter |
| 2026-11-19 | **Risk ring shows the score clamped into the shown level's band** (display only; logs keep the real score) | FINAL_PLAN D8 Fix B: the ring used the instant score while the level uses hysteresis, so "HIGH" could show with a nearly empty ring |
| 2026-11-19 | **Supabase database** with a localStorage queue; text ids made by the app + upsert ignoring duplicates; RLS: anon may only read + add (no update / delete); trip samples not uploaded; refused rows set aside in `drivesafe-db-rejected` | FINAL_PLAN Step 3: shared research data from phone + laptop that survives offline use and can't be altered from the app. Setting refused rows aside stops one bad row blocking every later upload |
| 2026-11-19 | **Session logs written by a Vite dev-server plugin** (`POST /api/save-log` → `evaluation/results/<participant>/<session-id>/`), download as the fallback | FINAL_PLAN Step 4: a browser can't write into the project folder; a plugin in `vite.config.ts` needs no new package or server, and the phone already uses the laptop's dev server |
| 2026-11-19 | **Test mode:** fixed-timeline script of 19 spoken cues (5 s rest before each), started after calibration; the script sets the simulated speed; cues interrupt warnings; trials saved with empty detected / event_t (matched in Step 6); setup on Settings → Research | FINAL_PLAN Step 5: automatic ground truth with no video labelling; the same timing for every participant; overspeed trials need no second person moving the slider |
| 2026-11-19 | **Trials scored when the session ends** (in the app, not later): window cue → end + 2 s; detection = event start in the window; risk trials = highest shown level; results saved per session and detector; Results page only aggregates | FINAL_PLAN Step 6 / D4: the 1-per-second samples (needed for risk levels) exist only on the device, so scoring at the end needs no extra uploads; the database rows are insert-only |
| 2026-11-22 | **Test mode speech:** warnings wait while a cue is spoken; a message that cuts off another is spoken after a 150 ms pause; the rest no longer shows the next cue | Real data: warnings were silently lost when speech overlapped, and participants acted on the "Next:" text before the cue |
| 2026-11-20 | **Results page = per-detector table + overall system only** (filters, condition / participant / device / driver-selection / risk tables, charts and Save all removed from the page) | User request: keep only the parameter-wise table and the overall system accuracy, precision, recall, F1 |
| 2026-11-19 | **Warning delay uses only the detector's own warning type (or critical)** | Logic review: the first warning of any kind could belong to another problem (seen in the browser run) |
| 2026-11-19 | **F1 = 2·TP / (2·TP + FP + FN)** | Same as 2PR/(P+R) but gives 0 (not "unknown") when nothing is detected; found by the Results-page test |
| 2026-11-19 | **Driver selection truth = the driver's seat entered for passenger sessions**; correct = the followed face is the outermost face on that side | FINAL_PLAN C4 needs a truth; the tester knows where the driver sits |
| 2026-11-19 | **Step 8:** camera alert = brightness < 40 or no face 3 s, as a new warning type; no eye check below −20° pitch; blink = closure ≤ 0.5 s | FINAL_PLAN D7: monitoring must not stop silently; looking down lowers EAR; blink rate is a standard fatigue indicator |
| 2026-11-19 | **Steps 6 and 8 done together, Step 10 left out** | User request: build the rest now, test everything at the end |
| 2026-11-19 | **Database queue:** only PostgreSQL data errors (class 22 / 23) set a row aside; anything else (incl. a missing column) waits | Found in Step 5: before the schema is re-run, a missing column would otherwise have set every new row aside |

---

## 6. Future work (for the presentation)

- **Research evaluation:**
  - Record controlled test videos and label them.
  - Compare the minor project (baseline) with this system.
  - Measure accuracy, precision, recall, F1, false alarms, detection delay and FPS.
- **Tuning:** adjust the risk-engine weights and thresholds using that data.
- **Warnings study:** compare the fixed beep with the adaptive voice warnings.
- Train a custom YOLO model for "phone in hand / phone at ear".
- Combine hand tracking with phone detection.
- Better gaze (eye direction) estimation.
- An ML-based risk prediction model and personalised models.
- Phone GPS speed (built in Phase 3, removed for now) — add back.
- Automatic road speed-limit detection from maps.
- Performance optimisations (Web Workers, WebGPU).
- Move MediaPipe / YOLO to a Web Worker (model start-up blocks the page ~0.3 s).
- Installable offline app (PWA / service worker).
- Test on iPhone / Safari.
- A cloud backend for fleet owners, and a large real-world user study.

---

## 7. Next chat should start with:

> **"Read CLAUDE.md, docs/progress.md, docs/CLAUDE.md (Phase 6 + Final plan sections) and docs/FINAL_PLAN.md. Phases 0–6 are built. Final plan Steps 1 (continuous CRITICAL alarm), 2 (risk ring matches the level) and 3 (Supabase database: supabase/schema.sql + core/db.ts, offline queue) and 4 (session log files: /api/save-log in vite.config.ts + core/sessionLog.ts) are done; the user's live checks are pending. Step 5 (test mode: core/testMode.ts, Settings → Research, TestBar on Live) is done; the user re-runs supabase/schema.sql and tests a session with the camera. Steps 6 (core/testMetrics.ts + /results page) and 8 (camera alert, head-tilt check, blink rate) are also done. The user re-runs supabase/schema.sql and then tests everything (Steps 1–8) with the camera; Step 7 (pilot) and 9 (data collection) are the user's; Step 10 was left out by the user. One step at a time. Never commit or push to git."**
