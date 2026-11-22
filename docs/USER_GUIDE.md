# DriveSafe — User Guide

**Driver Drowsiness Detection System 2.0**

> How to use DriveSafe: live monitoring, risk level, voice warnings, trips, Trip Report, History and Settings.
> Last updated: 2026-10-07.

---

## Contents
1. What the app does
2. Quick start (5 steps)
3. Opening the app
4. The pages
5. Settings (before the first drive)
6. Mounting the phone
7. Trips: Start Trip / End Trip
8. The Live screen
9. Voice warnings
10. The Trip Report
11. Trip History
12. How the risk level and safety score are calculated
13. Demo guide (for presentations)
14. Troubleshooting
15. Privacy and safety

---

## 1. What the app does

DriveSafe watches the driver through the phone's (or laptop's) **front camera** and checks the **speed** (set with a speed slider) against your limit. It warns the driver with **voice messages** when it sees:

| Problem | How it is detected |
|---|---|
| **Drowsiness** | Eyes closed for 1.5 s or more. Eyes closed too often (PERCLOS ≥ 15 %, only after the first 30 s; normal blinks are not counted) gives an early "Please stay alert." warning. |
| **Yawning** | Mouth wide open for 1.5 s or more |
| **Looking away** | Head turned left / right / down / up, or face not visible, for 2 s or more |
| **Phone use** | A phone is visible **and** you look away from the road for 1.5 s or more |
| **Overspeed** | Speed above your limit + 5 km/h for 3 s or more |

- All of this is combined into one **risk level: LOW, MEDIUM, HIGH or CRITICAL**.
- During a **trip**, everything is recorded. At the end you get a **Trip Report** with a **safety score**, and the trip is saved in **History**.
- Everything runs **on your device**: no video or data is uploaded anywhere.

---

## 2. Quick start (5 steps)

1. Open the app in **Chrome** and allow **Camera**.
2. **Settings** → set your **speed limit** → tap **Test warnings** to check the sound.
3. Mount the phone so your **whole face** is visible (see section 6).
4. **Live** → tap **Start Trip** → look at the road for 3 seconds (calibration).
5. Drive. When you arrive, tap **End Trip** → your **Trip Report** opens and the trip is saved in **History**.

---

## 3. Opening the app

| Where | How |
|---|---|
| **Live link (Vercel)** | Open the `https://….vercel.app` link in **Chrome** (phone or laptop). |
| **Laptop (development)** | In `app/`, run `npm run dev`, then open `http://localhost:5173`. |
| **Phone (development)** | Laptop and phone on the **same Wi-Fi**. In `app/`, run `npm run dev:phone`, then open the **Network** address it prints, e.g. `https://192.168.1.11:5173`. Tap **Advanced → Proceed** on the "connection is not private" warning (it shows once, because of the development certificate). |

**Allow the permission when asked:**
- **Camera:** needed for all face checks.

**Best browser:** Chrome (Android / Windows) or Edge.

> **Tip:** open Live by tapping **Start Monitoring** or the **Live** menu button, not by typing the address. Browsers only allow sound after you have tapped something on the page.

---

## 4. The pages

The menu is at the **bottom** on phones and at the **top** on laptops.

| Page | What it is for |
|---|---|
| **Home** | Short overview, the four risk levels with their score ranges, **Start Monitoring** and **Trip history** buttons |
| **Live** | The main screen: camera, risk level, warnings, **Start Trip / End Trip** |
| **Report** | The report of a trip. Opens after End Trip; the menu button shows your **latest** trip |
| **History** | Your saved trips (last 10, on this device): open a report or delete a trip |
| **Results** | Evaluation results of all **test sessions** (see 14b): TP / FP / FN / TN, accuracy, precision, recall and F1 per detector, plus the overall system values; CSV export |
| **Settings** | Speed limit (+ quick buttons), driver's seat, voice warnings + test, keep screen on, demo mode, your data (export / delete all trips) |

---

## 5. Settings (before the first drive)

Open **Settings**. Changes are saved automatically on this device. On a laptop the page has two columns of equal height: **Driving and data** (speed limit, driver's seat, your data) and **Warnings and screen** (voice warnings, keep screen on, demo mode).

| Setting | What to choose |
|---|---|
| **Speed limit** | The limit for your road, 10–200 km/h (default 60), or tap a quick button **40 / 60 / 80 / 100**. Overspeed = more than limit + 5 km/h for 3 s. The speed itself is set with the **speed slider** on the Live page. |
| **Driver's seat** | Which face to follow when **more than one face** is in the camera (e.g. a passenger). **Right seat** (India, UK) = the face on the **right** of the screen; **Left seat** (USA, Europe) = the face on the **left** of the screen; **Auto** (default) = the largest, closest face. The camera picture is mirrored, so the driver appears on the same side of the screen as their seat. With only one face, that face is always used. |
| **Keep screen on** | On (default) = the phone screen does not go to sleep while the Live page is open, so monitoring never stops. If the browser cannot do this, the card says so: then set a longer screen timeout in the phone's settings. |
| **Demo mode** | Shows a **"Simulate phone detected"** switch on the Live page, for presentations. |
| **Voice warnings** | On = spoken messages. Off = warning tone + text on screen only. |
| **Test warnings** | Plays all 6 warning messages once, so you can check the volume **before driving**. Tap again to stop. |
| **Your data** | Shows how many trips are saved (of 10) and how much space they use. **Export all trips (JSON)** saves every trip in one file (for analysis or a backup). **Delete all trips** removes them all after asking you — it cannot be undone. |

> Settings are read when the Live page opens. If you change them, go back to **Live** afterwards.

---

## 6. Mounting the phone

1. Put the phone in a **dashboard holder**, in **portrait**, with the **front camera facing your face**.
2. Your **whole face** should be visible: both eyes, mouth and chin.
3. Avoid strong light directly behind you; face the light if possible.
4. Keep the phone **charging**, because the camera and AI use a lot of battery.
5. Set everything up **before** you start driving.

If a passenger is in view, set **Driver's seat** in Settings (up to 3 faces are tracked).

---

## 7. Trips: Start Trip / End Trip

| Step | What happens |
|---|---|
| **Start Trip** (green button) | All counters go back to zero, a fresh **3-second calibration** starts, and **"Trip running mm:ss"** appears with a red dot. *(The button works once the face model has loaded.)* |
| **During the trip** | Monitoring and voice warnings work as usual. The app records every **event** with its exact time (eye closures, drowsiness episodes (PERCLOS), yawns, looking away, phone use, overspeed, warnings) and the main readings **once per second**. |
| **End Trip** (red button) | The trip is summarised, **saved to History** and its **Trip Report** opens. |
| **Leaving during a trip** | If you open another page, close the tab or reload, the trip is **saved automatically**. Switching to another app on a phone may not save it — tap **End Trip** first. |

- On a **laptop** the button is at the top of the right panel; on a **phone** it is below the risk ring and status label (scroll down a little to reach it).
- **Without Start Trip**, the Live page still monitors and warns, but nothing is saved.

---

## 8. The Live screen

### 8.1 Calibration (first 3 seconds)
When your face appears (and at every Start Trip), the banner says **"Calibrating — look at the road normally (3 s)…"**.
- **Look at the road normally**, as you would while driving, with eyes open and mouth closed.
- During these 3 seconds the app does **not** check for closed eyes or looking away yet (it is still learning your normal eye opening and head position). Leaving the camera view still counts as "Away".
- The banner then shows **"Calibrated · EAR limit 0.xx · MAR limit 0.xx"**. These are **your personal** eye and mouth limits; your normal head position is also remembered as "the road".
- If it says **"Calibration failed"** (amber), the app uses default limits. Face the camera and tap **Recalibrate**.
- Tap **Recalibrate** whenever you change your seat or the phone position.

### 8.2 What you see

| Part of the screen | Meaning |
|---|---|
| **Camera view** | Your face with small dots. The **eye dots are green** when open and **red** when closed. An **orange box "phone NN%"** appears around a detected phone. |
| **Trip bar** | **Start Trip**, or "Trip running mm:ss" + **End Trip**. |
| **Calibration banner** | Calibration status + **Recalibrate** button. |
| **Warning banner** | The last warning message, for 6 s. **Red** = urgent (critical, drowsy, or a repeated warning); **white with an amber edge** = normal. It slides in and out. |
| **Risk ring** | The score **0–100** and the **level**: green LOW, amber MEDIUM, orange HIGH, red CRITICAL. The number and ring always stay inside the level's range (LOW 0–24, MEDIUM 25–49, HIGH 50–74, CRITICAL 75–100), so they never disagree with the level word; the Trip Report charts show the exact score. **"Main risk"** = the biggest problem right now. The small bars show the points from each problem. |
| **Status label** | The most serious current state: **DROWSY! › PHONE! › DISTRACTED! › OVERSPEED! › No face › YAWNING › Eyes closed › Awake**. |
| **Demo controls** | Speed slider 0–160 km/h (always shown; starts at 0) and "Simulate phone detected" (only with Demo mode on). |
| **Tiles** | The detailed numbers (below). |

**On a phone** the screen is one column. Right below the camera you see the **warning banner, risk ring and status label**, so the most important information is visible **without scrolling** (the page title is hidden on phones to save space). The trip bar, calibration banner, demo controls and tiles follow below.

**On a laptop** the camera is on the left with the **tiles below it**, and the **driver panel** (trip bar, calibration, warning, risk ring, status, demo controls) is on the right. The driver panel stays in view while you scroll down to the tiles.

> **Animations:** on the Live page, the camera, the driver panel and the tile groups slide in one after another when it opens; the risk ring gives a short pulse when the level goes **up**; the warning banner slides in and out. On the Trip Report, the numbers count up and the ring next to the safety score fills up. Home, History and Settings fade in softly when you switch to them (Live and Report appear at once). If your device has **"reduce motion"** turned on (Windows: *Animation effects* off; Android: *Remove animations*; iPhone: *Reduce Motion*), all of this is skipped and the status label does not flash.

### 8.3 Tiles explained

The tiles are in four labelled groups: **Fatigue · eyes and mouth**, **Attention · head direction**, **Phone** and **Speed**. The frames per second, the face-model state and which face is followed ("driver: right seat" / "left seat" / "closest face") are shown as a small line (next to the page title on a laptop, below the tiles on a phone).

| Tile | Meaning |
|---|---|
| EAR | How open your eyes are (lower = more closed). Hint = your personal "closed" limit. |
| Eyes closed | Seconds your eyes have been closed right now (drowsy at 1.5 s). |
| Eyes closed (note) | The eyes are only checked while your head faces roughly forward (within 25° left/right) and is **not tilted down more than 20°** (looking down makes the eyes look closed). When you turn your head far to the side, the app shows **Looking left/right** (and DISTRACTED! after 2 s) instead of "Eyes closed". |
| PERCLOS | % of the last 60 s your eyes were closed (tiredness measure). **Normal blinks (≤ 0.5 s) are not counted**, so an alert driver reads 0 %. Shows 0 % during the **first 30 s** (and the first 30 s of each trip), until there is enough data. |
| Drowsy events | How many times your eyes stayed closed ≥ 1.5 s. |
| Blinks | Blinks per minute (last 60 s) and the number so far. A blink = eyes closed 0.5 s or less. |
| Camera | OK / **too dark** / **no face**, and the picture brightness (0–255). |
| MAR | How wide your mouth is open (higher = more open). |
| Yawns | Number of yawns, how many in the last 10 min, and the last yawn's length. |
| Head yaw / pitch | Head angle in degrees: yaw + = turned **right**, pitch + = **up** (0 = your road position). |
| Looking | Road / Left / Right / Down / Up / Away, and seconds away. |
| Distractions | How many times you looked away ≥ 2 s, and the longest glance. |
| Attention score | % of time you were looking at the road. |
| Phone | Whether a phone is visible (YOLO confidence %, or "simulated"). |
| Phone use | Number of possible phone-use events, and the duration. |
| Speed | Current speed (from the slider) and your limit, e.g. "limit 60 · simulated". |
| Overspeed | Number of overspeed events and the total overspeed time. |
| Distance | Distance so far, average and max speed. |
| *N* FPS (status line) | How many camera frames per second are analysed. |
| face model … (status line) | Whether the face model is loading / ready / error. |

---

## 9. Voice warnings

| Situation | Message |
|---|---|
| Early tiredness (≥ 2 yawns in 10 min, or PERCLOS ≥ 15 %) | "Please stay alert." |
| Eyes closed (drowsy) | "Warning. You appear drowsy." *(+ tone)* |
| No face for 3 s, or the picture is too dark | "Face not visible or the camera is too dark. Please check the camera." |
| Looking away ≥ 2 s | "Please keep your eyes on the road." |
| Phone use | "Please avoid using your phone while driving." |
| Overspeed | "You are exceeding the speed limit." |
| Risk CRITICAL (several problems together) | "High risk detected. Please slow down and stay alert." *(+ a continuous loud alarm for as long as the risk stays CRITICAL)* |

- **One message at a time**, the most dangerous problem first.
- The **same message is not repeated within 20 s** (8 s for critical). Exception: when a problem **ends and then happens again** (drowsy, phone use, looking away or overspeed), the warning is given again straight away. "Please stay alert" (mild tiredness) keeps the 20 s wait.
- If the same problem happens **again within 5 minutes**, the message becomes **stronger**, e.g. *"Warning again. You appear drowsy. Please take a break."* *(+ tone)*
- **At a red light** (speed below 5 km/h) the app does **not** warn about looking away or the phone. Drowsiness, overspeed, "stay alert" and critical warnings still work. The slider starts at 0 km/h, so move it above 5 km/h to hear the looking-away and phone warnings.
- With **Voice warnings off**, you get a tone + the message on screen instead.
- **CRITICAL alarm:** while the risk level shows **CRITICAL**, a loud siren-like alarm (high / low beeps) plays non-stop, **even with Voice warnings off**. It starts about 1 s after the risk reaches CRITICAL and stops about 3 s after it drops below CRITICAL, or when you leave the Live page.

---

## 10. The Trip Report

Opens automatically after **End Trip**, from **History**, or from the **Report** menu (your latest trip).

| Part | Meaning |
|---|---|
| **Safety score** (0–100) | **100 − average risk − event penalties.** Green ≥ 80, amber ≥ 50, red below 50. The calculation is shown under the number. A ring next to the number (with a small shield inside) fills up to the score, in the same colour. |
| **Main risk factor** | The problem that added the most risk over the whole trip. |
| **Attention score** | % of the trip you were looking at the road. |
| **Time at each risk level** | How much of the trip was LOW / MEDIUM / HIGH / CRITICAL. |
| **Trip statistics** | Duration, distance, average and max speed, overspeed time, number of warnings. |
| **Event counts** | Eye-closure (eyes closed ≥ 1.5 s), drowsiness (PERCLOS ≥ 15 %), yawning, distraction (looking away ≥ 2 s), phone-related, overspeed. |
| **Charts** | 1) risk score over time (dashed lines = level limits); 2) events per type; 3) eye (EAR) and mouth (MAR) values over time, with your personal limits as dashed lines. If no face was seen during the whole trip, chart 3 is replaced by the text "No face was detected during this trip…". |
| **Event timeline** | When each event happened, how long it lasted ("until end" if it was still going), the speed and the highest risk. |
| **PDF / CSV / JSON buttons** | Save the report as a PDF, or download the trip data (see below). |

**Downloading a trip:**
- **PDF:** the report itself (score, statistics, the 3 charts and the event timeline) on A4 paper. Tap **PDF** → the browser's print window opens → choose **Save as PDF** as the printer (on a phone: **Share / Print → Save as PDF**). The menu and buttons are left out. *Use the PDF button rather than Ctrl+P: both work, but the button also suggests the file name.*
- **CSV:** one row per second (time, EAR, MAR, eyes-closed time, PERCLOS, yawning, head angles, looking, phone, speed, overspeed, risk score / level, main risk). Opens in **Excel** or Google Sheets.
- **JSON:** the whole trip: settings, calibration, every event with start/end times, all readings and the summary.
- File names look like `drivesafe-trip-2026-10-06-1430.csv` (`.pdf`, `.json` for the others).

> If a trip could not be saved (browser storage full or blocked), the report shows an amber notice. Download it right away if you need it.

---

## 11. Trip History

- Tap **History** to see your saved trips, **newest first**.
- Each row shows the **safety score** (green / amber / red), date and time, duration, distance, max speed, number of events and the main risk.
- **Tap a trip** to open its full report (you can save it as PDF or download its CSV / JSON there).
- Tap the **bin** button to delete a trip. You are asked to confirm, and it cannot be undone.
- Only the **last 10 trips** are kept. If the browser's storage gets full, the oldest trips are removed automatically.
- Trips are stored **only on this device and browser**. Clearing the browser data deletes them, so download a trip first if you need to keep it.

---

## 12. How the risk level and safety score are calculated

### 12.1 Risk level (live)
Each problem adds **points** depending on how serious it is right now:

| Problem | Max points |
|---|---|
| Drowsy (eyes closed) | 60 |
| Phone use | 50 |
| Overspeed | 50 |
| Looking away | 40 |
| Yawning | 20 |

- **Drowsy points** come from the current eye closure (a normal blink ≤ 0.5 s adds nothing; full at 2 s) **or** from PERCLOS (full at 30 %), whichever is higher. PERCLOS remembers closures for 60 s, so after closing your eyes the Drowsiness bar keeps a few points and "Main risk" can stay **Drowsiness** for up to a minute — this is intended (tiredness doesn't vanish when the eyes open).
- **Score** = the total, capped at 100. **LOW** < 25 ≤ **MEDIUM** < 50 ≤ **HIGH** < 75 ≤ **CRITICAL**.
- **Stopped** (< 5 km/h): looking away and the phone count only 30 %. **Above 60 km/h:** they count 120 %.
- During phone use, looking away is **not counted twice**.
- **Two serious problems at once** → CRITICAL.
- A new level must last **1 s** (going up) or **3 s** (going down) before it is shown, so the screen doesn't flicker.

### 12.2 Safety score (after the trip)
**Safety = 100 − average risk score − event penalties** (never below 0 or above 100).

| Event | Penalty |
|---|---|
| Eye closure (≥ 1.5 s) | 8 |
| Phone use | 8 |
| Drowsiness (PERCLOS ≥ 15 %) | 6 |
| Overspeed | 5 |
| Distraction (looking away ≥ 2 s) | 4 |
| Yawn | 2 |

*Example:* average risk 8, one eye closure and two distractions → 100 − 8 − (8 + 4 + 4) = **76**.

---

## 13. Demo guide (for presentations, laptop or indoors)

**Setup**
1. **Settings** → **Demo mode ON**, Voice ON → **Test warnings** to check the sound.
2. Tap **Live**, wait for the models to load, then tap **Start Trip** and look at the screen for 3 s (**Calibrated**).
3. Move the **speed slider to about 30 km/h**. At 0 km/h the app treats the car as stopped and stays quiet about looking away and the phone.

**Show each feature**

| Act | Expected |
|---|---|
| Close your eyes ~3–4 s | DROWSY! + "Warning. You appear drowsy." + tone (at 1.5 s), then risk **HIGH** (at about 2.7 s) |
| Yawn widely ~2 s (twice) | YAWNING, Yawns +1, then "Please stay alert" |
| Turn your head right / left / down ~4 s | DISTRACTED!, risk **MEDIUM** (at about 2.9 s), "Please keep your eyes on the road." |
| Hold a real phone and look down at it ~3 s (or tick "Simulate phone detected" and look down) | PHONE! (after 1.5 s), risk **HIGH** (at about 2.5 s), "Avoid using your phone". The orange "phone NN%" box appears only for a real phone seen by YOLO; "Simulate phone detected" draws no box. |
| Slider to **80 km/h** (limit 60) for 3–4 s | OVERSPEED!, risk **HIGH**, "You are exceeding the speed limit." |
| Slider at 80 + close your eyes | **CRITICAL**, "High risk detected…" + continuous loud alarm (stops ~3 s after the risk drops) |
| Slider back to **0** + look away | Score drops to **LOW**, no voice (red-light rule) |

**Finish**
4. Tap **End Trip** → show the **Trip Report**: safety score and its formula, main risk factor, the event counts matching what you acted out, the charts and the event timeline.
5. Tap **CSV** and open the file in Excel to show the recorded data.
6. Open **History** → the trip is at the top → tap it to reopen the report.

---

## 14. Troubleshooting

| Problem | What to do |
|---|---|
| "Camera permission was denied" | Tap the lock icon in the address bar → allow Camera → **Try again**. |
| "The camera is being used by another app" | Close other camera apps (Zoom, Camera, another tab) → **Try again**. |
| Status shows **No face**, then **DISTRACTED!** | With no face, the status shows **No face**, then **DISTRACTED!** after 2 s (and "Please keep your eyes on the road." is spoken when the speed is 5 km/h or more). Move so your whole face is in view; improve the lighting. |
| "Calibration failed" | Face the camera with eyes open and tap **Recalibrate**. |
| **Start Trip** is greyed out | The face model is still loading; wait a few seconds (first visit can take longer). If the status line says "face model error", reload the page. |
| No sound | Check the volume and that the tab isn't muted; open Live by tapping a button (not by typing the URL); run **Settings → Test warnings**. |
| No "eyes on the road" / phone warning in a demo | The speed is 0 km/h (treated as stopped). Move the slider above 5 km/h (e.g. 40). Above the limit + 5 km/h, looking away or the phone together with overspeed quickly becomes **CRITICAL**, so you then hear "High risk detected…" after the first message. |
| "Eyes closed" / DROWSY! when turning the head far | Should not happen any more: the eyes are not checked when the head is turned more than 25° left/right. If it still happens at smaller turns, note the **Head yaw** value and report it (the limit `EYE_CHECK_MAX_YAW_DEG` can be lowered). |
| A real phone is not detected (or only slowly) | Hold it **upright and within about 1 m** of the camera, in good light; the model sees a small, low-resolution copy of the image, so far, tilted or dark phones are harder. A phone seen in the last second still counts, so short misses don't matter. For demos, **Simulate phone** always works. |
| Phone tile shows "phone detection off" | The YOLO model failed to load. Reload the page; "Simulate phone" still works for demos (turn on **Demo mode** in Settings). |
| Report says "could not be saved to History" | Browser storage is full or blocked (e.g. private mode). Save the PDF or download the CSV / JSON now; delete old trips in History to free space. |
| A trip is missing from History | Only the last 10 are kept, and trips are per device/browser. Clearing browser data or using private mode removes them. |
| Report menu shows "No trip to show yet" | No trip has been saved on this device yet: Start Trip → End Trip. |
| CSV looks like one column in Excel | Use **Data → From Text/CSV** and choose comma as the separator. |
| Low FPS / laggy | Close other apps and tabs; keep the phone cool and charging. |
| Page shows "connection is not private" (development only) | Expected with `npm run dev:phone`: tap **Advanced → Proceed**. The Vercel link does not show this. |
| First load is slow | The first visit downloads the AI models (~40–50 MB). Later visits are faster. |

---

## 14b. Test mode (for the evaluation)

Test mode runs a scripted session for measuring how well the detectors work.

1. **Settings → Research → Test mode:** switch it on. Choose a participant, or add one with a **code** only (e.g. `P01` — never a real name) and tick glasses / beard / head covering.
2. Set the **session conditions**: device, lighting (and the light level in lux if you measured it), eyewear, and whether a passenger is visible.
3. Open **Live**. Instead of "Start Trip" you see **Start test session** with the participant and conditions. Press it.
4. Look at the road for the **3-second calibration**. Then the app speaks **19 cues** (also shown in large text), e.g. "Close your eyes for three seconds", with a 5-second rest before each one (the screen then says "Get ready for the next trial" — wait for the cue before acting). Just do what it says. A warning that comes while a cue is being spoken is said right after the cue. It takes about **5 minutes**.
5. You need a second phone (or a phone-sized object) for the phone cues. The **speed is set by the app** (the slider is not used).
6. At the end the Trip Report opens. The session is saved to History, the research database and (with `npm run dev`) the files in `evaluation/results/<code>/<session>/`. **Stop** ends the session early and saves what was done.

If a **passenger** is visible, also choose the **driver's seat** (the side of the screen the driver is on) — it is used to check that the app followed the right face.

**Results:** open **Results** in the menu. It shows one table — each detector (drowsiness, yawning, attention, phone, overspeed, risk) with TP, FP, FN, TN, accuracy, precision, recall and F1 — and the **Overall system** row and cards (all trials together). **CSV** downloads the table.

To go back to normal trips, switch Test mode off.

## 15. Privacy and safety

- No video, images or personal data are uploaded. All processing happens **on your device**.
- **Settings and trips** are stored in this browser (localStorage), and clearing the browser data deletes them there.
- **Research database:** when the app has the project's Supabase keys, each finished trip (times, totals, summary and events, **not** the 1-per-second readings) is also saved to the project's online database, and so is test-mode data (participant code, session conditions, trials, results). No video, images or names are ever uploaded; a participant is only a code like "P01". Without internet, the data waits on the device and uploads automatically when you are back online.
- **Test-session files:** when a test session ends (see "Test mode" below), its readings are saved as files (`session.json` + 4 CSV files) in the project folder `evaluation/results/<participant code>/<session id>/` on the laptop running `npm run dev` / `npm run dev:phone`. On the published app the same files are downloaded instead (your browser may ask once to allow several downloads).
- **Deleting:** Settings → "Delete all trips" deletes the copies on this device only. Copies already in the online database stay there (the app cannot change or delete database rows); ask the project team to remove them.
- Saved PDF / CSV / JSON files contain your trip readings; share them only if you want to.
- This is a **student research prototype**, not a certified safety device. Never rely on it instead of safe driving, and **don't operate the phone while driving**. Set it up before you start, and use Start / End Trip only when safely stopped.
