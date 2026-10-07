# DriveSafe

**Driver Drowsiness Detection System 2.0** — multimodal driver safety monitoring

A 4th-year CSE major project that extends my minor project (Python + OpenCV + MediaPipe, EAR-based drowsiness detection with a fixed beep) into a **web app that runs on a phone or laptop**.

> *A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, GPS-based speed monitoring, multimodal risk assessment, and adaptive voice warnings.*

Everything runs **on the device, in the browser**: no backend server is needed (only static hosting), and the video never leaves the device.

| Live monitoring (laptop) | Trip report |
|---|---|
| ![Live monitoring](docs/screenshots/02-live-laptop.png) | ![Trip report](docs/screenshots/04-report-laptop.png) |

More screenshots: [Home](docs/screenshots/01-home-laptop.png) · [Live on a phone](docs/screenshots/03-live-phone.png) · [History](docs/screenshots/05-history-laptop.png) · [Settings](docs/screenshots/06-settings-laptop.png)
*(The camera picture in the screenshots is Chrome's built-in test video.)*

## Features

| Phase | Feature | How |
|---|---|---|
| 1 | Drowsiness: EAR (same formula as the minor project), eyes closed ≥ 1.5 s, PERCLOS | MediaPipe Face Landmarker |
| 2 | Yawning (MAR), head direction, distraction (looking away ≥ 2 s), attention score, 3-second personal calibration | MediaPipe landmarks + head-pose matrix |
| 3 | Phone detection + possible phone-use rule (phone **and** looking away **and** ≥ 1.5 s) | Pretrained **YOLO11n** (COCO "cell phone") via ONNX Runtime Web |
| 3 | GPS speed, overspeed events, distance, average/max speed (+ speed slider for demos) | Browser Geolocation API |
| 4 | Multimodal **risk engine** → score 0–100 and LOW / MEDIUM / HIGH / CRITICAL, with the main reason | Rule-based, explainable points system |
| 4 | **Adaptive voice warnings** (type, severity, persistence, repetition; cooldowns; no nagging at a red light) | Web Speech API + tones |
| 5 | **Trips**: Start / End Trip, trip recorder (1 sample/s + events with exact times), **Trip Report** (safety score, main risk factor, stats, charts, event timeline), **History** (last 10 trips), **CSV / JSON export** | localStorage + Recharts |
| 6 | Light "paper and ink" design, laptop layouts, **driver's seat** setting (follow only the driver when a passenger is visible), **keep screen on**, **your data** (export / delete all trips), quick speed-limit buttons, faster first load, smooth animations that respect "reduce motion" (measured: no FPS loss) | Tailwind tokens, React lazy loading, GSAP, Screen Wake Lock API |

**How to use the app:** see the [User Guide](docs/USER_GUIDE.md).
**How it is built:** see [Architecture](docs/ARCHITECTURE.md) ([diagram as a picture](docs/screenshots/architecture.png)).

## Requirements

- **Node.js** 20.19+ or 22.12+ (to build and run the development server)
- A recent **Chrome or Edge** (laptop), or **Chrome on Android** (Safari on iPhone: not tested yet)
- A **camera**; for real speed, a phone with **GPS** (a laptop uses the speed slider)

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
| `npm run dev:phone` | Development server on the Wi-Fi network with HTTPS (phones only allow camera and GPS on HTTPS pages) |
| `npm run build` | Type-check and build the production version into `app/dist/` |
| `npm run preview` | Serve the built `dist/` locally to test it |
| `npm run lint` | Check the code with oxlint |

**First run:** open the app → **Settings** (speed limit, speed source, driver's seat) → **Live** → **Start Trip** (look at the road for 3 s while it calibrates) … **End Trip** → the Trip Report opens.
For a demo indoors: Settings → Speed source **Simulation** and **Demo mode** on (speed slider and "Simulate phone" on the Live page).

## Deploy (Vercel)

Import this repository on vercel.com and set **Root Directory = `app`** (framework: Vite, build: `npm run build`, output: `dist`). `app/vercel.json` makes direct links like `/live` work. Vercel gives an HTTPS address, so the camera and GPS also work on phones.

## Folder structure

```
app/                  React web app
  src/core/           detection + risk logic (plain TypeScript, no React)
  src/pages/          Home, Live, Trip Report, History, Settings
  src/components/     camera view, risk ring, tiles, charts, …
  src/animations/     GSAP helpers (polish only)
  public/models/      MediaPipe face model, YOLO11n ONNX model and their WebAssembly runtimes
baseline/             the original minor project (drowsyfinal.py)
docs/                 ARCHITECTURE.md, USER_GUIDE.md, VIVA_NOTES.md, PLAN.md, progress.md, CLAUDE.md, screenshots/
```

## Notes

- The YOLO model is the official Ultralytics **YOLO11n**, pretrained on COCO, exported once to ONNX (`yolo export model=yolo11n.pt format=onnx imgsz=320`). Ultralytics YOLO is licensed under **AGPL-3.0**.
- The detections are *possible* events from a research prototype, not a certified safety system. Do not interact with the app while driving.
