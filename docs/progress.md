# DriveSafe AI — Project Progress

> **Read this first in every new chat.** This file tracks what is done, what is next, and what to say in the viva.
> Full plan: [PLAN.md](PLAN.md) · Project guide (per phase): [CLAUDE.md](CLAUDE.md) · Viva notes: [VIVA_NOTES.md](VIVA_NOTES.md) · User guide: [USER_GUIDE.md](USER_GUIDE.md) · Global rules: [../CLAUDE.md](../CLAUDE.md)

---

## 1. The project in one paragraph

My minor project was a Python program that watched the driver's eyes through a webcam (using MediaPipe face landmarks). It used the **EAR (Eye Aspect Ratio)** to beep if the eyes stayed closed for 15 frames.
For the major project I am turning it into **DriveSafe AI**, a web app that runs on a **phone (mounted on the dashboard) or a laptop**. It does five things:
1. Checks for **drowsiness** (eyes closing, yawning).
2. Checks whether the driver is **looking at the road** (head direction).
3. Uses **YOLO** to see if a **mobile phone** is in view while the driver looks down.
4. Uses **GPS** to check for **overspeeding**.
5. Combines all of this into one **risk level** (LOW / MEDIUM / HIGH / CRITICAL) and **speaks a warning** that fits the situation.

After the trip it shows a **safety report**.

**Positioning statement (use this in the presentation):**
*"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, GPS-based speed monitoring, multimodal risk assessment, and adaptive voice warnings."*

**Deadline:** all features working by **2026-10-04**.

---

## 2. Overall status

Status key: ⬜ Not started · 🟡 In progress · ✅ Done · ⚠️ Done using fallback

| # | Phase | What it means in simple words | Target time | Status |
|---|---|---|---|---|
| 0 | Planning & docs | Make the plan, this progress file and CLAUDE.md | 03 Oct, ~10 min | ✅ |
| 1 | Foundation + camera + EAR | Create the web app, open the camera, bring the minor-project eye logic into it | 03 Oct, ~2.5 h | ✅ |
| 2 | Yawning + head direction | Detect yawns and whether the driver is looking away from the road | 04 Oct, ~2.5 h | ✅ |
| 3 | Phone (YOLO) + speed (GPS) | Spot a phone in the camera, read the speed and catch overspeeding | 04 Oct, ~3 h | ✅ |
| 4 | Risk engine + voice warnings | Join everything into one risk level and speak the right warning | 04 Oct, ~2 h | ✅ |
| 5 | Trip log + report + history | Record the trip, show the safety report, save past trips, export data | 04 Oct, ~2.5 h | ⬜ |
| 6 | Animations + final testing + docs | Make the UI smooth with GSAP, test everything, prepare the viva material | 04 Oct afternoon, ~2.5 h | ⬜ |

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
- [x] **Add Tailwind CSS** — a quick way to style the pages so they look modern (dark dashboard look).
- [x] **Turn on HTTPS for the phone** — phones only allow camera and GPS on secure (https) pages, so we add a small plugin (`basic-ssl`).
- [x] **Create the 5 pages (empty for now)** — Home, Live Monitoring, Trip Report, History, Settings, with a menu to move between them (bottom tab bar on phones, top bar on laptops).
- [x] **Open the camera** (`camera.ts`) — ask permission and show the front camera like a mirror. If it fails, show a clear message with a "Try again" button. *(Error screen checked; live feed to be confirmed on laptop + phone.)*
- [x] **Show FPS** — frames per second, which tells us how fast the app is running.
- [x] **Settings file** (`config.ts`) — one place that holds all numbers (thresholds, timings) so they are easy to change and explain.
- [x] **Shared notice board** (`signals.ts`) — one `DriverSignals` object where every detector writes what it found; later the risk engine, warnings and logger read from it.
- [x] **Load MediaPipe Face Landmarker** (`faceTracker.ts`) — the same face-point technology as the minor project, now running inside the browser. Model files are stored inside the app, so it works offline. *(Model loading checked; face detection on live camera to be confirmed.)*
- [x] **Pick the driver's face** — if more than one face is visible, choose the biggest (closest) face. *(The minor project's left/right choice will be added to Settings later if needed.)*
- [x] **EAR calculation** (`ear.ts`) — measures how open the eyes are, using the *same formula and same eye points* as the minor project. *(Checked: gives exactly the same numbers as the Python minor-project code.)*
- [x] **Eyes-closed timer** — instead of counting 15 frames, count **seconds** (e.g. eyes closed ≥ 1.5 s = drowsy). This works the same on slow and fast phones. *(Checked with simulated 30 FPS and 10 FPS: same result.)*
- [x] **PERCLOS** — the percentage of time the eyes were closed in the last 60 seconds. A standard tiredness measure. *(Checked: 15 s closed out of 60 s = 25 %.)*
- [x] **Live screen v1** — show the camera with face points drawn on it, a status (No face / Awake / Eyes closed / DROWSY!), tiles for EAR, eyes-closed time, PERCLOS, drowsy events and FPS, and play a simple beep while drowsy. *(Layout checked on phone + laptop size; live behaviour to be tested with a real camera.)*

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
- Live screen: face points over the video, status label, tiles (EAR, eyes-closed time, PERCLOS, drowsy events, FPS) and a placeholder beep.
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
- Live screen: 12 tiles; the status shows the most serious state (DROWSY > DISTRACTED > YAWNING).
- **The user tested it live on 2026-10-04:** calibration, yawns, distraction events and drowsiness work.
- **Fix (04 Oct):** looking RIGHT showed "Left". Cause: MediaPipe measures the head in the camera image, which is not mirrored, so the driver's right is the image's left. Fixed by flipping the left/right (yaw) sign in one place (`getHeadPose` in `headPose.ts`). *(User re-tested 04 Oct: works.)*
- **Not changed:** leaving the camera view for ≥ 2 s also counts as a distraction ("Away"); Phase 5 Start Trip will reset counters.

---

### Phase 3 — Phone Detection (YOLO) + Speed (GPS) ✅

**What we are building:**
Use a **ready-made (pretrained) YOLO model** to find a mobile phone in the camera image. Use the phone's **GPS** to read the speed and warn when it is above the limit the user sets.

**Why it is needed:**
Phone use and overspeeding are two major causes of accidents. They are also new "senses" that the minor project didn't have, which makes the system **multimodal**.

**Checklist:**
- [x] **New settings + notice-board fields** — added the phone and speed numbers to `config.ts` and the new fields to `DriverSignals`.
- [x] **Get the YOLO model** — converted the pretrained YOLO11n model to ONNX format with one Python command (no training needed), in a separate Python environment (`tools/yolo-venv`) so the main Python stays untouched. Saved as `app/public/models/yolo11n.onnx` (10 MB). Checked: class 67 = "cell phone". Also installed `onnxruntime-web` (runs the model in the browser) and stored its files inside the app.
- [x] **Run YOLO in the browser** (`phoneDetector.ts`) — using ONNX Runtime Web, about 3–5 times per second (not every frame, to keep the app fast). *(Model loads in the browser in about 2 s; one detection takes about 100 ms on the laptop. Checked against the official Ultralytics Python code on a sample photo: same objects found, box positions within 1 %.)*
- [x] **Keep only "cell phone"** — YOLO knows 80 objects; we only use class 67, "cell phone". Duplicate boxes for the same phone are removed (NMS). *(No false phone in the test photo; a real phone is tested with the camera later.)*
- [x] **Draw the phone box** on the camera view — orange box with "phone NN%" (the label is flipped back so it reads correctly on the mirrored video). *(To be checked with a real phone.)*
- [x] **Phone-use rule** (`phoneEvent.ts`) — the phone is visible **AND** the driver is looking down/away **AND** this lasts ≥ 1.5 s → "possible phone use". (YOLO only finds the phone; MediaPipe tells where the driver looks; the rule combines both.) *(Checked with simulated data: phone + looking at the road = no event; looking down without a phone = no event; phone + down 2.5 s = 1 event.)*
- [x] **"Simulate phone" switch** (demo mode) — pretend a phone is detected, so the whole warning chain can be shown even if YOLO is slow. Shown on the Live page when Demo mode is on. *(Checked in the browser: switch on + driver looking away → PHONE! and 1 phone-use event.)*
- [x] **Read GPS speed** (`speed.ts`) — use the browser's location feature to get speed in km/h, smoothed (average of the last 5 readings) so it doesn't jump around. Inaccurate readings (worse than 50 m) are ignored. If the phone gives no speed, it is calculated from the distance between two GPS points. *(Checked with fake GPS data; real GPS to be tested on the phone.)*
- [x] **Distance travelled** — speed × time, added up continuously (works the same for real GPS and the demo slider). Also average and max speed. *(Checked: 60 km/h for 1 minute = 1.00 km.)*
- [x] **Settings page** — the user sets their **speed limit** (10–200 km/h, default 60), chooses the **speed source** (Phone GPS or Simulation slider; phones start on GPS, laptops on Simulation) and turns **Demo mode** on/off. Saved in the browser, so it is remembered. *(Checked: values are remembered after reload; an invalid limit is rejected.)*
- [x] **Overspeed rule** — speed > limit + 5 km/h for ≥ 3 seconds → overspeed event, and record how long it lasted. Also the total overspeed time. *(Checked: 64 km/h with a 60 limit = OK; 70 km/h for 5 s = 1 event.)*
- [x] **Speed slider** (demo mode) — a laptop has no GPS, so a slider (0–160 km/h) lets us set a fake speed for testing and the demo. Shown when the speed source is Simulation. *(Checked in the browser: 80 km/h with a 60 limit → OVERSPEED after 3 s, 1 event.)*
- [x] **Live screen update** — new tiles for Phone, Phone use, Speed, Overspeed and Distance; the status now also shows **PHONE!** and **OVERSPEED!** (priority: Drowsy > Phone > Distracted > Overspeed > Yawning).
- [x] **Live test of Phase 3** — real phone in front of the camera, real GPS on the Android phone, note FPS with YOLO on laptop and phone. *(User tested 04 Oct on laptop and phone: everything works.)*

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
- "GPS adds a third sense (speed), apart from the face and objects."

**Notes / what actually happened:**
- Exported the pretrained YOLO11n to ONNX once (separate Python venv), and run it in the browser with ONNX Runtime Web (WASM-only build) about 4 times per second. Checked against the official Ultralytics Python code on a sample photo: same detections.
- Phone-use rule = phone (YOLO or demo switch) + looking away (MediaPipe) + ≥ 1.5 s.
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

### Phase 5 — Trip Logging, Report & History ⬜

**What we are building:**
A **Start Trip / End Trip** button. During the trip the app records everything. At the end it shows a **Trip Report**, saves the trip to **History**, and lets us **download the data** (CSV/JSON).

**Why it is needed:**
Drivers (and fleet owners) can see how safely they drove. The saved data is also what we will use later for the research paper.

**Checklist:**
- [ ] **Data recorder** (`logger.ts`) — about 5 times per second, save the time, EAR, MAR, eyes-closed time, yawn, head angles, attention, phone, speed, overspeed, risk level and warning spoken. Also keep a list of events.
- [ ] **Trip calculations** (`tripStats.ts`) — duration, distance, average speed, max speed, and counts of each event type.
- [ ] **Attention score** — % of the trip spent looking at the road.
- [ ] **Overall safety score (0–100)** — start from 100 and subtract points for each event and for time spent at high risk.
- [ ] **Most significant risk factor** — the problem that added the most risk during the trip.
- [ ] **Trip Report page** — all the numbers above as cards.
- [ ] **Charts** (Recharts) — risk over time, event breakdown, EAR/MAR over time.
- [ ] **History page** — list of past trips (saved in the browser's localStorage).
- [ ] **Export buttons** — download CSV and JSON files.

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
- _(fill in while working)_

---

### Phase 6 — GSAP Animations + Final Testing + Docs ⬜

**What we are building:**
Make the app **look polished** with smooth GSAP animations, test the full demo on the phone and laptop, fix bugs, and prepare the presentation material.

**Why it is needed:**
A smooth, professional UI makes the demo impressive. Final testing makes sure nothing breaks in front of the examiners.

**Checklist:**
- [ ] **Dashboard entrance** — cards slide/fade in when the Live page opens.
- [ ] **Risk-level animation** — the risk ring smoothly changes colour/size between LOW → CRITICAL.
- [ ] **Alert banner** — slides in when a warning happens and slides out after.
- [ ] **Counting numbers** — report numbers count up from 0.
- [ ] **Safety score ring** — draws itself around the score.
- [ ] **Smooth page changes** — a soft fade between pages.
- [ ] **Respect "reduce motion"** — if the user's device asks for less animation, turn animations off.
- [ ] **Check speed** — make sure FPS stays the same with animations on and off (animations must never slow down detection).
- [ ] **Full demo test on laptop and phone:**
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
- [ ] **Fix bugs** found in testing.
- [ ] **README** — how to install and run.
- [ ] **Architecture diagram + screenshots** in `docs/`.
- [ ] **Final check of `docs/VIVA_NOTES.md`**: make sure every phase is covered and matches what was actually built.
- [ ] *(Only if time is left)* Put the app online on Vercel.

**How we test it:**
The full 10-step demo works from start to finish on both the laptop and the phone.

**Fallback if stuck:**
- GSAP causes problems → use plain CSS transitions or a static UI. Functionality is more important.

**Viva talking points:**
- "Animations are used only where they help the driver understand the state, for example risk changes and alerts. They never interfere with real-time detection."

**Notes / what actually happened:**
- _(fill in while working)_

---

## 4. Minor project → Major project (comparison for the viva)

| What | Minor project | Major project |
|---|---|---|
| Face points | MediaPipe Face Mesh | MediaPipe Face Landmarker (same points) |
| Tiredness | EAR, fixed 0.3, 15 frames | EAR + time-based closure + PERCLOS + yawning (MAR), personal calibration |
| Attention | — | Head direction → looking away detection |
| Phone | — | Pretrained YOLO finds the phone + head direction + time rule |
| Speed | — | GPS speed + user's speed limit → overspeed |
| Decision | One rule | Multimodal risk engine (LOW / MEDIUM / HIGH / CRITICAL) |
| Warning | Same beep every time | Voice messages that depend on the problem, with cooldown |
| Output | OpenCV window | Modern dashboard, trip report, history, data export |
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
| 2026-10-03 | **Research evaluation = future work**; the app only logs data now | Deadline is 04 Oct; working system first |
| 2026-10-03 | Every feature has a **fallback/demo mode** | A blocker should simplify a feature, never stop the whole system |
| 2026-10-03 | GSAP for UI polish only, done last | Functionality first; animations must not slow detection |
| 2026-10-03 | **No git** in this project | User's instruction |
| 2026-10-04 | Risk score = **maximum points per factor** (drowsy 60, phone 50, overspeed 50, distraction 40, yawn 20; sum capped at 100) instead of the plan's normalised weights | With normalised weights, a single serious hazard (eyes closed 2 s) only scored 30 = MEDIUM; with points it reaches HIGH by itself and combinations reach CRITICAL naturally. The order of importance is unchanged. |
| 2026-10-04 | **Prepared for Vercel deployment** (vercel.json for page links, root .gitignore excluding the 1 GB `tools/` folder, Node version in package.json, READMEs). The user uploads to GitHub and deploys themselves. | Share a live HTTPS link of the progress so far; HTTPS also removes the certificate warning on phones |
| 2026-10-04 | **No "eyes on the road" or phone voice warning when the vehicle is stopped** (known speed < 5 km/h, e.g. a red light); drowsy/overspeed/critical warnings still speak; unknown speed counts as moving | User decision; matches the original plan; avoids nagging the driver while parked |
| 2026-10-04 | Mild-fatigue trigger written as **"2 yawns in 10 min"** (`MILD_FATIGUE_YAWNS_PER_10MIN: 2`) instead of a severity fraction 0.67 | The test showed 2 ÷ 3 = 0.6667 < 0.67, so the rounded fraction never triggered; a plain count is clearer |
| 2026-10-04 | YOLO export done in a **separate Python venv** (`tools/yolo-venv`) | Keeps the global Python (and the minor project's setup) untouched; the venv is only needed once |
| 2026-10-03 | Laptop runs on **plain HTTP** (`npm run dev`); phone uses **HTTPS** (`npm run dev:phone`) | The self-signed certificate caused a "connection is not private" warning; localhost doesn't need HTTPS for the camera, and only the phone does |
| 2026-10-03 | Tailwind **v4** with the `@tailwindcss/vite` plugin (no config file) | The current version that Vite installs; simpler setup |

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
- Automatic road speed-limit detection from maps.
- Performance optimisations (Web Workers, WebGPU).
- A cloud backend for fleet owners, and a large real-world user study.

---

## 7. Next chat should start with:

> **"Read CLAUDE.md, docs/progress.md and docs/CLAUDE.md. Phases 1–4 are complete and tested. Wait for the user to say when to start Phase 5 (trip logging, report, history) — do not plan or start it before that."**
