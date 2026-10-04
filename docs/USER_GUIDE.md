# DriveSafe AI — User Guide

> How to use the app **as built so far (Phases 1–4)**.
> Trip Report and History pages are placeholders until Phase 5.
> Last updated: 2026-10-04.

---

## 1. What the app does

DriveSafe AI watches the driver through the phone's (or laptop's) front camera and checks the speed with GPS. It warns the driver with **voice messages** when it sees:

| Problem | How it is detected |
|---|---|
| **Drowsiness** | Eyes closed for 1.5 s or more, or eyes closed too often (PERCLOS) |
| **Yawning** | Mouth wide open for 1.5 s or more |
| **Looking away** | Head turned left/right/down/up for 2 s or more |
| **Phone use** | A phone is visible **and** you look away from the road for 1.5 s or more |
| **Overspeed** | Speed above your limit + 5 km/h for 3 s or more |

All of this is combined into one **risk level: LOW, MEDIUM, HIGH or CRITICAL**.

Everything runs **on your device**: no video is uploaded anywhere.

---

## 2. Opening the app

| Where | How |
|---|---|
| **Live link (Vercel)** | Open the `https://….vercel.app` link in **Chrome** (phone or laptop). |
| **Laptop (development)** | In `app/`, run `npm run dev`, then open `http://localhost:5173`. |
| **Phone (development)** | Laptop and phone on the **same Wi-Fi**. In `app/`, run `npm run dev:phone`, then open the **Network** address it prints, e.g. `https://192.168.1.11:5173`. Tap **Advanced → Proceed** on the "connection is not private" warning (it shows once, because of the development certificate). |

**Allow the permissions when asked:**
- **Camera:** needed for all face checks.
- **Location:** needed only for real GPS speed.

**Best browser:** Chrome (Android / Windows) or Edge.

---

## 3. The pages

The menu is at the **bottom** on phones and at the **top** on laptops.

| Page | What it is for |
|---|---|
| **Home** | Short overview + **Start Monitoring** button |
| **Live** | The main monitoring screen (camera, risk, warnings) |
| **Report** | *Coming in Phase 5:* trip report |
| **History** | *Coming in Phase 5:* past trips |
| **Settings** | Speed limit, speed source, demo mode, voice warnings |

> **Tip:** open Live by tapping **Start Monitoring** or the **Live** menu button, not by typing the address. Browsers only allow sound after you have tapped something on the page.

---

## 4. Before the first drive: Settings

Open **Settings**. Changes are saved automatically on this device.

| Setting | What to choose |
|---|---|
| **Speed limit** | The limit for your road, 10–200 km/h (default 60). Overspeed = more than limit + 5 km/h for 3 s. |
| **Speed source** | **Phone GPS** = real speed while driving (default on phones). **Simulation** = a speed slider on the Live page (default on laptops, and for indoor demos). |
| **Demo mode** | Shows a **"Simulate phone detected"** switch on the Live page, for presentations. |
| **Voice warnings** | On = spoken messages. Off = warning tone + text on screen only. |
| **Test warnings** | Plays all 6 warning messages once, so you can check the volume **before driving**. Tap again to stop. |

---

## 5. Mounting the phone

1. Put the phone in a **dashboard holder**, in **portrait**, with the **front camera facing your face**.
2. Your **whole face** should be visible: both eyes, mouth and chin.
3. Avoid strong light directly behind you; face the light if possible.
4. Keep the phone **charging**, because the camera and AI use a lot of battery.

---

## 6. Using the Live screen

### 6.1 Calibration (first 3 seconds)
When your face appears, the banner says **"Calibrating — look at the road normally (3 s)…"**.
- **Look at the road normally**, as you would while driving, with eyes open and mouth closed.
- The banner then shows **"Calibrated · EAR limit 0.xx · MAR limit 0.xx"**. These are **your personal** eye and mouth limits, and your normal head position.
- If it says **"Calibration failed"** (amber), the app uses default limits. Face the camera and tap **Recalibrate**.
- Tap **Recalibrate** whenever you change your seat or the phone position.

### 6.2 What you see

| Part of the screen | Meaning |
|---|---|
| **Camera view** | Your face with small dots. The **eye dots are green** when open and **red** when closed. An **orange box "phone NN%"** appears around a detected phone. |
| **Warning banner** | The last warning message, for 6 s. **Red** = urgent, **amber** = normal. |
| **Risk ring** | The score **0–100** and the **level**: green LOW, amber MEDIUM, orange HIGH, red CRITICAL. **"Main risk"** = the biggest problem now. The small bars show the points from each problem. |
| **Status label** | The most serious current state: **DROWSY! › PHONE! › DISTRACTED! › OVERSPEED! › YAWNING › Eyes closed › Awake** (or **No face**). |
| **Demo controls** | Speed slider (Simulation source) and "Simulate phone detected" (Demo mode). |
| **Tiles** | The detailed numbers; see below. |

**Tiles explained:**

| Tile | Meaning |
|---|---|
| EAR | How open your eyes are (lower = more closed). Hint = your personal "closed" limit. |
| Eyes closed | Seconds your eyes have been closed right now (drowsy at 1.5 s). |
| PERCLOS | % of the last 60 s your eyes were closed (tiredness measure). |
| Drowsy events | How many times you were drowsy (eyes closed ≥ 1.5 s). |
| MAR | How wide your mouth is open (higher = more open). |
| Yawns | Number of yawns, how many in the last 10 min, and the last yawn's length. |
| Head yaw / pitch | Head angle in degrees: yaw + = turned **right**, pitch + = **up** (0 = your road position). |
| Looking | Road / Left / Right / Down / Up / Away, and seconds away. |
| Distractions | How many times you looked away ≥ 2 s, and the longest glance. |
| Attention score | % of time you were looking at the road. |
| Phone | Whether a phone is visible (YOLO confidence %, or "simulated"). |
| Phone use | Number of possible phone-use events, and the duration. |
| Speed | Current speed, your limit, and the GPS status. |
| Overspeed | Number of overspeed events and the total overspeed time. |
| Distance | Distance so far, average and max speed. |
| FPS | How many camera frames per second are analysed. |
| Model | Whether the face model is loaded. |

### 6.3 Voice warnings you may hear

| Situation | Message |
|---|---|
| Early tiredness (≥ 2 yawns in 10 min, or PERCLOS ≥ 15 %) | "Please stay alert." |
| Eyes closed (drowsy) | "Warning. You appear drowsy." *(+ tone)* |
| Looking away ≥ 2 s | "Please keep your eyes on the road." |
| Phone use | "Please avoid using your phone while driving." |
| Overspeed | "You are exceeding the speed limit." |
| Risk CRITICAL (several problems together) | "High risk detected. Please slow down and stay alert." *(+ two beeps)* |

- The **same message is not repeated within 20 s** (8 s for critical).
- If the same problem happens **again within 5 minutes**, the message becomes **stronger**, e.g. *"Warning again. You appear drowsy. Please take a break."*
- **At a red light** (speed below 5 km/h) the app does **not** warn about looking away or the phone. Drowsiness, overspeed and critical warnings still work.

---

## 7. How the risk level is decided (short version)

Each problem adds **points** depending on how serious it is right now:

| Problem | Max points |
|---|---|
| Drowsy (eyes closed) | 60 |
| Phone use | 50 |
| Overspeed | 50 |
| Looking away | 40 |
| Yawning | 20 |

- **Score** = the total, capped at 100. **LOW** < 25 ≤ **MEDIUM** < 50 ≤ **HIGH** < 75 ≤ **CRITICAL**.
- **Stopped** (< 5 km/h): looking away and the phone count only 30 %. **Above 60 km/h:** they count 120 %.
- **Two serious problems at once** → CRITICAL.
- A new level must last **1 s** (going up) or **3 s** (going down) before it is shown, so the screen doesn't flicker.

---

## 8. Demo guide (laptop or indoors, for presentations)

1. **Settings** → Speed source **Simulation**, **Demo mode ON**, Voice ON → **Test warnings** to check the sound.
2. Tap **Live** and wait for **Calibrated**.
3. Move the **speed slider to about 30 km/h**. At 0 km/h the app treats the car as stopped and stays quiet about looking away and the phone.
4. Show each feature:

| Act | Expected |
|---|---|
| Close your eyes ~2 s | DROWSY!, risk **HIGH**, "You appear drowsy" + tone |
| Yawn widely ~2 s (twice) | YAWNING, Yawns +1, then "Please stay alert" |
| Turn your head right/left/down ~3 s | DISTRACTED!, risk **MEDIUM**, "Keep your eyes on the road" |
| Hold a real phone and look down at it ~2 s (or tick "Simulate phone detected" and look down) | Orange phone box, PHONE!, risk **HIGH**, "Avoid using your phone" |
| Slider to **80 km/h** for 3 s | OVERSPEED!, "You are exceeding the speed limit" |
| Slider at 80 + close your eyes | **CRITICAL**, "High risk detected…" + two beeps |
| Slider back to **0** + look away | Score drops to **LOW**, no voice (red-light rule) |

---

## 9. Troubleshooting

| Problem | What to do |
|---|---|
| "Camera permission was denied" | Tap the lock icon in the address bar → allow Camera → **Try again**. |
| "The camera is being used by another app" | Close other camera apps (Zoom, Camera, another tab) → **Try again**. |
| Status stays **No face** | Move so your whole face is in view; improve the lighting. |
| "Calibration failed" | Face the camera with eyes open and tap **Recalibrate**. |
| No sound | Check the volume and that the tab isn't muted; open Live by tapping a button (not by typing the URL); run **Settings → Test warnings**. |
| Speed shows `--` or "low GPS accuracy" | Normal indoors. Use GPS near a window, outside, or while driving, or switch to **Simulation**. |
| "location permission denied" | Allow Location for the site in the browser settings, then reopen Live. |
| Phone tile shows "phone detection off" | The YOLO model failed to load. Reload the page; "Simulate phone" still works for demos. |
| Low FPS / laggy | Close other apps and tabs; keep the phone cool and charging. |
| Page shows "connection is not private" (development only) | Expected with `npm run dev:phone`: tap **Advanced → Proceed**. The Vercel link does not show this. |
| First load is slow | The first visit downloads the AI models (~40–50 MB). Later visits are faster. |

---

## 10. Privacy and safety notes

- No video, images or personal data are uploaded. All processing happens **on your device**.
- Settings are stored only in this browser (localStorage).
- This is a **student research prototype**, not a certified safety device. Never rely on it instead of safe driving, and **don't operate the phone while driving**. Set it up before you start.
