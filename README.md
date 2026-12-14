# DriveSafe

**Driver Drowsiness Detection System 2.0** — multimodal driver safety monitoring

A 4th-year CSE major project that extends my minor project (Python + OpenCV + MediaPipe, EAR-based drowsiness detection with a fixed beep) into a **web app that runs on a phone or laptop**.

> *A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, speed monitoring against a user-set limit, multimodal risk assessment, and adaptive voice warnings.*

**Live app:** https://driverdrowsiness-iota.vercel.app/

All detection runs **on the device, in the browser**: the video never leaves the device. A Supabase database (optional) stores trip summaries and test results; without it the app still works fully offline.

## Features

| Area | Feature | How |
|---|---|---|
| Drowsiness | EAR (same formula as the minor project), eyes closed ≥ 1.5 s, PERCLOS, blink count and blink rate; eyes are not judged while the head is turned or tilted down | MediaPipe Face Landmarker |
| Yawning | MAR, mouth wide open ≥ 1.5 s = 1 yawn | MediaPipe landmarks |
| Attention | Head direction, distraction (looking away ≥ 2 s), attention score | Head-pose matrix |
| Calibration | 3-second personal calibration of eye, mouth and "road" head position | Driver's own baseline values |
| Phone | Phone detection + possible phone-use rule: (phone **and** looking away) **or** phone held near the face, for ≥ 1.5 s | Pretrained **YOLO11n** (COCO "cell phone") via ONNX Runtime Web |
| Speed | Simulated speed (speed slider), overspeed events, distance, average/max speed | Speed slider on the Live page |
| Risk engine | Score 0–100 and LOW / MEDIUM / HIGH / CRITICAL, with the main reason; speed context; continuous alarm at CRITICAL | Rule-based, explainable points system |
| Warnings | **Adaptive voice warnings** (type, severity, repetition, cooldowns) + "camera too dark / face not visible" alert | Web Speech API + tones |
| Trips | Start / End Trip, recorder (1 sample/s + timed events), **Trip Report** (safety score, main risk factor, charts, event timeline), **History**, **PDF / CSV / JSON export** | localStorage + Recharts |
| Database | Trips, events, participants, test sessions and test trials saved to the cloud; offline queue that uploads later | **Supabase** (PostgreSQL, insert-only access) |
| Evaluation | **Test mode**: a scripted session of 19 spoken cues (eyes closed, yawn, look away, phone, overspeed …); every trial is scored as TP / FP / FN / TN | Settings → Research → Test mode |
| Results | **Results page**: accuracy, precision, recall and F1 per detector and for the overall system, with CSV export | Calculated from the saved test trials |
| Design | Light "paper and ink" design, phone and laptop layouts, driver's seat setting (follow only the driver when a passenger is visible), keep screen on, your data (export / delete) | Tailwind, React lazy loading, GSAP, Screen Wake Lock API |

## Pilot evaluation

Scripted test sessions with real participants (normal light, with and without a passenger), 96 scored trials:

| Accuracy | Precision | Recall | F1 score |
|---|---|---|---|
| 89.6 % | 93.3 % | 90.3 % | 0.92 |

Weakest areas: some head turns are missed (mostly with a passenger in view), and a phone on a mount close to the face can count as phone use. This is a small pilot, not a large user study. The live numbers are on the app's **Results** page.

## Requirements

- **Node.js** 20.19+ or 22.12+ (to build and run the development server)
- A recent **Chrome or Edge** (laptop), or **Chrome on Android** (Safari on iPhone: not tested yet)
- A **camera** (the speed comes from the speed slider on the Live page)

## Run locally

```bash
cd app
npm install
npm run dev          # laptop: http://localhost:5173
npm run dev:phone    # phone on the same Wi-Fi: https://<laptop-ip>:5173 (accept the certificate warning once)
```

| Command (inside `app/`) | What it does |
|---|---|
| `npm run dev` | Development server for the laptop (plain HTTP on localhost; the camera is allowed there) |
| `npm run dev:phone` | Development server on the Wi-Fi network with HTTPS (phones only allow the camera on HTTPS pages) |
| `npm run build` | Type-check and build the production version into `app/dist/` |
| `npm run preview` | Serve the built `dist/` locally to test it |
| `npm run lint` | Check the code with oxlint |

**First run:** open the app → **Settings** (speed limit, driver's seat) → **Live** → **Start Trip** (look at the road for 3 s while it calibrates) … **End Trip** → the Trip Report opens.
For a demo: Settings → **Demo mode** on (adds "Simulate phone" on the Live page).

## Database (optional)

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor (tables, row-level security: the app may only read and add rows).
2. Create `app/.env` with:

   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_PUBLISHABLE_KEY=...
   ```

   The publishable key is meant for the browser. `.env` is in `.gitignore` and is never committed.

Without these two values the app keeps everything in the browser only.

## Deploy (Vercel)

Import this repository on vercel.com and set **Root Directory = `app`** (framework: Vite, build: `npm run build`, output: `dist`). Add the two `VITE_SUPABASE_…` values as environment variables. `app/vercel.json` makes direct links like `/live` work. Vercel gives an HTTPS address, so the camera also works on phones.

## Folder structure

```
app/                  React web app
  src/core/           detection, risk, trip, database and test-mode logic (plain TypeScript, no React)
  src/pages/          Home, Live, Trip Report, History, Results, Settings
  src/components/     camera view, risk ring, tiles, charts, test setup, …
  src/animations/     GSAP helpers (polish only)
  public/models/      MediaPipe face model, YOLO11n ONNX model and their WebAssembly runtimes
supabase/             schema.sql (database tables and access rules)
baseline/             the original minor project (drowsyfinal.py)
```

## Notes

- The YOLO model is the official Ultralytics **YOLO11n**, pretrained on COCO, exported once to ONNX (`yolo export model=yolo11n.pt format=onnx imgsz=320`). Ultralytics YOLO is licensed under **AGPL-3.0**.
- The detections are *possible* events from a research prototype, not a certified safety system. Do not interact with the app while driving.
