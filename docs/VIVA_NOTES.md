# DriveSafe — Viva Notes

**Driver Drowsiness Detection System 2.0**

> Plain-language explanations and likely examiner questions.
> Covers **Phases 1–6**. Still open: the user's real-camera demo run on laptop and phone (Task 6.9).
> Rule for these notes: only describe as working what is actually working.
> Last updated: 2026-10-07.

---

## Contents
- **Part A** — The project at a glance (pitch, problem, objectives, minor → major, architecture, tech stack)
- **Part B** — Phase by phase (1–5)
- **Part C** — Deployment
- **Part D** — How everything was tested
- **Part E** — Bugs found and fixed
- **Part F** — Design decisions and changes from the plan
- **Part G** — Limitations and future work
- **Part H** — Quick-fire examiner questions
- **Phase 6** — Polish, performance, testing and docs (after Part H)

---

# Part A — The project at a glance

## A1. The 1-minute pitch
"My minor project detected drowsiness with a webcam. It used MediaPipe face landmarks and the Eye Aspect Ratio, and beeped when the eyes stayed closed for 15 frames.

My major project, **DriveSafe — Driver Drowsiness Detection System 2.0**, extends this into a **multimodal driver safety monitoring system** that runs in the browser of a **phone or laptop**. It:
- detects **drowsiness**: long eye closure, PERCLOS, yawning;
- detects **distraction**: where the head is pointing;
- detects a **mobile phone** with a pretrained **YOLO** model, combined with where the driver is looking;
- checks **overspeeding** against a user-set limit (the speed comes from a **speed slider** for now).

All of these feed a transparent, rule-based **risk engine** that gives one risk score and a level: LOW, MEDIUM, HIGH or CRITICAL. The app then speaks **adaptive voice warnings** that fit the problem. Each trip is recorded and summarised in a **Trip Report** with a **safety score**, saved in History, and can be exported as PDF (the report) or CSV/JSON (the data) for future research. Everything runs on the device; no video is uploaded."

**Positioning statement:** *"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, speed monitoring against a user-set limit, multimodal risk assessment, and adaptive voice warnings."*

## A2. Problem and motivation
- Drowsiness, looking away from the road, phone use and speeding are major causes of road accidents. Taking the eyes off the road for more than about 2 seconds sharply increases crash risk.
- My minor project only watched **one signal** (eyes) with **one fixed rule** and a **fixed beep**. It could not see a distracted driver, a phone or overspeeding, and the constant beep is easy to ignore.
- Most drivers already carry a **smartphone** with a camera, so a phone app can do this **without extra hardware**.

## A3. Objectives (all met in Phases 1–5)
1. Re-implement the minor project's EAR logic in a modern app that runs on phones and laptops.
2. Add more fatigue signals: PERCLOS, yawning (MAR), and personal calibration.
3. Add attention monitoring: head direction and distraction events.
4. Add phone detection with a pretrained YOLO, and speed monitoring with overspeed detection.
5. Combine everything into one explainable **risk level** with **adaptive voice warnings**.
6. Record trips, show a **Trip Report** with a safety score, keep a **History**, and **export data** for research.

## A4. What is new compared to the minor project?

| Aspect | Minor project | Major project (DriveSafe) |
|---|---|---|
| Platform | Python script on a Windows laptop | Web app on phone **and** laptop (browser) |
| Face points | MediaPipe Face Mesh | MediaPipe Face Landmarker (same 478-point numbering) |
| Tiredness | EAR, fixed 0.3, 15 frames | EAR with **time** (1.5 s), **PERCLOS**, **yawning (MAR)**, **personal calibration** |
| Attention | — | Head direction → looking away (≥ 2 s) + attention score |
| Phone | — | Pretrained **YOLO** finds the phone + head direction + time rule |
| Speed | — | Simulated speed (**slider**) vs user limit → overspeed |
| Decision | One rule | **Multimodal risk engine** (score 0–100, 4 levels, main reason) |
| Warning | Same beep every time | **Adaptive voice warnings** (type, severity, repetition, cooldown) |
| Output | OpenCV window | Dashboard, **Trip Report**, **History**, **PDF / CSV / JSON export** |

**What is NOT claimed:** the individual techniques (EAR, MAR, PERCLOS, YOLO, head pose) are not new. The contribution is **integrating** them into one transparent risk engine with adaptive warnings and trip analytics, running fully on a phone. Formal accuracy evaluation is **future work**.

## A5. Architecture

```
                  CAMERA (front)                            speed slider
                        │                                        │
        ┌───────────────┴────────────────┐                       │
   MediaPipe Face Landmarker       YOLO11n (ONNX)                │
   (every frame)                   (~4 times / s)                │
        │                                │                       │
  EAR · MAR · head angles          "cell phone" box        speed vs limit
        │                                │                       │
  eyes / yawn / attention ──────► phone-use rule            overspeed
        │                    (phone + away, or near face, 1.5 s) │
        └───────────────┬────────────────┴───────────────────────┘
                        ▼
              DriverSignals  (shared "notice board")
                        │
          ┌─────────────┼──────────────┬───────────────┐
          ▼             ▼              ▼               ▼
     Risk engine   Voice warnings   Live screen   Trip logger
   (score + level)                                     │
                                                       ▼
                                   Trip Report · History · PDF/CSV/JSON
```

**One frame, step by step:**
1. **Face:** detect the face → EAR, MAR, head angles.
2. **Calibration:** for 3 s after the face is first seen (and again at Start Trip / Recalibrate), learn the personal limits.
3. **Detectors:** eyes (drowsy?), yawn, attention (looking away?).
4. **Phone:** YOLO about 4 times per second → phone-use rule.
5. **Speed:** slider → overspeed, distance.
6. **Write** all results into `DriverSignals`.
7. **Risk engine** → score, level, main reason.
8. **Warnings** → maybe speak a message.
9. **Trip logger** (if a trip is running) → record.
10. **Screen** updates 10 times per second.

**Why a shared `DriverSignals` object?** Every detector writes there, and the risk engine, warnings and logger only read from it. Modules are independent, so any detector can be swapped for a fallback or a demo value (e.g. "Simulate phone" instead of YOLO) without touching the rest.

## A6. Tech stack (all free and open source)

| Part | Technology | Why |
|---|---|---|
| App | **React + TypeScript + Vite** | Reusable components; types catch mistakes early; fast development server |
| Styling | **Tailwind CSS** + lucide-react icons | Light "paper and ink" theme from colour tokens in `index.css`; mobile-first |
| Animation | **GSAP** + `@gsap/react` | Polish only; respects reduce motion; no FPS loss (measured) |
| Pages | **react-router-dom** | 5 pages without reloading |
| Face analysis | **MediaPipe Tasks Vision (Face Landmarker)** | Same face-mesh points as the minor project; runs in the browser; gives the head matrix |
| Phone detection | **YOLO11n** (Ultralytics, pretrained on COCO) → **ONNX** → **ONNX Runtime Web** | Small, fast, no training needed; runs in the browser |
| Speed | **Speed slider** (simulated speed) | Phone speed reading removed for now; the slider feeds the same overspeed logic |
| Voice | **Web Speech API** + Web Audio tones | Built-in, no library |
| Charts | **Recharts** | Simple React charts for the Trip Report |
| Storage | Browser **localStorage** | No server or database; data stays on the device |
| Hosting | **Vercel** (static site, HTTPS) | Free; HTTPS is required for the camera on phones |

All detection and risk thresholds, timings, points and penalties are in **`config.ts`**, with a comment for each, so the system is transparent and easy to tune. A few small UI/sanity constants (e.g. banner 6 s, speed-limit range 10–200, safety colour cut-offs 80/50) are named at the top of their own file.

---

# Part B — Phase by phase

## Phase 1 — Foundation + Camera + EAR baseline ✅

**In simple words:** "I moved my minor project into a modern web app. The browser opens the camera, MediaPipe finds 478 points on the face, and from 6 points around each eye I calculate the EAR with exactly the formula from my minor project. Eyes closed for 1.5 s means drowsy. I also added PERCLOS."

**Q: What is EAR?**
EAR = (|p2 − p6| + |p3 − p5|) / (2 × |p1 − p4|), from 6 landmarks around each eye; the final value is the average of both eyes.
- Eye open → EAR stays roughly constant. Eye closed → the vertical distances shrink, so EAR drops towards 0.
- Because it is a **ratio**, it doesn't depend on how far the face is from the camera.

**Q: How did you make sure the new EAR is the same as the minor project?**
I gave the same 478 points to the Python function from the minor project and to the new TypeScript function. Both gave **exactly the same EAR** (to 10 decimal places). The formula and the eye landmark numbers (left 362, 385, 387, 263, 373, 380; right 33, 160, 158, 133, 153, 144) are unchanged.

**Q: Why seconds instead of 15 frames?**
Frame counting depends on device speed: 15 frames is 0.5 s at 30 FPS but 1.5 s at 10 FPS. Measuring **time** gives the same behaviour on every phone.

**Q: How does the drowsiness logic work step by step?**
1. Each frame: average EAR of both eyes.
2. EAR below the limit → eye **closed**; the app remembers *when* it closed.
3. Closed **≥ 1.5 s** → **drowsy**, counted as **one** eye-closure event however long it lasts.
4. Eyes open → timer resets. No face → timer resets (same as the minor project).
5. In parallel, **PERCLOS** = % of the last 60 s the eyes were closed. It is shown only after 30 s of data exist (see Part E). Normal blinks (closed ≤ 0.5 s) are left out *(07 Oct)*.

**Q: What is PERCLOS and why add it?**
PERcentage of eye CLOSure over a time window (60 s). It is a widely used fatigue measure in driver-monitoring research, and it catches slow, frequent eye closing that the single long-closure check can miss.

**Q: What happens to EAR when the driver turns the head far left or right?** *(bug fix, 07 Oct)*
The eye on the far side goes behind the nose; MediaPipe cannot see it and guesses its points, which collapse, so EAR drops as if the eyes were closed → a false DROWSY! (the minor project has the same weakness). Now the eyes are judged only while the head is within ±25° of the calibrated road position (`EYE_CHECK_MAX_YAW_DEG`); beyond that the turn is reported as **looking away** (DISTRACTED!). Looking **down** is not excluded, because a drowsy driver's head often drops while the eyes close — that must still be DROWSY.

**Q: Doesn't drowsiness overshadow the other problems (phone, looking away)?**
- **Status label and voice warnings — no.** Each event gets its own warning: in a test trip with 1 eye closure, 6 glances away and 1 phone use, the app spoke 1 drowsy, 6 eyes-on-road and 1 phone warning. DROWSY! is shown first only when two problems happen at the **same moment**, because closed eyes means the driver sees nothing at all.
- **"Main risk" — partly yes, by design.** PERCLOS remembers eye closures for 60 s, so after a closure the drowsy factor keeps a few points and can stay the main risk for up to a minute (and in the trip report one closure can outweigh several short glances). I kept this deliberately (07 Oct): repeated eye closures are the strongest sign of fatigue, and fatigue does not disappear the moment the eyes open. Counting PERCLOS only from 15 % is a tuning option for future work.

**Q: Why are blinks left out of PERCLOS?** *(user decision, 07 Oct)*
Normal blinking alone gave about 5 % PERCLOS, so an alert driver always had some drowsiness risk on screen. Now a closure counts only once it lasts longer than 0.5 s (`BLINK_MAX_SECONDS`), and then its **whole** duration counts (the frames since it began are re-marked as closed). So an alert driver reads 0 %, while slow eye closures (a real sign of tiredness) still count in full. Trade-off: this differs from textbook PERCLOS, which includes blinks.

**Q: Why a web app instead of Python?**
- In a car, drivers have phones, not laptops.
- A web app runs on both with the same code and needs no installation or app store.
- Processing still happens on the device, which is good for privacy.

**Q: How does the app open the camera?**
- The browser's `getUserMedia`, the equivalent of `cv2.VideoCapture(0)`, asks for the **front camera** at 640×480: enough for face landmarks and fast on phones.
- Fallback: if that fails, it tries any camera.
- The video is **mirrored** like a selfie (as `cv2.flip`).
- If permission is denied, a clear message and **Try again** button appear.
- The camera stops when leaving the page.

**Q: How does face detection work?**
- **Model:** MediaPipe **Face Landmarker**, 478 points per face.
- **Offline:** the model (3.7 MB) and its runtime are **stored inside the app**.
- **Fallbacks:** GPU → CPU → online copy.
- **Driver:** it looks for up to 3 faces; the **Driver's seat** setting (Right / Left / Auto, default Auto = largest face) chooses the driver (`pickDriverIndex` in `faceTracker.ts`; see 6.1c).
- **Head data:** it also returns a 4×4 **head matrix**, used for head direction.

**Q: How does the screen stay fast?**
Detection and drawing the face points happen every frame directly on a **canvas**; the numbers on screen (React) update only **10 times per second**.

**Q: Why HTTPS, and why "Your connection is not private" during development?**
Browsers allow the camera only on secure pages (HTTPS or `localhost`). For phone testing over Wi-Fi we used a **self-signed** certificate, so Chrome warned once. On Vercel the site has a real certificate, so there is no warning.

---

## Phase 2 — Yawning + head direction + calibration ✅

**In simple words:** "Using the same face points, I added **yawning** (mouth, MAR) and **where the driver is looking** (head angle), plus a 3-second **personal calibration**."

**Q: What is MAR and how is a yawn detected?**
- MAR = (sum of 3 inner-lip vertical distances) / (3 × inner mouth width); points 13–14, 81–178, 311–402 and 78–308.
- **Yawn** = MAR above the limit **continuously for ≥ 1.5 s**, counted once. Talking or a quick "O" doesn't count.
- Recorded: total yawns, last yawn length, **yawns in the last 10 minutes**.

**Q: How do you find where the head is pointing?**
- From MediaPipe's 4×4 head matrix: **yaw** (left/right), **pitch** (up/down), **roll** (tilt) = atan2 / asin formulas on the rotation part.
- **Backup** if the matrix is missing: the nose position between the cheeks and between forehead and chin.
- **Relative angles:** measured from the driver's own "road" position recorded during calibration. The phone may be mounted to the side, so "looking at the road" isn't 0° for the camera.
- **Tested** by building rotation matrices for known angles and getting exactly those angles back.

**Q: How do you decide the driver is distracted?**
1. Classify the direction: head down > 20° → **Down** (checked first, because it's the phone posture); turned > 25° → **Left/Right**; up > 20° → **Up**; no face → **Away**; otherwise **Road**.
2. Not on the road **continuously ≥ 2 s** → **one distraction event**. Mirror checks (< 2 s) are normal and not counted.
3. The **longest glance** is remembered.
4. **Attention score** = time looking at the road ÷ total time.

**Q: What is calibration and why is it needed?**
- A fixed limit (0.3 in the minor project) doesn't suit everyone: people with narrow eyes would get false alarms.
- For **3 seconds** the driver looks at the road. The app averages EAR, MAR and head angles:
  - personal **eye limit** = 75 % of normal EAR;
  - **mouth limit** = normal MAR + 0.3 (at least 0.4);
  - the average head angles = **"road" position**.
- **Fails safely:** too few face frames, or unrealistic values (eyes closed) → the fixed default limits are used.
- It runs at the start and at every **Start Trip**, and the **Recalibrate** button repeats it.
- **The eyes are not judged during the 3 s** *(bug fix 07 Oct)*: on a phone the camera looks up at the face, so open eyes can have EAR below the fixed 0.3 → the app showed DROWSY! before calibration finished. Now the eye check starts only after calibration (with the personal limit, or the default if it failed). **Head direction** is treated the same way: until the "road" position is known, a visible face counts as looking at the road (otherwise a phone below the face showed "Looking up" → DISTRACTED!). No face still counts as away.

**Q: Why does the status label show only one state?**
A driver must understand the screen in one glance, so it shows the **most serious** current problem: DROWSY! > PHONE! > DISTRACTED! > OVERSPEED! > No face > YAWNING > Eyes closed > Awake. The risk engine (Phase 4) combines all problems properly.

---

## Phase 3 — Phone detection (YOLO) + speed ✅

**In simple words:** "Two new senses. A **pretrained YOLO** model looks for a **phone object**, and a rule combines it with **where the driver is looking** and **time** to decide on a possible phone use. A **speed slider** gives the speed, and the app detects overspeeding against the user's limit."

**Q: What is YOLO, and why didn't you train it?**
- **YOLO (You Only Look Once)** finds objects in one pass: boxes + class scores.
- We use **YOLO11n** (nano) **pretrained on COCO** (80 everyday objects). **Class 67 = "cell phone"**, so **no training** was needed.
- About 10 MB and fast enough to run **inside the browser**.

**Q: How does YOLO run in the browser?**
1. Converted once from PyTorch to **ONNX**: `yolo export model=yolo11n.pt format=onnx imgsz=320`. This was a one-time step in a separate Python environment; the app never needs Python.
2. **320×320** input is about 4× less work than the default 640, fast enough for phones.
3. **ONNX Runtime Web** (WebAssembly) runs it, with its files stored inside the app.

**Q: Walk us through checking one frame for a phone.**
1. **Letterbox** the frame into 320×320 without stretching (grey padding).
2. Convert the pixels to numbers `[1, 3, 320, 320]` (RGB, 0–1).
3. Run YOLO → **2100 candidate boxes**, each with 4 box numbers + 80 class scores.
4. Keep boxes whose **cell phone** score ≥ **0.4**.
5. Undo the letterbox → box on the real frame.
6. **NMS:** remove duplicate boxes (overlap of 45 % or more).

This runs about **4 times per second**, while face tracking runs every frame.

**Q: How do you know your YOLO code is correct?**
I ran the **official Ultralytics Python code** and **my browser code** on the same sample photo. Both found the **same 3 people**, with boxes within **1 %**, and no false phone. One detection takes about **100 ms** on the laptop.

**Q: Does YOLO detect phone *use*?**
**No.** YOLO only finds a phone **object**. **Possible phone use** = for **≥ 1.5 s**, either
- phone visible **AND** the driver looking down/left/right/away (MediaPipe), **or**
- the phone box is **near the driver's face** (its centre within 0.75 face sizes around the face box: phone at the ear, phone held in front of the face). Added 2026-11-24 because in the first test sessions a phone at the ear or held up in front of the face was never counted: the driver still faced the road.

| Situation | Result |
|---|---|
| Phone on the dashboard, driver watching the road | Not phone use |
| Looking down, no phone | Not phone use (it is a distraction) |
| Phone + looking down 1 s | Not phone use (too short) |
| Phone + looking down 2.5 s | **1 possible phone-use event** |
| Phone at the ear / in front of the face 2 s, eyes on the road | **1 possible phone-use event** |

Combining evidence (object + gaze direction + time) gives fewer false alarms than any one alone. This is the **multimodal** idea.

**Q: How does the app measure speed?**
1. A **speed slider** (0–160 km/h) on the Live page gives the speed. It is always shown and starts at 0 km/h.
2. **Overspeed** = above **limit + 5 km/h** for **≥ 3 s** → one event, with its duration.
3. **Distance** = speed × time (tested: 60 km/h for 1 minute = 1.00 km). **Average speed** includes stops, like a car's trip computer. Max speed is also kept.
4. All of this is in `createSpeedMonitor` (`speed.ts`). The risk engine and the red-light rule use the same slider speed.

*Note: Phone GPS (accuracy filter, smoothing, haversine fallback) was built and tested in Phase 3 and removed on 07 Oct (user decision, for the time being).*

**Q: What can the user change in Settings, and where is it stored?**
- **Options:** speed limit (with quick buttons 40 / 60 / 80 / 100), driver's seat (right / left / auto), demo mode (Simulate phone switch), voice warnings on/off, Test warnings, keep screen on, and "Your data" (export all / delete all trips). Two columns on a laptop. *(Seat, quick buttons, keep screen on and Your data were added in Phase 6.)*
- **Storage:** the browser's **localStorage**, with no server. Broken or missing values fall back to safe defaults.

---

## Phase 4 — Multimodal risk engine + adaptive voice warnings ✅

**In simple words:** "The brain of the system. It looks at everything at once (eyes, yawning, head, phone, speed) and gives **one risk score (0–100)** and a level. Instead of the minor project's same beep, it **speaks a warning that fits the problem**, without nagging."

**Q: How is the risk score calculated?**
- Each problem gets a **severity 0–1**, e.g. eyes closed 1 s = 0.5, 2 s = 1.0. A normal blink (closed ≤ 0.5 s, `BLINK_MAX_SECONDS`) adds no drowsy risk *(bug fix 07 Oct: before, every blink briefly raised the Drowsiness bar)*.
- Each problem has **maximum points** by danger:

  | Problem | Max points | Why |
  |---|---|---|
  | Drowsy (eyes closed) | 60 | No control of the car at all |
  | Phone use | 50 | Eyes, hands and mind off driving |
  | Overspeed | 50 | Less reaction time, harder crashes |
  | Looking away | 40 | Eyes off the road > 2 s greatly raises crash risk |
  | Yawning | 20 | Early warning sign |

- **Score = Σ(points × severity)**, capped at 100. **LOW** < 25 ≤ **MEDIUM** < 50 ≤ **HIGH** < 75 ≤ **CRITICAL**.

**Q: Why points, not percentage weights?**
The original plan used weights adding up to 100 % (drowsy 30 %, …). Then **one serious danger alone could never be serious**: eyes closed 2 s = only 30 (MEDIUM). With points, one serious problem reaches **HIGH** and two reach **CRITICAL**, with the same order of importance and just as easy to explain. *(Approved change.)*

**Q: What makes it multimodal and context-aware?**
- **Speed changes the meaning:** looking away or at the phone while **stopped** (< 5 km/h) counts **30 %**; above **60 km/h** it counts **120 %**.
- **No double counting:** during phone use, looking away isn't added again.
- **Combination rule:** two serious problems (≥ 70 % of their max) at once → **CRITICAL**.
- **No flickering:** a new level must last **1 s** (up) or **3 s** (down).
- **Explainable:** "Main risk: …" plus a points bar for each problem.

**Worked example:** 70 km/h (limit 60) with eyes closed 2 s:
- drowsy 60;
- overspeed 0.5 + 0.5 × (5 ÷ 12) = 0.71 → 35;
- total **95 → CRITICAL**, main risk Drowsiness.

The **same phone use** at 50 km/h → **50 HIGH**; while stopped → 15 **LOW**.

**Q: How do the adaptive voice warnings work?**

| Problem | Message |
|---|---|
| Early tiredness (≥ 2 yawns in 10 min, or PERCLOS ≥ 15 %) | "Please stay alert." |
| Eyes closed | "Warning. You appear drowsy." (+ tone) |
| Looking away ≥ 2 s | "Please keep your eyes on the road." |
| Phone use | "Please avoid using your phone while driving." |
| Overspeed | "You are exceeding the speed limit." |
| Risk CRITICAL | "High risk detected. Please slow down and stay alert." (+ continuous loud alarm while CRITICAL — Final Fix A) |

They adapt to:
1. the **type** of problem (different sentence);
2. **severity** (tones for urgent ones);
3. **persistence** (only after the event lasted 1.5–3 s);
4. **repetition** (stronger words if it comes back within 5 min, e.g. "Warning again. You appear drowsy. Please take a break.").

**Q: How do you stop warnings from becoming annoying?**
- One message at a time, most dangerous first.
- The same message is not repeated within **20 s** (8 s for critical). Exception *(bug fix, 07 Oct)*: a **new episode** of drowsiness, phone use, looking away or overspeed (the problem ended and started again) is always warned about; the cooldown only stops repeats while one episode continues. Each episode already needs 1.5–3 s to start, so a flickering signal cannot cause rapid repeats. Mild tiredness (yawns / PERCLOS) changes slowly, so it keeps the plain cooldown.
- If the top problem was just warned about, the app **stays quiet** rather than saying something less important.
- **At a red light** (< 5 km/h): no "eyes on the road" or phone warnings. *(User decision.)*
- **Tested:** eyes closed for 45 s → exactly 3 warnings at 0, 20, 40 s.

**Q: What if the phone can't speak?**
Voice off or unavailable → a **tone + the message on screen**. **Settings → Test warnings** plays all six messages to check the sound before driving.

**Q: Show the whole system in one scenario** (tested in the browser):
1. Looking away while **stopped** → score **12 LOW**, "Please keep your eyes on the road." Later the red-light rule silenced this case.
2. Speed **80 km/h** (limit 60) → looking away counts 120 % (48) + overspeed 50 → **98 CRITICAL**, "High risk detected…"
3. **Phone use** starts → phone 60 + overspeed 50, looking away **not double-counted** → **100 CRITICAL** (110, capped at 100), main risk Phone use.

---

## Phase 5 — Trips, Trip Report, History, export ✅

**In simple words:** "Live monitoring becomes **trips**. Tap Start Trip; the app records readings every second and every event with its exact time. At End Trip it shows a **Trip Report** with a **safety score**, the **main risk factor** and charts, saves the trip in **History**, and lets you save it as **PDF** or download **CSV/JSON** for research."

**Q: What happens at Start Trip and End Trip?**
- **Start Trip:** all counters reset to zero, a fresh 3-second calibration runs, recording starts, and "Trip running mm:ss" appears.
- **End Trip:** the summary is calculated, the trip is **saved to History**, and the **Trip Report** opens.
- **Safety net:** leaving the page, closing or reloading the tab during a trip **saves it automatically**; switching apps on a phone may not (tap End Trip first).

**Q: What is recorded?**
- **Once per second:** EAR, MAR, eyes-closed time, PERCLOS, yawning, head angles, where the driver looks, phone, speed, overspeed, risk score and level.
- **Events with exact start/end times:** eye closures, drowsiness episodes (PERCLOS ≥ 15 %), yawns, distractions, phone use, overspeed, every warning spoken.
- **Totals every frame:** time at each risk level, and risk points per problem over time.

**Q: Why one sample per second?**
The browser stores only about **5 MB**. At 5 samples/s an hour takes 4–5 MB; at 1/s about **0.9 MB** (measured: 0.88 MB). Events still have **exact** times because they are detected every frame. *(Approved change from the plan.)*

**Q: How does the logger know when events start and end?**
Each detector counts its events. When a count goes up, the logger opens an event and **backdates its start** by how long the detector already waited (e.g. 2 s of looking away). It closes the event when the state ends. Phone use is stored **only** as phone use, not also as a distraction.

**Q: How is the Safety Score calculated?**
**Safety = 100 − average risk score − event penalties**, kept between 0 and 100.
- **Penalties:** eye closure 8, phone use 8, drowsiness 6, overspeed 5, distraction 4, yawn 2.
- **Average risk** is **time-weighted** (each value counts for as long as it lasted).
- **Example:** average risk 8 + one eye closure + two distractions → 100 − 8 − 16 = **76**.
- **Why not "events per hour"?** One event in a 3-minute trip would count as 20/hour → score 0, which is unfair. *(Approved change.)*

**Q: How is the "most significant risk factor" chosen?**
Every frame adds each problem's **points × time** to its total; the biggest total wins. A long eye closure (60 points × 3 s) outweighs a short yawn. It is the problem that added the **most risk over the whole trip**, not just the most frequent one.

**Q: What does the Trip Report show?**
- **Scores:** the safety score (green ≥ 80 / amber ≥ 50 / red) **with its calculation**, the main risk factor, attention score, and % of time at each risk level.
- **Statistics:** duration, distance, average/max speed, overspeed time, warnings, and the 6 event counts.
- **3 charts** (Recharts):
  1. risk over time, with the level limits;
  2. events per type;
  3. EAR/MAR over time, with the personal limits.
- **Event timeline** (time, duration, speed, highest risk) and **PDF / CSV / JSON download**.

**Q: How is the PDF made without a PDF library?** *(added 07 Oct)*
The PDF button opens the browser's own print window ("Save as PDF") with a special **print layout** (`@media print` in `index.css`): menu and buttons hidden, white A4 page, colours kept, cards not split across pages. Two details: the count-up animations are finished before printing, so the real numbers are printed; and the charts, which measure their width on the screen, are scaled to fit the page. This kept the approved tech stack (no new dependency) and the charts stay sharp because they are vector graphics.

**Q: History and storage?**
- **History:** the last **10 trips**, newest first, with a safety badge. Tap to open the report; the bin deletes after confirmation.
- **Storage:** localStorage on the device, with nothing uploaded. If storage is full, the **oldest trips are removed automatically**. If a trip still can't be saved, the report shows anyway and can be downloaded.

**Q: What can be exported, and why?**
- **CSV:** one row per second, 16 columns; opens in Excel or Python (pandas).
- **JSON:** the whole trip (settings, calibration, events, samples, summary).
- This is the **dataset for future research**, e.g. comparing the minor-project EAR baseline with the multimodal system.

---

# Part C — Deployment

**Q: How is the app hosted, and why no backend?**
- A **static website** (HTML, JavaScript, model files) hosted free on **Vercel** over **HTTPS**.
- All AI and logic run **in the browser**, so no server, database or API is needed, and camera images never leave the device.
- The **first visit** downloads about 40–50 MB of models, which are cached afterwards.
- `vercel.json` makes page links like `/live` work when opened directly. Without it, a refresh would show "404 Not Found", because those pages exist only inside the app.
- Before deploying I checked:
  - a clean install + build, as Vercel does it;
  - that every import matches the file name's upper/lower case (Vercel's Linux servers care, Windows doesn't);
  - that no file exceeds GitHub's limits;
  - that the 1 GB Python tools folder is excluded by `.gitignore`.

---

# Part D — How everything was tested

**Approach:**
1. **Automatic tests per module** with simulated data and hand-calculated expected answers.
2. **Browser tests**, using a fake camera video when the real camera wasn't available.
3. **Live tests by me** on the laptop and an Android phone at the end of every phase.

| Module | What was checked | Result |
|---|---|---|
| EAR (`ear.ts`) | Same values as the minor project's Python code; timing at 30 and 10 FPS; PERCLOS | Identical to 10 decimals; 8 + 3 checks pass |
| MAR / yawn | Known mouth shapes; 1 s ≠ yawn, 2 s = yawn; 10-min window | 9/9 |
| Head pose | Known rotation angles recovered exactly; backup method | 11/11 |
| Attention | Directions; 1 s glance ≠ event; 3 s = event; attention 80 % | 13/13 |
| Calibration | Personal limits; failure → defaults; recalibrate | 8/8 |
| YOLO detector | Same detections as **official Ultralytics** on a sample photo; no false phone | Boxes within 1 % |
| Phone-use rule | Phone + road ≠ use; down without phone ≠ use; phone + down 2.5 s = use | 8/8 |
| Speed | Overspeed; distance; 60 km/h × 1 min = 1.00 km | Pass (part of the 17/17 Phase 3 speed tests) |
| Risk engine | **12 driving situations** + rules + anti-flicker | 26/26 |
| Warnings | Messages; cooldown; escalation; priority; red-light rule | 23/23 |
| Trip logger | **Simulated 60 s trip with the real detectors** → exact event times, distance, attention | 15 + 3 |
| Trip statistics | Hand-calculated safety scores; clamping; empty trip | 10/10 |
| Trip storage | Save/load/delete; last 10; **storage full**; CSV/JSON | 13/13 |
| Whole app | Fake-camera trips in the browser: overspeed, phone, report, history, export | ✅ |
| Driver's seat (`pickDriverIndex`) | Fake faces: right / left / auto, 3 faces, single face | 8/8 |
| Animations vs FPS (Phase 6) | Same scripted 20 s scenario, animations on vs off | On 15.5 / 15.5 vs off 14.7 / 13.8 FPS: no slowdown |
| Full demo trip (Phase 6) | Fake camera, demo steps 5, 6, 7, 9, 10 | Report matched exactly; CSV/JSON correct; no app bugs |
| Settings features (Phase 6) | Headless Chrome: quick buttons, export all, delete all (Cancel / OK), wake lock | All correct; wake lock requested only when the setting is on |
| Bug fixes (07 Oct) | Real modules with scripted signals: repeated episodes of each warning type, blinks vs real closures, calibration on a phone-like EAR / head angle, head turned far with a collapsed eye | All bugs reproduced first, then gone after the fix; old behaviour (one long episode, Phase 1 PERCLOS 25 %, real closures) unchanged |
| Live | My own tests on laptop + Android phone after each phase | ✅ Phases 1–5 (Phase 6 real-camera run pending) |

---

# Part E — Bugs found and fixed (good to mention: shows real testing)

| Bug | Cause | Fix |
|---|---|---|
| Looking **right** showed **"Left"** | MediaPipe measures the head in the **unmirrored camera image**; the camera faces the driver, so the driver's right is the image's left | Flip the yaw sign in **one function**; calibration stays consistent |
| YOLO wouldn't load ("no available backend") | The default ONNX Runtime package expects extra WebGPU files | Use its **WebAssembly-only** build |
| YOLO runtime helper failed to load in development | The dev server blocks loading that file from the `public` folder | Point the runtime only at the `.wasm` file |
| "Stay alert" never triggered at 2 yawns | The limit was written as 0.67, but 2 ÷ 3 = 0.666… < 0.67 | Write it as a plain count: **2 yawns** |
| One blink looked like **heavy fatigue** at the start | PERCLOS over only a few seconds of data (a 3 s blink = 15 %) → false warning, false CRITICAL | PERCLOS shown only after **30 s** of data |
| My expected risk table was wrong (said HIGH, engine said CRITICAL) | I forgot my own ×1.2 high-speed rule | Fixed the **design notes**; the engine was right |
| Drowsy (and phone / looking-away / overspeed) warning spoken **only once** if it happened again soon *(07 Oct, my test)* | The 20 s cooldown also blocked a **new** episode | A new episode is always warned; the cooldown only stops repeats during one episode |
| The Drowsiness bar jumped on **every blink** *(07 Oct)* | Any closure turned into drowsy points (0.3 s blink = 9 points) | Closures ≤ 0.5 s add no points (`BLINK_MAX_SECONDS`) |
| Normal blinking kept a small drowsy risk on screen *(07 Oct)* | PERCLOS counted blink time (~5 %) | Blinks left out of PERCLOS; a longer closure counts in full *(my decision)* |
| On the phone, **DROWSY!** before calibration finished *(07 Oct)* | During the 3 s the fixed 0.30 EAR limit was used; a phone camera looks up at the face, so open eyes read below 0.30 | Eyes are judged only after calibration |
| On the phone, possible **DISTRACTED!** at the start *(07 Oct)* | No "road" head position before calibration → raw angles ("Looking up") | During calibration a visible face counts as looking at the road |
| Phone use detected **slowly**; tilted or far phones missed *(07 Oct)* | YOLO runs ~2×/s; one missed run restarted the 1.5 s timer (60 % hit rate → 5.2 s). Far/tilted phones scored below 0.4 (the frame is shrunk to 320 px) | A phone seen in the last 1 s still counts; confidence 0.25 (YOLO's default) → 60 % hit rate → 1.5 s |
| Looking **down** showed **"Up"** (and up showed down) *(07 Oct)* | MediaPipe's 3D space has y pointing up, so looking down gives a positive matrix angle, but the app uses "+ pitch = up" | Pitch sign flipped in one function (`headPoseFromMatrix`); this also lets phone use trigger when looking down |
| Head turned far left/right → **"Eyes closed" / DROWSY!** *(07 Oct)* | The far eye hides behind the nose; MediaPipe guesses its points, they collapse and EAR drops (the minor project has the same weakness) | Eyes judged only within ±25° (`EYE_CHECK_MAX_YAW_DEG`); the turn is reported as looking away |

**Not bugs, but environment issues seen in testing:** the "connection is not private" warning (self-signed development certificate), and the in-app test browser pausing drawing when hidden.

---

# Part F — Design decisions and changes from the plan

| Decision | Reason |
|---|---|
| **Web app** (React) instead of desktop Python | Runs on phones and laptops, no installation, on-device privacy |
| **Kept MediaPipe** | Continuity with the minor project; gives eyes, mouth and head in one model |
| **Pretrained YOLO**, no training | Lightweight, free, no dataset needed; the rule decides "use" |
| **Rule-based** risk engine, not ML | Transparent and explainable; no labelled dataset available yet |
| **Time-based** rules (seconds, not frames) | Same behaviour on slow and fast devices |
| **Personal calibration** (75 % of normal EAR) | One fixed limit doesn't fit every eye shape |
| **Points per factor** instead of % weights *(user-approved)* | One serious hazard alone must be able to reach HIGH |
| **No looking-away/phone warnings at a red light** *(user decision)* | Avoid nagging while stopped |
| **1 sample per second** *(user-approved)* | Trips must fit in ~5 MB of browser storage |
| **Safety = 100 − average risk − event penalties** *(user-approved)* | Fair for short trips |
| **PERCLOS only after 30 s** | Bug fix (Part E) |
| **Blinks (≤ 0.5 s) ignored** in drowsy points and PERCLOS *(07 Oct, my decision)* | An alert driver should show no drowsiness risk; differs from textbook PERCLOS, which includes blinks |
| **Eyes not judged** during calibration or with the head turned > 25° *(07 Oct)* | EAR is unreliable then (unknown personal limit / hidden eye) |
| **Kept:** red-light silence and PERCLOS-based drowsy risk at any level *(07 Oct, my decision)* | Checked after my questions; both work as designed (see Q&A on drowsiness overshadowing) |
| **Demo modes** (speed slider, Simulate phone) | Every feature can be shown indoors; each feature has a fallback |
| **Detection/risk numbers in `config.ts`** | Transparent; ready for tuning experiments (small UI constants are named at the top of their own file) |
| **Light theme** replaced the dark one *(user request)* | Readable in daylight; colours defined once as tokens in `index.css` |
| **Driver's seat** setting, default Auto *(user request)* | Follow the driver, not a passenger who is closer to the phone |
| **`MAX_FACES` raised 2 → 3** *(user decision)* | A third person cannot push the driver out of the results |
| **Report and History lazy-loaded** | Main file −41 % (charts only downloaded when needed) |
| **Build plugin removes an unused 14 MB ONNX runtime copy** | Build 65 → 51 MB; smaller upload and deployment |
| **No page fade on Live and Report** *(user decision)* | These pages must appear at once |
| **Score ring around a smaller shield icon** *(user request)* | Report layout stays the same |
| **Keep screen on (Wake Lock), on by default** | A sleeping phone screen stops the camera and detection |

---

# Part G — Limitations and future work

**Limitations (be honest):**
- **Lighting:** low light, strong backlight, **sunglasses** or a face partly out of view reduce landmark accuracy. There is no infrared/night camera.
- **Thresholds** come from common values in the literature and our own tests, **not yet tuned** on a labelled dataset.
- **Phone detection** depends on the phone being visible to the camera. A phone held low out of view is missed, and YOLO can occasionally confuse similar objects (the time rule reduces this).
- **Head direction ≠ eye gaze:** the eyes can move without the head turning.
- **Speed** is simulated with a slider, not measured while driving; the speed limit is set by the user, not read from maps.
- **Multiple people:** the app looks for up to **3** faces and follows the driver by **seat side** (Settings → Driver's seat) or, on Auto, the **largest face**. With 4 or more people, MediaPipe may not return the driver's face.
- **Performance:** YOLO takes ~100 ms per run on a laptop; slower phones get lower FPS (YOLO runs only ~4×/s to protect face tracking).
- **Storage:** trips live in one browser on one device (last 10).
- It is a **research prototype**, not a certified safety system.

**Future work (research):**
- **Evaluation:** record controlled scenarios with ground-truth labels; compare the **minor-project baseline** with this system; measure accuracy / precision / recall / F1, false alarms per hour, detection delay, FPS on phone vs laptop.
- **Tuning** of thresholds and risk points from that data, with a sensitivity analysis.
- **Warning study:** fixed beep vs adaptive voice warnings (response time, annoyance).
- **Better models:** fine-tuned YOLO for "phone in hand / at ear", hand tracking, eye-gaze estimation, ML/temporal models for drowsiness.
- **Features:** automatic speed limits from maps; night/IR camera support; cloud sync for fleet owners.
- **Phone GPS speed** (removed for now; to be added back).

---

# Part H — Quick-fire examiner questions

| Question | Short answer |
|---|---|
| Why not use machine learning for the risk score? | No labelled dataset yet, and safety decisions should be **explainable**. A rule-based engine shows exactly why each level was given. ML is future work. |
| Why didn't you train your own YOLO? | The pretrained COCO model already knows "cell phone", which saved time and data. Fine-tuning is future work. |
| What is the accuracy? | Each module is verified against known answers (Part D); formal accuracy on a labelled dataset is **future work**. I don't claim a percentage. |
| Difference between EAR and PERCLOS? | EAR = how open the eyes are **now**; PERCLOS = **% of the last minute** the eyes were closed (tiredness over time). |
| Why 1.5 s / 2 s / 3 s limits? | 1.5 s eye closure = clearly longer than a blink; 2 s looking away = the commonly cited risky glance length; 3 s overspeed = ignore short spikes. All are in `config.ts` and tunable. |
| Where does the speed come from? | From the **speed slider** on the Live page (0–160 km/h, starts at 0). Overspeed, the risk engine's speed rules and the red-light rule use it exactly like a real speed. |
| Does it work offline? | Partly. The models are served from the app itself (not a CDN) and all processing is on the device, so once the page is loaded it keeps working without internet. Opening it fresh while offline is not guaranteed, because there is no service worker / installable PWA (future work). (If the local face-model files fail to load, it falls back to the official CDN.) |
| Is any data uploaded? | No. Video, settings and trips stay on the device. |
| Why a browser app and not a native Android app? | One codebase for phone + laptop, no install, easy demo by link. A native app is possible later. |
| Why TypeScript? | Types catch mistakes before running, e.g. passing the wrong value to a function. |
| How does the app handle two faces? | It follows the face on the **driver's seat side** (Settings → Driver's seat: right / left), or on Auto the **largest** face (closest = the driver). |
| What is NMS? | Non-Maximum Suppression: keep the most confident box and remove overlapping duplicates of the same object. |
| What is ONNX? | A standard model file format, so a PyTorch model can run in other runtimes, here in the browser. |
| What is AGPL (YOLO licence)? | Ultralytics YOLO is AGPL-3.0: fine for an open academic project with public source code. |
| How do you avoid false alarms? | Time rules (persistence), calibration, combining evidence (phone + gaze + time), cooldowns, the red-light rule, and anti-flicker on levels. |
| What happens if a model fails to load? | Face model: CPU / online fallback. YOLO: "phone detection off", everything else works, demo switch still available. |
| How is privacy protected? | On-device processing; no server; data only in the browser; downloads only when the user taps them. |

---

## Phase 6 — Polish, performance, testing and docs ✅
*Phone layout, light theme, driver's seat, faster/smaller build, GSAP animations (measured: no FPS loss), full demo test, new Settings features and presentation docs. Only the user's real-camera demo run is still open.*

### 6.1 Phone layout
- **Problem:** on a phone the page is one column, and the risk ring came after the trip bar and calibration banner. So on a small phone the driver had to **scroll** to see the risk level, which is not acceptable while driving.
- **Fix:** the warning banner, risk ring and status label are grouped. On a phone, a CSS `order-first` moves the group to just below the camera. On a laptop (`md:order-none`) nothing changes. The page title is hidden on phones to save height.
- **Why CSS only:** the same components and the same data, no duplicated "mobile version" of the page, and no change to the detection logic.
- **Checked:** on a 360×640 screen (a small phone), the ring and even a 2-line warning fit above the bottom menu.

| Question | Answer |
|---|---|
| Why does the layout matter for safety? | The driver may only glance at the phone. The most important information (warning + risk level) must be visible at once, without touching the screen. |
| Why not make a separate phone page? | Two copies of the same page are harder to maintain. Tailwind's responsive classes (`md:`) change the order and visibility with one line of CSS. |

### 6.1b Light theme and laptop layout (user request)
- **What:** the app moved from a dark dashboard to a light **"paper and ink"** look: off-white background, white cards with thin borders, near-black text, small uppercase labels, and monospace numbers like a car's instrument panel. The orange accent (`signal`) is used for the logo mark, the small label on the Home page and the "Calibrating…" message. The risk colours (green / amber / orange / red) were made darker so they are readable on white.
- **How (design tokens):** all colours are defined **once** in `index.css`, in Tailwind's `@theme` block (`paper`, `card`, `ink`, `line`, `muted`, `ok`, `warn`, `crit`, ...). Every page uses these names (`bg-card`, `text-ink`), so changing the theme means editing one file. It is the same idea as keeping all thresholds in `config.ts`.
- **Report and History:** only the colours changed; their layout is exactly the same.
- **Laptop layout:**
  - **Home:** two columns, an introduction with the buttons, and a legend of the four risk levels with their score ranges (read from `config.ts`, so it can never disagree with the risk engine).
  - **Live:** before, the camera was on the left and a long list of 17 tiles on the right. Now the tiles are **under the camera in 4 labelled groups** (fatigue, attention, phone, speed), and the right side is a **driver panel** (trip, calibration, warning, risk ring, status) that **stays in view (CSS `sticky`)** while scrolling. The panel also holds the Demo controls. The FPS and Model tiles became one status line (N FPS · face model … · driver: …), so 15 tiles remain in 4 groups.
- **What did not change:** no detection logic, no new library, no web font (system fonts, so it still works without internet).

| Question | Answer |
|---|---|
| Why a light theme for a driving app? | It reads well in daylight on a dashboard-mounted phone and looks clean in a presentation. The dangerous states use solid red/orange with white text, so they still stand out. |
| What are design tokens? | Named colours (like `ink`, `paper`) defined in one place and used everywhere, instead of writing colour codes in every file. |
| Why monospace numbers? | Every digit has the same width, so changing values (EAR 0.31 -> 0.28) don't make the text jump. They also look like a vehicle instrument. |
| Why is the driver panel sticky on a laptop? | The risk level and warnings must always be visible, even when you scroll down to the detailed numbers. |

### 6.1c Driver's seat (which face is the driver) + Settings layout
- **Problem:** with a passenger in the camera, the app could follow the wrong face. Before, it always took the **largest** face, which fails if the passenger sits closer to the phone.
- **Solution:** a **Driver's seat** setting: **Right seat** (India, UK), **Left seat** (USA, Europe) or **Auto** (largest face, the old rule and the default). This is the same idea as the minor project's LEFT/RIGHT choice, which used the nose's x position.
- **The mirror detail:**
  - The Live screen shows the camera **mirrored**, like a selfie. A phone on the dashboard then works like a mirror: the driver appears on the same side of the screen as their seat.
  - But MediaPipe gets the **original, un-mirrored** frame. There, "right of the screen" means the **smallest** x value.
  - The minor project first flipped the frame (`cv2.flip`) and then took the leftmost / rightmost face; the result is the same.
- **Code:** one small pure function, `pickDriverIndex(faces, seat)` in `faceTracker.ts`. It was tested with fake faces, 8 out of 8 cases correct.
- **Settings page:** two columns of equal height on a laptop (Driving and data | Warnings and screen); one column on a phone.

| Question | Answer |
|---|---|
| Why not just pick the largest face? | A passenger leaning towards the phone can look bigger than the driver. The seat side is fixed for a car, so it is more reliable. Auto (largest) is still available. |
| Why is it called "seat" and not "left-hand driving"? | Road side and seat side are opposite (India drives on the left with the driver on the right), so "seat" avoids confusion. |
| What happens with only one face? | That face is always used, whatever the setting. |
| What if three people are visible? | The model looks for up to 3 faces (`MAX_FACES` in `config.ts`, raised from 2), so the driver is still found, and the seat rule picks them. More faces cost a little speed, which is why it is not higher. |

### 6.2 Faster first load (code splitting)
- **Problem:** the charts library (Recharts) was in the main app file, so even the Home and Live pages had to download it. The main file was 290 kB (compressed).
- **Fix:** the Report and History pages are loaded with React's `lazy(() => import(...))`. Vite puts each of them in a separate file that is downloaded only when the page is first opened. `<Suspense>` shows "Loading…" for that moment.
- **Result:** main file **290 kB → 172 kB (−41 %)** (GSAP and the new Settings features later added about 30 kB, so it is now about 202 kB — still about 30 % smaller than before). The charts (118 kB) are downloaded only when a report is opened.
- **Why not Live?** The Live page is the main screen and must start immediately. Its big parts (MediaPipe, YOLO runtime) are needed there anyway.

| Question | Answer |
|---|---|
| What is code splitting? | Dividing the app's JavaScript into several files, so the browser downloads only what the current page needs. |
| What does `Suspense` do? | It shows a fallback (here "Loading…") while a lazy page's file is still downloading. |
| Does it change how the report works? | No. The same page and data; only *when* its code is downloaded changes. |

### 6.3 Smaller build (duplicate YOLO runtime file removed)
- **Problem:** the build folder held **two copies** of the 14 MB ONNX Runtime `.wasm` (the engine that runs YOLO in the browser). The app only uses our copy in `public/models/ort/`.
- **Why it happened:** the ONNX Runtime library contains a fallback line `new URL('ort-wasm-simd-threaded.wasm', import.meta.url)`. Vite copies any file referenced like that into the build, even if that line never runs.
- **Fix:** a 10-line build step (Vite plugin) in `vite.config.ts` deletes the unused copy from the output. It runs only for `npm run build`.
- **Result:** build size **65 MB → 51 MB**, and the upload and deployment are smaller. YOLO is unchanged (checked on the production build).

| Question | Answer |
|---|---|
| What is a Vite plugin? | A small object with functions (hooks) that Vite calls during the build. `generateBundle` is called with the list of output files just before they are written, so a file can be removed there. |
| Why not just delete our own copy instead? | In the development server, Vite moves the library to a cache folder, where its own copy is not found. Our copy in `public/` works in both development and production. |

### 6.4 GSAP setup (animation library)
- **What:** GSAP (GreenSock Animation Platform) + `@gsap/react` were installed. Both were in the approved tech stack from the start, "for polish only, done last".
- **One helper file, `src/animations/motion.ts`:**
  - It sets up `useGSAP`, a React hook that runs GSAP code and **undoes it automatically** when the component disappears (no leftover animations or memory leaks).
  - **`whenMotionAllowed(animate)`** runs an animation only if the device setting **"reduce motion"** is off. People with motion sensitivity (Windows "Animation effects" off, Android "Remove animations", iPhone "Reduce Motion") get a static page that still shows the final state.
- **Rules every animation follows:** it never touches the detection loop or the `DriverSignals` data, and it runs only when something changes (a page opens, the level changes), never per video frame. The Live-page animations (entrance, ring pulse, banner) and the page fade only change `transform` / `opacity`, which the browser's graphics chip (GPU) can animate cheaply; the Report count-up changes the number text, and the score ring animates the SVG `stroke-dashoffset`. The Home page's four feature cards *(07 Oct)* also slide in one after another (GSAP, `transform` / `opacity`), and their hover effect (orange top line, dark icon tile) is plain CSS — no JavaScript runs on hover.

| Question | Answer |
|---|---|
| Why GSAP and not plain CSS animations? | GSAP makes sequences (one card after another), counting numbers and drawing an SVG ring easy, and it cleans up after itself in React. Simple effects could be done in CSS, which is the fallback if GSAP causes problems. |
| What is `prefers-reduced-motion`? | A CSS media query that tells the web page the user asked the operating system for less animation. Accessibility guidelines (WCAG) recommend respecting it. |
| Can animations slow down detection? | They run only when something changes (a page opens, the risk level changes), not every video frame. The Live-page animations only use transform/opacity. Task 6.8 measured the FPS with animations on and off: no slowdown. |

### 6.5 Live page animations
- **Entrance:** when the Live page opens, the camera, the driver panel and the 4 tile groups fade and slide up **one after another** (a "stagger"): each item 0.45 s, 0.06 s apart — about 0.75 s in total.
- **Risk ring:** the arc and colour already changed smoothly (CSS). Now, when the **level goes up**, the ring gives a short elastic **pulse** and the level word drops in. When the level goes down, the word just eases in. It runs **only when the level changes**, never on every video frame.
- **Warning banner:** slides **in** when a warning starts and **out** when it ends. To animate the exit, the banner keeps showing the last warning until the slide-out has finished.
- **Reduce motion:** all of these are skipped (the banner appears/disappears instantly), and the flashing status label also stops flashing (`motion-safe:` in Tailwind).
- **Two bugs found by testing and fixed:**
  1. With `gsap.from` + stagger, only the first card was hidden at the start, so the others would flicker. Fixed by hiding all of them first (`gsap.set`), then animating them in (`gsap.to`).
  2. Scaling the rotated ring SVG made GSAP add a second rotation. Fixed by scaling a plain wrapper around it.

| Question | Answer |
|---|---|
| Why animate only when the risk level changes? | A pulse on every frame would be distracting and use CPU. A change of level is exactly the moment the driver should notice. |
| Why does the ring pulse only when risk goes up? | Rising risk needs attention; falling risk is good news and should be calm. |
| How do you animate something that is being removed? | The component keeps the old warning in its own state, plays the slide-out, and only then removes it (`onComplete`). |
| What is a stagger? | The same animation started on several elements with a small delay between them (here 0.06 s), so they appear one after another. |

### 6.6 Report animations: counting numbers + score ring
- **Counting numbers:** when a report opens, the safety score and every number tile count up from 0 (about 0.9 s). Numbers with units count too ("2.20 km", "2 min 30 s").
- **Score ring:** where the shield icon was, a ring in the score's colour (green ≥ 80, amber ≥ 50, red below) now surrounds a smaller shield icon. It fills up to the score while the number counts. It sits where the icon was, so the layout did not change (the user's request).
- **How the ring works:** an SVG circle drawn with a dash as long as the whole circle. Shifting the dash (`stroke-dashoffset`) hides part of it, so the visible arc = score %. The animation moves the offset from "all hidden" to the score.
- **Always correct:** the real value is stored in a `data-value` attribute. If the animation is stopped early, that value is put back, so the screen can never be left showing a wrong number.
- **Bug found by testing:** at first the real number flashed for a moment before counting from 0, because the page was busy drawing charts. Fixed by showing the 0 state immediately.
- **Measured (honest note):** opening the Live page freezes the page for about 0.3 s while the face model starts, and opening a report freezes for about 0.3 s while the charts are drawn. The animations do not cause these freezes; they only make them visible.

| Question | Answer |
|---|---|
| Why count numbers up? | It draws the eye to the results and makes the report feel finished, without changing any data. |
| How do you draw a ring that fills to a percentage? | `stroke-dasharray` = circle length, `stroke-dashoffset` = length × (1 − score/100). |
| Can the animation show a wrong final value? | No. It always ends with the exact text from `data-value`, even when it is interrupted. |

### 6.7 Soft page changes
- On Home, History and Settings (not Live and Report), the page area fades in over a quarter of a second when you open the page. The menu bar does not fade.
- **Bug found and fixed:** a fade still running from the previous page could carry on onto Live or Report. Now any running fade is stopped first on every page change.
- **Not on Live and Report** (user decision): these pages must appear at once. Live is the working screen, and both already have their own animations.
- **Only a fade-in, and only opacity:** a fade-out would mean keeping the old page on screen first (more code and a delay). Moving the page area would break the "sticky" driver panel on the Live page.
- It runs **before the browser paints** (a layout effect), so the new page never flashes at full brightness first. This was checked frame by frame.

| Question | Answer |
|---|---|
| How does the app know the page changed? | React Router's `useLocation()` gives the current path; the animation runs whenever it changes. |
| Why not a slide animation between pages? | It would move the page area and break the sticky panel on the Live page, and it would distract more. A short fade is enough. |

### 6.8 Do the animations slow down detection? (measured)
- **Test:** the camera was replaced by a moving test video, so the face model and YOLO ran on every frame. The same 20-second scenario ran 4 times: speed changes and a simulated phone caused 6 risk-level changes and 4–5 warnings each time, so the animations really played. Twice with animations **on**, twice **off** (using the app's "reduce motion" switch).
- **Result:**

  | | Run 1 | Run 2 |
  |---|---|---|
  | Animations on | 15.5 FPS | 15.5 FPS |
  | Animations off | 14.7 FPS | 13.8 FPS |

- **Conclusion:** no slowdown; the ~1 FPS difference is normal variation (it even goes the other way). The FPS values are low because of the test environment; the important point is that both conditions are the same.
- **Why:** animations only start when something changes (not every frame) and last under a second. The Live-page animations only change transform/opacity, which the graphics chip handles.

| Question | Answer |
|---|---|
| How did you prove animations don't slow detection? | I measured the detection FPS in the same scripted scenario with animations on and off, twice each. Averages: 15.5 / 15.5 (on) vs 14.7 / 13.8 (off), so there is no slowdown. |
| Why is the FPS only about 15 in the test? | It ran in a development server in a small browser panel with a fake camera. A real laptop is faster. The test compares on vs off in the same conditions, which is what matters. |

### 6.9 Full demo test
- **Automatic part (browser, test video without a face):** one real trip through the app's own buttons. Phone → PHONE! and the phone warning; overspeed → CRITICAL; phone + overspeed → CRITICAL 100; End Trip → the report matched exactly what was acted out (2 phone-use events, 1 overspeed of 30 s, 7 warnings), and the CSV (one row per second) and JSON exports were correct. No errors and no app bugs were found.
- **Real-camera part (laptop and phone, by me):** eyes closed, yawn, looking left/right/down, real phone, drowsy + overspeed, following a 10-step checklist with the expected result for each step (in progress.md).
- **Why two parts:** face-based steps need a real face. Their logic was already tested with scripted data in Phases 1–5; the live run checks that everything works together.

| Question | Answer |
|---|---|
| How did you test without driving? | Speed comes from the speed slider on the Live page, and Demo mode can simulate a detected phone. The face part is real: the camera watches the person in front of the laptop. |
| Why did the test say "CRITICAL" for overspeed alone? | In the automatic test there was no face, which counts as "looking away". Overspeed plus looking away are two problems at once, which the risk engine treats as CRITICAL. With a face looking at the road, overspeed alone gives its own warning. |

### 6.10 Documentation for the presentation
- **[ARCHITECTURE.md](ARCHITECTURE.md):** the system diagram, the 10 steps on every video frame, the trip data flow, the folder map and the design rules. Picture versions for slides: `screenshots/architecture.png` and `screenshots/trip-data-flow.png`.
- **README:** what the project is, screenshots, features per phase, requirements, how to install, run, build and deploy.
- **Screenshots** of every page (laptop, plus Live on a phone) in `docs/screenshots/`.
- **Tip for the viva:** explain the architecture diagram from left to right: *inputs → detectors → one shared signals object → risk engine → warnings / screen / trip report*.

### 6.10b Settings: keep screen on, your data, quick speed buttons
- **Keep screen on (required for a dashboard phone):** without it the phone screen sleeps after a short time, the camera stops and detection silently stops. The browser's **Screen Wake Lock API** keeps it on while the Live page is open. The browser drops the lock when the page is hidden, so the app asks again when it becomes visible. On by default; no extra library.
- **Your data:** shows the number of saved trips and their size, **exports all trips in one JSON file** (the whole dataset for research at once) and **deletes all trips** after a confirmation (privacy control).
- **Quick speed buttons** 40 / 60 / 80 / 100 km/h: one tap instead of typing on a mounted phone.
- The two Settings columns are now the same height (517 / 512 px on a laptop).

| Question | Answer |
|---|---|
| What happens if the phone screen turns off while monitoring? | The browser pauses the page and the camera, so detection stops. That is why "Keep screen on" (Wake Lock API) is on by default. |
| Why can users delete all their data? | The trips are personal driving data. Users should be able to remove them, and they are stored only on the device anyway. |


---

## Final plan — fixes, database, evaluation (from 2026-11-19)

### Fix A — continuous loud alarm at CRITICAL
- **Before:** at CRITICAL the app played two short, quiet beeps plus a voice message every 8 s. That is easy to miss at the most dangerous level.
- **Now:** while the risk level shown on screen is **CRITICAL**, a loud siren-like alarm plays without stopping: square-wave beeps alternating 1400 / 1000 Hz, 250 ms on and 150 ms off, at volume 0.6 (normal beeps use 0.3). The voice message and red banner still appear.
- **How it works:** `startAlarm()` starts a `setInterval` timer that plays a beep every 400 ms using the Web Audio API; `stopAlarm()` clears the timer. The Live page calls one of them on every frame, depending on the shown level. `startAlarm()` ignores the call if the alarm is already running, so calling it every frame is safe.
- **No stutter:** the alarm follows the *shown* level, which has hysteresis (a new level must hold 1 s to rise and 3 s to fall).

| Question | Answer |
|---|---|
| Why a continuous alarm instead of voice only? | CRITICAL means several dangers at once. A driver who is falling asleep may not respond to a calm voice; a loud, continuous, changing tone is much harder to ignore. Less serious levels still use voice only, so the driver is not annoyed all the time. |
| Why does the alarm play even with voice off? | Voice off is a comfort setting. The CRITICAL alarm is a safety feature, so it cannot be turned off. |
| Why square wave and two frequencies? | A square wave has many harmonics, so it sounds louder and harsher than a pure sine tone at the same volume. Switching between two pitches (like a siren) catches attention better than one steady tone, which people get used to. |
| Why can't the alarm stutter on and off? | It uses the shown level, which only rises after 1 s and only falls after 3 s. |
| How is it stopped when you leave the page? | The Live page's cleanup function calls `stopAlarm()`. |

### Fix B — the risk ring always matches the risk level
- **Problem:** the level word (LOW / MEDIUM / HIGH / CRITICAL) uses **hysteresis**: a new level must hold 1 s to go up and 3 s to come down, so it does not flicker. The score number and ring changed every frame. So for up to 3 s the screen could say "HIGH" with a score of 12 and an almost empty ring, which looks like a bug.
- **Fix (display only):** the ring shows the score **clamped into the shown level's range**: LOW 0–24, MEDIUM 25–49, HIGH 50–74, CRITICAL 75–100. Example: level HIGH, real score 12 → the ring shows 50 (half full). When the level changes, the number moves into the new range.
- **The real score is not changed:** the trip log, the Trip Report charts and the safety score use the exact score. Only what is drawn on the Live ring is clamped.

| Question | Answer |
|---|---|
| Isn't clamping the score hiding the truth? | The level is the decision the system has made (with hysteresis to avoid flicker). The ring is just a picture of that decision, so it must agree with it. The exact score is still recorded and shown in the Trip Report. |
| Why not remove the hysteresis instead? | Without it the level and voice warnings would flicker between levels many times a second near a boundary, which is confusing and annoying for the driver. |
| Where do the range limits come from? | The same config constants the risk engine uses (`RISK_MEDIUM_FROM` 25, `RISK_HIGH_FROM` 50, `RISK_CRITICAL_FROM` 75), so changing one value changes both. |

### Step 3 — Supabase database (shared research data, works offline)
- **What:** participants, test sessions, trips (with their events), test trials and test results are saved in a Supabase (PostgreSQL) database, so data from the phone and the laptop ends up in one place for the results analysis.
- **Offline first:** every row is first put in a queue in the browser (localStorage). The queue is uploaded in order; a row leaves the queue only after the database accepts it. With no internet the rows wait and are sent when the browser says it is back online.
- **No duplicates:** each row's id is made by the app (not by the database). If a row is sent twice, the database already has that id and ignores the second copy.
- **Security:** Row Level Security is on. The app's public key may only read and add rows, not change or delete them. Tested: an update or delete with the app's key is refused.
- **Privacy:** no video, images or names. A participant is only a code like "P01".

| Question | Answer |
|---|---|
| Why Supabase? | It is hosted PostgreSQL with a ready JavaScript library and row-level security, free for a student project, and needs no server code of our own. |
| Why not upload directly instead of using a queue? | Phones lose signal. With the queue, saving is instant and never fails because of the network; uploading happens whenever the connection allows. |
| Why upload in order and stop at the first failure? | A trip event refers to its trip, and a session to its participant. Uploading in order guarantees the parent exists before the child. |
| What if one row is wrong and is refused? | It is moved to a separate "rejected" list (kept, not deleted), so one bad row cannot block all later uploads. |
| Isn't the key in the app a security risk? | It is the public (publishable) key, made to be in apps. What it can do is limited by the RLS rules: read and add only. Anyone with the key could read or add rows, which is acceptable because the data has no names, images or video. |
| Why are the 1-per-second samples not uploaded? | They are large; the summary, totals and events are enough for the results. The samples stay in History and the CSV / JSON export. |
| Why text ids instead of auto-numbers? | The phone may create a row offline, before the database could give it a number. An id made by the app is known at once and is the same however many times it is sent. |

### Step 4 — Session logs saved as project files
- **What:** at the end of a test session the app saves five files to `evaluation/results/<participant>/<session-id>/` on the laptop: `session.json` (participant code + conditions + trip summary), `trials.csv` (each spoken cue and what was detected), `events.csv`, `samples.csv` (the 1-per-second readings) and `results.csv` (TP / FP / FN / TN, accuracy, precision, recall, F1, delay).
- **How:** a browser is not allowed to write files into a folder. The Vite development server runs in Node on the laptop, so a small plugin in `vite.config.ts` adds an address `/api/save-log`; the app sends the files there and the plugin writes them.
- **Phone sessions:** the phone opens the laptop's dev server (`npm run dev:phone`), so its files are written on the laptop too.
- **Fallback:** the deployed app has no such address, so the same files are downloaded instead.

| Question | Answer |
|---|---|
| Why files as well as the database? | Files can be opened directly in Excel / Python for the analysis, attached to the report, and kept even without internet. The database is for sharing between devices; the files are the permanent record. |
| Why a Vite plugin and not a backend server? | The dev server is already running during testing. A plugin with `configureServer` is about 50 lines, needs no new package and no extra program to start. |
| Isn't it unsafe to let a web page write files? | Only folder names made of letters, digits, - and _ are accepted (so `../` can't escape the folder), only the five known file names are written, there is a size limit, and it only exists on the development server, not the published app. Tested: `../../hack` was refused. |
| Why does it not work on the published (Vercel) app? | Vercel only serves the built files; the plugin is part of the development server. That's why the app falls back to downloading the files. |

### Step 5 — Test mode (automatic ground truth)
- **What:** a test session for the evaluation. In Settings the tester picks a participant (a code like P01) and the conditions (lighting, eyewear, passenger, device). On the Live page the app calibrates, then speaks 19 cues one after another, e.g. "Close your eyes for three seconds", with a 5-second rest before each. It records when every cue started and ended.
- **Why it matters:** every cue is a **trial with a known correct answer** (eyes closed 3 s → a drowsiness event *should* be detected; eyes closed 1 s → it should *not*). So accuracy, precision, recall and F1 can be calculated automatically, without recording or labelling video.
- **Speed:** the script sets the simulated speed itself: below the limit normally, above it only in the overspeed trials. So overspeed has ground truth too, and nobody has to move the slider.
- **Also recorded:** frames per second, processing time per frame, YOLO time, the delay from a warning decision to the voice starting, the number of faces in the picture and which face was followed (for the passenger sessions).

| Question | Answer |
|---|---|
| How do you know the "truth" without video labels? | The app itself tells the participant what to do and when. The cue time and the expected result are stored, so each detection can be checked against that window. |
| Is acting drowsy the same as real drowsiness? | No — that is a threat to validity and is stated in the report. Acted behaviour tests whether the detectors react correctly to eye closure, yawns, head turns and phone use; real fatigue would need a long study or a simulator (future scope). |
| Why negative trials (blinking, talking, a short glance, phone on the mount)? | To measure false alarms. A system that warns all the time would get perfect recall but be useless; negative trials give the false-positive rate. |
| Why a fixed timeline? | Every participant gets exactly the same cues in the same order and timing, so the results can be compared fairly between people and conditions. |
| How is the warning delay measured? | The browser's speech engine fires an `onstart` event when the voice really begins. The time from the warning decision to that moment is stored with the warning. |
| What happens if a warning comes while a cue is being spoken? | It waits and is spoken right after the cue, so the instruction is never cut off. (Found in the real test data: overlapping speech made warnings disappear silently, so all speech now goes through one function that queues or interrupts on purpose, with a short pause after interrupting.) |
| Why is the next cue not shown during the rest? | Participants read it and started early, before the cue time, so their event fell outside the trial window and was counted as missed. |
| Why are the cues allowed to interrupt a warning? | So the participant always hears the instruction straight away and the cue time is exact. The warning itself was already logged when it was decided. |

### Step 6 — Metrics and the Results page
- **Scoring a trial:** each cue has a window (from the cue to the end of the trial + 2 s). If the matching detector's event (e.g. an eye-closure event for "close your eyes") **starts** in that window, the app detected it. For the two combined trials the app checks whether the shown risk level reached HIGH or CRITICAL.
- **Then:** positive trial + detected = **TP**; positive + missed = **FN**; negative + detected = **FP** (false alarm); negative + nothing = **TN**.
- **Metrics:** Accuracy = (TP+TN)/all; Precision = TP/(TP+FP); Recall = TP/(TP+FN); F1 = 2·P·R/(P+R); FPR = FP/(FP+TN); FNR = FN/(FN+TP). Detection delay = event start − cue; warning delay = voice start − event start.
- **Results page:** filters, summary cards, tables per detector / condition / participant / device, driver selection, risk levels, two charts and CSV export — all calculated inside the app from the saved trials.

| Question | Answer |
|---|---|
| Which warning is used for the warning delay? | The first warning *of the matching type* after the event (e.g. the overspeed warning for an overspeed trial), or the critical warning, which replaces the others at CRITICAL. A warning about something else (e.g. the camera) is ignored. |
| Why a 2-second tolerance? | Some detections need time: the eyes-closed timer needs 1.5 s and overspeed 3 s. Without a tolerance, an event confirmed just after the trial ends would wrongly count as a miss. The tolerance is one constant in `config.ts`. |
| Why are trials scored when the session ends and not later? | The risk level per second is in the trip's samples, which stay on the device. Scoring at the end uses them directly, and the database only stores the result. |
| Why F1 and not only accuracy? | With many negative trials, a detector that never fires still gets a high accuracy. F1 combines precision and recall, so it is low when the detector misses events or gives false alarms. |
| How is driver selection measured? | In passenger sessions the tester enters the driver's seat. For every frame with two or more faces, the app checks that the followed face is the one on the driver's side. |
| What is mean ± SD per participant for? | It shows how much the results vary between people (condition C3). A small SD means the system works similarly for different drivers. |

### Step 8 — Three enhancements
- **Camera alert:** the app measures the average brightness of the picture (0–255) twice a second. If it is too dark (below 40), or no face has been seen for 3 seconds, it shows and says "Face not visible or the camera is too dark". So monitoring never stops without the driver knowing.
- **Head-tilt check:** when the head is tilted down more than 20°, the eyelids look lower and EAR drops although the eyes are open. The eyes are then not judged (no false "drowsy"); the attention check reports "looking down" instead. Same idea as the existing 25° left/right check.
- **Blink rate:** a closure of 0.5 s or less is a blink. The app counts blinks in the last 60 s (= blinks per minute). It is shown and logged; a changing blink rate is a known sign of fatigue.

| Question | Answer |
|---|---|
| Why measure brightness on a 32 × 24 picture? | An average does not need detail. 768 pixels are enough and take almost no time, so detection does not slow down. |
| Why is the camera warning more important than "keep your eyes on the road"? | With no face, the app counts the driver as looking away, but the real problem is that it cannot see them. Telling them to check the camera is the useful message. |
| Is blink rate used in the risk score? | No — it is shown and logged for analysis only. Using it in the risk engine would need data to set a reliable limit (future work). |
