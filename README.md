# DriveSafe AI — Multimodal Driver Safety Monitoring

A 4th-year CSE major project that extends my minor project (Python + OpenCV + MediaPipe, EAR-based drowsiness detection with a fixed beep) into a **web app that runs on a phone or laptop**.

> *A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, GPS-based speed monitoring, multimodal risk assessment, and adaptive voice warnings.*

Everything runs **on the device, in the browser** — no video is uploaded and no server is needed.

## Features (built so far)

| Phase | Feature | How |
|---|---|---|
| 1 | Drowsiness: EAR (same formula as the minor project), eyes closed ≥ 1.5 s, PERCLOS | MediaPipe Face Landmarker |
| 2 | Yawning (MAR), head direction, distraction (looking away ≥ 2 s), attention score, 3-second personal calibration | MediaPipe landmarks + head-pose matrix |
| 3 | Phone detection + possible phone-use rule (phone **and** looking away **and** ≥ 1.5 s) | Pretrained **YOLO11n** (COCO "cell phone") via ONNX Runtime Web |
| 3 | GPS speed, overspeed events, distance, average/max speed (+ speed slider for demos) | Browser Geolocation API |
| 4 | Multimodal **risk engine** → score 0–100 and LOW / MEDIUM / HIGH / CRITICAL, with top reason | Rule-based, explainable points system |
| 4 | **Adaptive voice warnings** (type, severity, persistence, repetition; cooldowns; no nagging at a red light) | Web Speech API + tones |

Planned next: Phase 5 (trip logging, trip report, history, CSV/JSON export) and Phase 6 (GSAP UI polish, final testing).

**How to use the app:** see the [User Guide](docs/USER_GUIDE.md).

## Tech stack

React + TypeScript + Vite · Tailwind CSS · lucide-react · MediaPipe Tasks Vision · ONNX Runtime Web (YOLO11n) · Geolocation API · Web Speech API · localStorage

## Run locally

```bash
cd app
npm install
npm run dev          # laptop: http://localhost:5173
npm run dev:phone    # phone on the same Wi-Fi: https://<laptop-ip>:5173 (accept the certificate warning once)
```

## Deploy (Vercel)

Import this repository on vercel.com and set **Root Directory = `app`** (framework: Vite, build: `npm run build`, output: `dist`). `app/vercel.json` makes direct links like `/live` work.

## Folder structure

```
app/          React web app (src/core = detection + risk logic, src/pages, src/components)
app/public/models/   MediaPipe face model, YOLO11n ONNX model and their WebAssembly runtimes
baseline/     the original minor project (drowsyfinal.py)
docs/         PLAN.md, progress.md, CLAUDE.md (project guide), VIVA_NOTES.md, USER_GUIDE.md
```

## Notes

- The YOLO model is the official Ultralytics **YOLO11n**, pretrained on COCO, exported once to ONNX (`yolo export model=yolo11n.pt format=onnx imgsz=320`). Ultralytics YOLO is licensed under **AGPL-3.0**.
- The detections are *possible* events from a research prototype — not a certified safety system.
