# Final Project Report — Content
## DRIVER DROWSINESS DETECTION SYSTEM 2.0
### Multimodal Driver Safety Monitoring with Risk Assessment and Adaptive Voice Warnings

> **How to use this file**
> - This is the text content for the final major-project report. It follows the same chapter order as the midterm report, plus the new chapters needed for the final report: Literature Survey (Objective 1) and Experimental Evaluation (Objective 3).
> - It describes the **final system as per the approved plan**, including the parts still being built:
>   - continuous CRITICAL alarm and risk-ring fix
>   - blink rate, head-tilt check, face-not-visible / too-dark alert
>   - Supabase database
>   - test mode and Results page
>   - evaluation
> - **Fill before submission:**
>   - every `__` value (from the real tests / Results page);
>   - the `[Insert Figure …]` places (diagrams and screenshots);
>   - the sentences marked *[write from results]*.
>   Never fill in numbers that were not measured.
> - Speed: only the speed limit and overspeed rule are described; GPS appears only in Future Scope.

---

## FRONT MATTER

### Title Page
A Final Project Report on
**DRIVER DROWSINESS DETECTION SYSTEM 2.0**
Submitted in partial fulfillment of the requirements for the award of the degree of
**BACHELOR OF TECHNOLOGY — Computer Science and Engineering**

Submitted by:
- Navpreet Kaur (2302622)
- Mankaran Saini (2302605)
- Navneet Saini (2302620)

Under the guidance of **Prof. Jaswant Singh Taur**

Department of Computer Science and Engineering, Guru Nanak Dev Engineering College, Ludhiana — (Month Year)

### Certificate *(use the department's format)*
This is to certify that the project report entitled "Driver Drowsiness Detection System 2.0", submitted by Navpreet Kaur (2302622), Mankaran Saini (2302605) and Navneet Saini (2302620) in partial fulfillment of the requirements for the award of the degree of Bachelor of Technology in Computer Science and Engineering, is a record of the students' own work carried out under my supervision.
(Signature of Guide) (Signature of Head of Department)

### Declaration
We hereby declare that the project work entitled "Driver Drowsiness Detection System 2.0" is an authentic record of our own work, carried out under the guidance of Prof. Jaswant Singh Taur. It has not been submitted elsewhere for the award of any degree.
(Signatures, names, roll numbers, date)

### Acknowledgement
We express our sincere gratitude to our project guide, Prof. Jaswant Singh Taur, for his guidance and encouragement throughout this project. We thank the Head of the Department of Computer Science and Engineering and all faculty members of Guru Nanak Dev Engineering College, Ludhiana, for their support. We also thank the volunteers who took part in the evaluation sessions.

### Abstract
Driver fatigue, distraction, mobile-phone use and overspeeding are major causes of road accidents. This project extends our minor project, a webcam-based eye-closure detector, into **Driver Drowsiness Detection System 2.0**: a multimodal driver-safety monitoring system that runs in a web browser on an ordinary smartphone or laptop.

How it works:
- **Face and head:** MediaPipe Face Landmarker tracks 478 facial landmarks. From them the system calculates the Eye Aspect Ratio (EAR), PERCLOS, blink rate, the Mouth Aspect Ratio (MAR) for yawning, and the head pose for driver attention.
- **Phone:** a pretrained YOLO11n object detector, running in the browser through ONNX Runtime Web, detects a mobile phone. Phone use is confirmed only when the phone is visible, the driver is looking away, and this lasts for a set time.
- **Speed:** vehicle speed is compared with a user-set limit.
- **Risk:** an explainable, rule-based risk engine combines all factors into a score from 0 to 100 and four levels: LOW, MEDIUM, HIGH and CRITICAL.
- **Warnings:** adaptive voice warnings depend on the type of problem, its severity and whether it repeats. A continuous loud alarm sounds at CRITICAL risk.
- **Data:** trips are recorded, summarised in reports and stored in a cloud database.

The system was evaluated (Objective 3) with __ participants under four conditions: lighting, eyewear, different drivers, and a passenger in the frame. Results:
- F1 scores: drowsiness __, yawning __, attention __, phone use __.
- Average speed: __ FPS on a laptop and __ FPS on a smartphone.

*[Write one sentence summarising the main finding from the results.]*

**Keywords:** driver drowsiness, EAR, PERCLOS, MAR, head pose, YOLO, multimodal risk assessment, adaptive warnings, MediaPipe, web application.

### Table of Contents *(generate in Word)*
1. Introduction
2. Literature Survey (Objective 1)
3. System Requirements
4. Software Requirement Analysis
5. Software Design
6. Implementation
7. Testing
8. Experimental Evaluation (Objective 3)
9. Results and Output Screens
10. Conclusion, Limitations and Future Scope
11. References
12. Appendices

### List of Figures *(suggested)*
- Fig 5.1 System Architecture
- Fig 5.2 System Flowchart
- Fig 5.3 Use Case Diagram
- Fig 5.4 Data Flow Diagram (Level 0 and Level 1)
- Fig 5.5 Deployment Diagram
- Fig 5.6 Database Schema (ER diagram)
- Fig 5.7 Warning escalation diagram
- Fig 5.8 Trip data flow
- Fig 8.1 Evaluation method
- Fig 8.2 F1 per detector × lighting
- Fig 8.3 F1 per detector × eyewear
- Fig 8.4 Per-participant F1
- Fig 8.5 Detection delay per detector
- Fig 9.1–9.10 Output screens

### List of Tables *(suggested)*
- 2.1 Comparison of detection approaches
- 2.2 Analysis of the selected works
- 2.3 Limitations and how the system addresses them
- 4.1 Modules
- 4.2 Functional requirements
- 4.3 Non-functional requirements
- 5.1 Risk points
- 5.2 Risk levels
- 5.3 Warning messages
- 5.4 Database tables
- 6.1 Key parameters
- 7.x Test cases
- 8.x Evaluation results

---

## CHAPTER 1 — INTRODUCTION

### 1.1 Background
Road accidents cause a large number of injuries and deaths. Human factors are among the most significant contributors: fatigue, drowsiness, distraction, mobile-phone use and excessive speed. A drowsy driver may lose alertness gradually without noticing it. A distracted driver, or one using a phone, takes their eyes off the road for several seconds at a time. Detecting these behaviours early and warning the driver can prevent accidents.

There are three main ways to detect driver fatigue:
- **Vehicle-based** methods (steering pattern, lane keeping)
- **Physiological** methods (EEG, ECG, heart rate)
- **Vision-based** (behavioural) methods that observe the driver's face with a camera

Vision-based methods need no contact with the driver and can use an ordinary camera. That makes them practical and low-cost.

### 1.2 The minor project (starting point)
The minor project was a Python program (OpenCV + MediaPipe Face Mesh) that:
- calculated the Eye Aspect Ratio (EAR) from six landmarks around each eye;
- played a beep when the EAR stayed below a fixed threshold (0.3) for 15 consecutive frames.

It worked, but it had several limitations:
- it watched only the eyes;
- it used one threshold for everyone;
- it counted frames rather than seconds, so its behaviour depended on the device speed;
- it played the same beep for every situation;
- it ran only as a desktop program;
- it kept no record of the trip.

### 1.3 The proposed system
Driver Drowsiness Detection System 2.0 turns this into a **multimodal driver-safety monitoring system** that runs in a **web browser** on a laptop or on a smartphone mounted on the dashboard. It:
1. Detects **drowsiness and fatigue**:
   - eye closure ≥ 1.5 s;
   - PERCLOS, the percentage of time the eyes are closed in the last 60 s;
   - blink rate;
   - yawning (MAR ≥ threshold for ≥ 1.5 s).
2. Monitors **attention**: head pose (left / right / down / up). Looking away for ≥ 2 s is a distraction.
3. Detects **mobile-phone use**: YOLO11n phone detection + looking away + persistence.
4. Checks **speed** against a user-set limit (overspeed).
5. Combines everything in an **explainable risk engine** (score 0–100; LOW / MEDIUM / HIGH / CRITICAL).
6. Gives **adaptive voice warnings**, plus a continuous loud alarm at CRITICAL.
7. Personalises the thresholds with a **3-second calibration** for each driver.
8. Warns when monitoring is not possible (face not visible / camera too dark).
9. Records **trips**: report, safety score, history, export, and a cloud database.
10. Includes a **test mode and Results page** to evaluate the system scientifically (Objective 3).

### 1.4 Problem statement
Single-cue, fixed-threshold drowsiness detectors miss many dangerous behaviours: distraction, phone use and overspeeding. Their behaviour depends on the device, and they give generic, annoying alarms. The goal is a low-cost, portable system that monitors several risk factors together, decides the overall risk in an explainable way, warns the driver appropriately, and is evaluated under realistic varying conditions.

### 1.5 Objectives
1. To analyze existing vision-based driver drowsiness detection approaches and identify their limitations.
2. To develop and implement a multimodal driver monitoring and risk assessment system with adaptive voice-based warnings.
3. To evaluate the developed system under different driving conditions.

### 1.6 Scope
- **In scope:**
  - vision-based monitoring with a front camera;
  - phone detection with a pretrained model;
  - speed compared with a user limit;
  - rule-based risk;
  - voice / tone warnings;
  - trip recording;
  - a cloud database;
  - evaluation with volunteers in safe, controlled conditions (desk setup or parked car).
- **Out of scope:**
  - control of the vehicle;
  - physiological sensors;
  - night-time infrared imaging;
  - training new deep-learning models;
  - testing while actually driving (unsafe).

### 1.7 Organisation of the report
- **Chapter 2:** literature (Objective 1)
- **Chapters 3–6:** requirements, design and implementation (Objective 2)
- **Chapter 7:** testing
- **Chapter 8:** experimental evaluation (Objective 3)
- **Chapter 9:** output screens and results
- **Chapter 10:** conclusions and future scope

---

## CHAPTER 2 — LITERATURE SURVEY (OBJECTIVE 1)

### 2.1 Approaches to driver drowsiness detection

**Table 2.1 — Comparison of approaches**

| Approach | Examples | Main strength | Main weakness |
|---|---|---|---|
| Vision / behavioural (camera) | Eye closure, blinks, PERCLOS, yawning, head pose | No contact with the driver; cheap camera | Sensitive to lighting, head pose, glasses, resolution |
| Physiological (sensors) | EEG, ECG / heart rate, skin response | Direct body signal | Wearable sensors are intrusive and costly |
| Vehicle-based | Steering pattern, lane departure | No camera needed | Depends on road and car; reacts late |

Typical vision cues:
- **EAR** (eye opening)
- **PERCLOS** (percentage of time the eyes are closed)
- **MAR** (mouth opening / yawning)
- **head pose** (where the head points)
- **object detection** (e.g. a phone)

### 2.2 Analysis of selected works

**[P1] Soukupová and Čech, "Real-Time Eye Blink Detection using Facial Landmarks" (CVWW 2016)**
- **Method:**
  - Introduces the Eye Aspect Ratio: EAR = (‖p2−p6‖ + ‖p3−p5‖) / (2‖p1−p4‖). EAR is high when the eye is open and near zero when it is closed.
  - Blinks are detected either by an EAR threshold or by a linear SVM on a 13-frame EAR window.
  - Evaluated on the ZJU and Eyeblink8 datasets.
- **Limitations:**
  - It detects *blinks*, not drowsiness: no long-closure rule, no PERCLOS, no warning.
  - It assumes a fixed blink duration for all subjects.
  - EAR loses reliability with out-of-plane head rotation.
  - Low EAR also occurs with yawning or facial expressions.
  - The frame window is tuned for 30 fps.
  - It fails on very small faces.
  - The datasets are short and not from driving.

**[P2] Lugaresi et al., "MediaPipe: A Framework for Building Perception Pipelines" (arXiv 2019)**
- **Method:** a graph-based framework for real-time perception (calculators, timestamped packets, flow control) on mobile and desktop. It runs heavy detectors on sub-sampled frames and lighter tracking on every frame.
- **Limitations:**
  - It is a framework, not an application: there is no drowsiness logic, decision or warning.
  - Accuracy depends on the models built on top.
  - Browser deployment is not covered in the paper. The later MediaPipe Tasks web library is used in this project.

**[P3] Zhou et al., "MobileYOLO: Real-Time Object Detection Algorithm in Autonomous Driving Scenarios" (Sensors 2022)**
- **Method:** YOLOv4 made lighter (MobileNetV2 backbone, depthwise convolutions, ECA attention), evaluated on KITTI. mAP@50 is 0.907 at 80.3 FPS on desktop GPUs (YOLOv4: 0.933 at 47.6 FPS).
- **Limitations:**
  - It needs large labelled training sets.
  - Speed was measured on desktop GPUs, not phones or browsers.
  - There is a speed–accuracy trade-off.
  - Small or occluded objects remain hard to detect.
  - An object detector alone cannot tell whether a detected phone is actually being used.

**[B] Baseline — our minor project (drowsyfinal.py)**
- One cue only (EAR).
- One fixed threshold (0.3).
- 15 frames instead of seconds.
- The same beep every time.
- Manual LEFT / RIGHT driver choice.
- Desktop only.
- No trip record.

*(Add 5–10 more recent papers here if required by the department: for example YawDD- or NTHU-DDD-based drowsiness work, head-pose distraction detection, phone-use detection, and multimodal driver-monitoring systems. Read and cite only papers you have actually read.)*

### 2.3 Identified limitations and how the proposed system addresses them

**Table 2.3**

| # | Limitation | Seen in | How the proposed system addresses it |
|---|---|---|---|
| 1 | Only one cue (eyes / blinks) | P1, B | Combines eye closure, PERCLOS, blink rate, yawning, head pose, phone use and overspeed in one risk score |
| 2 | Blink detection ≠ drowsiness | P1 | Drowsy = eyes closed continuously ≥ 1.5 s; PERCLOS over 60 s; blinks (≤ 0.5 s) counted separately as blink rate |
| 3 | Frame-count rules depend on FPS | P1, B | All rules in seconds (1.5 s closure, 1.5 s yawn, 2 s distraction, 1.5 s phone use, 3 s overspeed) |
| 4 | One fixed threshold for everyone | P1, B | 3-second personal calibration (EAR limit = 75 % of the driver's normal EAR; MAR limit from normal MAR; neutral head position) |
| 5 | EAR unreliable when the head turns or tilts | P1 | Head pose from MediaPipe's 3D face matrix. Eyes are not judged beyond ±25° yaw or while the head is tilted down; the turn is reported as looking away |
| 6 | Low EAR from yawning / expressions | P1 | Yawning measured separately (MAR); time rules; personal calibration |
| 7 | Detection only, no decision or warning | P1, P2 | Rule-based risk engine (LOW–CRITICAL, context rules, anti-flicker) + adaptive warnings |
| 8 | Fixed, annoying beep | B | A message per problem, priority, cooldown, escalation, red-light rule; continuous alarm only at CRITICAL |
| 9 | Special hardware or desktop setup | P1, B | Ordinary phone / laptop camera in a web browser, no installation |
| 10 | Heavy detectors, GPU-only, large training sets | P3 | Pretrained YOLO11n (no training), ONNX, 320 px input, runs on the device CPU every 250 ms |
| 11 | Detector cannot tell phone *use* | P3 | Rule: phone visible + looking away + ≥ 1.5 s |
| 12 | Several people in view | B | Up to 3 faces; "Driver's seat" setting (Right / Left / Auto) |
| 13 | Monitoring fails silently (dark / no face) | B | "Face not visible / camera too dark" alert |
| 14 | No trip record or feedback | B | Trip log, report, safety score, history, export, cloud database |
| 15 | No systematic evaluation | P1, B | Test mode with scripted cues + Results page (Accuracy, Precision, Recall, F1, delay, FPS) under 4 conditions |
| 16 | Privacy (video sent to a server) | — | All video processing on the device; only numbers are stored |

### 2.4 Summary (answer to Objective 1)
Earlier camera-based systems:
- mostly watched only the eyes;
- used fixed global thresholds and fixed frame windows;
- degraded when the head turned;
- produced only a beep;
- were evaluated on short, non-driving datasets.

Frameworks such as MediaPipe provide perception tools but no decision layer. Lightweight detectors such as MobileYOLO are benchmarked on GPUs and cannot judge phone *use*.

The proposed system addresses these points through:
- multimodal fusion;
- per-driver calibration;
- time-based rules;
- head-pose gating;
- an object + gaze + time rule for phone use;
- an explainable risk engine with adaptive warnings;
- on-device browser inference;
- a built-in evaluation framework.

---

## CHAPTER 3 — SYSTEM REQUIREMENTS

### 3.1 Hardware requirements
- **Processor:** Intel Core i3/i5 or AMD Ryzen 3/5 or better (laptop); a modern Android / iOS smartphone.
- **RAM:** 4 GB minimum, 8 GB recommended.
- **Camera:** a front camera / webcam, 720p or better, positioned so the driver's face is clearly visible.
- **Audio output:** a speaker for voice warnings and the alarm.
- **Display:** a laptop screen or smartphone display.
- **Phone mount** (for in-vehicle use) and a stable internet connection (for saving to the cloud database).

### 3.2 Software requirements
- **OS:** Windows / Linux / macOS for development; Android / iOS for use.
- **Languages:** TypeScript, JavaScript, HTML, CSS.
- **Front end:** React, Vite, Tailwind CSS, React Router, lucide-react icons.
- **Face analysis:** MediaPipe Tasks Vision — Face Landmarker (local model files, WebAssembly / GPU).
- **Phone detection:** pretrained YOLO11n exported to ONNX (input 320 px), run with ONNX Runtime Web (WASM).
- **Voice and sound:** Web Speech API (SpeechSynthesis) and Web Audio API (tones, continuous alarm).
- **Charts and animation:** Recharts; GSAP (user-interface polish only).
- **Database:** Supabase (PostgreSQL, accessed with the supabase-js library), with browser localStorage as the offline fallback.
- **Other browser APIs:** Screen Wake Lock (keep the screen on), Blob downloads (CSV / JSON export).
- **Development tools:** Node.js and npm, Visual Studio Code, HTTPS dev server for phone testing.
- **Browser:** Chrome / Edge / any modern browser with camera, WebAssembly and speech support.

---

## CHAPTER 4 — SOFTWARE REQUIREMENT ANALYSIS

### 4.1 Problem definition
See Section 1.4. The system must continuously monitor several risk factors, combine them into one explainable risk level, warn the driver appropriately, record trips, and support systematic evaluation.

### 4.2 Modules

**Table 4.1**

| # | Module | Main functionality |
|---|---|---|
| 1 | Camera and Face Analysis | Camera access; MediaPipe Face Landmarker; driver-face selection (up to 3 faces, driver's seat setting); "face not visible / too dark" check |
| 2 | Calibration | 3 s personal baseline: EAR, MAR and neutral head position; fallback to default values |
| 3 | Drowsiness and Fatigue | EAR, eye-closure time, drowsy events, PERCLOS, blink rate, MAR, yawns, yawns per 10 min; head-tilt check |
| 4 | Attention and Distraction | Head yaw / pitch / roll, attention state (focused / left / right / down / up / away), distraction events, attention score |
| 5 | Phone Detection | YOLO11n (ONNX) every 250 ms, phone-use rule (phone + looking away + 1.5 s) |
| 6 | Speed Monitoring | Speed vs user-set limit, overspeed events (> limit + 5 km/h for 3 s), distance, average / max speed |
| 7 | Risk Assessment | Severity → points → context rules → score 0–100 → level with hysteresis; top factor |
| 8 | Adaptive Warnings | Message per problem, priority, cooldown, escalation, red-light rule, continuous alarm at CRITICAL, on-screen banner |
| 9 | Live Dashboard | Camera with landmarks, status, risk ring, tiles, warnings |
| 10 | Trip Management and Reporting | Trip logger (1 sample/s + events), report, safety score, history, CSV/JSON export |
| 11 | Data Storage | Supabase tables + localStorage fallback + sync; session files |
| 12 | Evaluation (Test mode and Results) | Participants, conditions, scripted spoken cues, trial matching, metrics, Results page |

### 4.3 Functional requirements

**Table 4.2**

| ID | Requirement |
|---|---|
| FR1 | Access the device camera and detect facial landmarks in real time. |
| FR2 | Select the driver's face when several faces are visible (driver's seat setting). |
| FR3 | Calibrate personal thresholds in 3 s; fall back to default values if calibration fails. |
| FR4 | Detect prolonged eye closure (≥ 1.5 s), compute PERCLOS (60 s) and blink rate. |
| FR5 | Detect yawning (mouth open ≥ 1.5 s) and the yawn rate per 10 min. |
| FR6 | Determine head direction and detect distraction (not focused ≥ 2 s). |
| FR7 | Ignore eye closure while the head is turned (> 25° yaw) or tilted down (> 20° pitch). |
| FR8 | Detect a mobile phone with YOLO11n, and phone use (phone + looking away ≥ 1.5 s). |
| FR9 | Compare speed with the user-set limit and detect overspeed (> limit + 5 km/h for ≥ 3 s). |
| FR10 | Combine all factors into a risk score (0–100) and level (LOW–CRITICAL) with the main reason. |
| FR11 | Give adaptive voice warnings by type, priority, cooldown and escalation. |
| FR12 | Play a continuous loud alarm while the risk is CRITICAL, and stop it when the risk drops. |
| FR13 | Warn when the face is not visible or the camera image is too dark. |
| FR14 | Record trips (samples and events) and generate a trip report with a safety score. |
| FR15 | Show trip history; export trips as CSV / JSON; delete trips. |
| FR16 | Store participants, sessions, trips, events, test trials and results in the database, with an offline fallback. |
| FR17 | Provide a test mode: participant and condition entry, scripted spoken cues with logged cue times. |
| FR18 | Calculate Accuracy, Precision, Recall, F1, FPR, FNR, detection / warning delay, FPS and driver-selection accuracy, and show them on a Results page with CSV export. |
| FR19 | Provide settings: speed limit, driver's seat, voice on/off, keep screen on, demo mode, test warnings. |

### 4.4 Non-functional requirements

**Table 4.3**

| Type | Requirement |
|---|---|
| Performance | Real-time processing (target ≥ 15 FPS on a laptop, ≥ 10 FPS on a phone); YOLO throttled to ~4 Hz; UI updates 10×/s |
| Reliability | Fallbacks for every major part (calibration defaults, CPU / CDN model loading, phone detection off, voice → tone + text, database → local storage) |
| Usability | Mobile-first responsive layout; risk and warning visible without scrolling on a phone; clear, short messages |
| Privacy | Video never leaves the device; only numbers stored; participants identified by codes, not names |
| Portability | Runs in any modern browser on laptops and phones; no installation |
| Maintainability | All thresholds in one configuration file; detectors write into one shared signals object; pure logic modules |
| Explainability | Every risk level shows its contributing factors and points |
| Safety (testing) | All tests in a desk setup or a parked car; never while driving |

---

## CHAPTER 5 — SOFTWARE DESIGN

### 5.1 System architecture
`[Insert Figure 5.1 — System Architecture]`

The system has five layers:
1. **Input:** the camera and the speed input.
2. **Perception:**
   - MediaPipe Face Landmarker + calibration;
   - YOLO11n phone detector.
3. **Detectors:**
   - drowsiness (EAR, PERCLOS, blink rate);
   - yawning (MAR);
   - attention (head pose);
   - phone use;
   - overspeed.
4. **Decision:** the multimodal risk engine.
5. **Output:**
   - adaptive warnings and alarm;
   - live dashboard;
   - trip logger → database;
   - reports and the Results page.

All detectors write their results into **one shared `DriverSignals` object**. The risk engine, the warnings and the logger only *read* from it. This makes the design simple, testable and explainable.

### 5.2 System flowchart
`[Insert Figure 5.2 — Flowchart]`

1. Start → open the app (camera permission) → 3 s calibration → Start Trip.
2. For every camera frame:
   - Face visible? **No** → "face not visible / too dark" alert, counted as looking away. **Yes** → measure EAR, MAR, head pose; YOLO (every 0.25 s); speed.
   - Apply the timed event rules → compute the risk score and level.
   - Act on the level:
     - **CRITICAL** → continuous loud alarm + voice;
     - **HIGH / MEDIUM** → adaptive voice warning;
     - **LOW** → dashboard only.
   - Log the sample and events.
3. Trip ended? **No** → next frame. **Yes** → trip report + save to the database → end.

### 5.3 Use case diagram
`[Insert Figure 5.3]`

- **Actor 1 — Driver:**
  - start/stop monitoring; start/end trip; calibrate / recalibrate;
  - view live status; receive warnings;
  - view trip report and history; export / delete trips;
  - change settings; test warnings.
- **Actor 2 — Evaluator (team member):**
  - add participant; set session conditions; run test mode;
  - view the Results page; export results.
- **System (internal, not separate use cases):** landmark detection, EAR / MAR calculation, YOLO inference, risk calculation, database sync.

### 5.4 Data flow diagram
`[Insert Figure 5.4]`

- **Level 0:**
  - Driver → (camera video, settings, trip commands) → **System** → (warnings, dashboard, reports) → Driver.
  - System ↔ Database (trips, sessions, results).
- **Level 1:**
  - (1) Face analysis → facial signals.
  - (2) Phone detection → phone boxes.
  - (3) Speed monitoring → overspeed.
  - (4) Risk assessment → level + reason.
  - (5) Warning generation → voice / alarm / banner.
  - (6) Trip logging → samples / events.
  - (7) Reporting and evaluation → report / Results.
  - Data stores: D1 Settings (local), D2 Trips, D3 Test sessions / trials / results (Supabase + local fallback).

### 5.5 Deployment diagram
`[Insert Figure 5.5]`

- **Device (laptop or phone):** the browser runs the React app; MediaPipe (WASM / GPU) and ONNX Runtime Web (WASM) run locally; the camera, speaker and screen are used directly.
- **Cloud:** Supabase (PostgreSQL) stores numeric data only.
- **Hosting:** the app is served over HTTPS (required for camera access on phones).
- **Development:** a dev-server endpoint also saves each test session as CSV / JSON files in the project folder (`evaluation/results/`).

### 5.6 Core algorithms

**a) Eye Aspect Ratio (EAR)**
- Formula: EAR = (‖p2 − p6‖ + ‖p3 − p5‖) / (2 ‖p1 − p4‖), averaged over both eyes.
- Landmarks: left eye 362, 385, 387, 263, 373, 380; right eye 33, 160, 158, 133, 153, 144.
- Eye closed when EAR < personal threshold (0.75 × calibrated open-eye EAR; default 0.30).

**b) Prolonged eye closure and PERCLOS**
- Drowsy when the eyes stay closed continuously for ≥ 1.5 s. One long closure counts as one event.
- PERCLOS = % of time the eyes are closed in the last 60 s.
  - Closures ≤ 0.5 s (normal blinks) are not counted.
  - PERCLOS is reported only after 30 s of data.

**c) Blink rate**
- A blink is a closure that lasts ≤ 0.5 s.
- Blink rate = blinks per minute over a sliding window, shown live and logged as an extra fatigue indicator.

**d) Mouth Aspect Ratio (MAR) and yawning**
- Formula: MAR = (‖13−14‖ + ‖81−178‖ + ‖311−402‖) / (3 ‖78−308‖).
- Yawn = MAR > threshold (calibrated: normal MAR + 0.3, minimum 0.4; default 0.6) continuously for ≥ 1.5 s, counted once.
- Yawns per 10 minutes is also tracked.

**e) Head pose and attention**
- Yaw / pitch / roll come from MediaPipe's 4×4 facial transformation matrix, with a landmark-based fallback. They are measured relative to the calibrated neutral position.
- Attention states:
  - no face → away;
  - pitch < −20° → down;
  - |yaw| > 25° → left / right;
  - pitch > 20° → up;
  - otherwise → focused.
- Distraction event = not focused continuously ≥ 2 s.
- Attention score = % of time focused.

**f) Head-tilt and head-turn check (eye gating)**
- The eyes are not judged while |yaw| > 25°: the far eye is hidden, so EAR is unreliable.
- They are also not judged while the head is tilted down (pitch below −20°), because looking down lowers EAR through perspective.
- In both cases the behaviour is reported as looking away / down instead of drowsiness.

**g) Monitoring check (face not visible / too dark)**
- The average brightness of the camera frame is measured. If it stays below a configured threshold, or no face is detected for longer than a configured time, the system shows and speaks "Face not visible / camera too dark".
- This means the system never silently reports "safe" when it cannot actually see the driver.

**h) Phone detection and phone use**
- YOLO11n runs every 250 ms:
  - letterbox to 320×320 → tensor → output [1, 84, 2100];
  - keep class 67 "cell phone" with confidence ≥ 0.25;
  - non-maximum suppression (IoU 0.45).
- A phone counts as visible for 1 s after it was last seen.
- **Possible phone use** = phone visible AND attention ∈ {down, left, right, away} continuously ≥ 1.5 s.

**i) Speed and overspeed**
- Overspeed = speed > limit + 5 km/h continuously ≥ 3 s, counted as one event with its duration.
- Distance and average / maximum speed are also calculated.

**j) Driver selection**
- Up to 3 faces are tracked.
- **Auto** = the largest (closest) face.
- **Right seat / Left seat** = the face furthest to that side, taking the mirrored camera view into account.

### 5.7 Risk engine design
Steps:
1. **Severity** of each factor (0–1).
2. **Points** = max points × severity.
3. **Context rules.**
4. **Score** (cap 100) → **level** with hysteresis.
5. **Explanation** (top factor).

**Table 5.1 — Risk points and severity**

| Factor | Max points | Severity = 1.0 when |
|---|---|---|
| Drowsiness | 60 | eyes closed 2 s, or PERCLOS 30 % |
| Phone use | 50 | phone-use event active (phone only visible = 0.3) |
| Overspeed | 50 | 20 % above limit + 5 km/h (starts at 0.5) |
| Distraction | 40 | looking away 3 s (+0.2 if ≥ 3 distractions in 5 min) |
| Yawning | 20 | 3 yawns in 10 min |

**Context rules:**
- **No double counting:** during phone use, distraction points = 0.
- **Speed context:** stopped (< 5 km/h) → phone and distraction × 0.3; above 60 km/h → × 1.2.
- **Combination rule:** ≥ 2 factors at severity ≥ 0.7 → at least CRITICAL.

**Table 5.2 — Risk levels**

| Level | Score | Action |
|---|---|---|
| LOW | 0–24 | Dashboard only |
| MEDIUM | 25–49 | Voice warning |
| HIGH | 50–74 | Voice warning (urgent tone for drowsiness) |
| CRITICAL | 75–100 | Continuous loud alarm + voice + red banner |

**Hysteresis:**
- A higher level must hold for 1 s before it is shown, and a lower level for 3 s, so the level does not flicker.
- The risk ring always shows a score inside the band of the displayed level, so the number and the level always agree.

**Example scenarios**

| Situation | Score | Level |
|---|---|---|
| Normal driving | 0 | LOW |
| Eyes closed ≥ 2 s | 60 | HIGH |
| Phone use while moving | 50 | HIGH |
| Phone use while stopped | 15 | LOW |
| Looking away 3 s | 40 | MEDIUM |
| Drowsy + overspeed | 85+ | CRITICAL |
| Phone use + overspeed | 75+ | CRITICAL |

### 5.8 Adaptive warning design
**Priority:** CRITICAL > drowsy > phone > distraction > overspeed > mild fatigue. Only the most important active problem is announced.

**Table 5.3 — Warning messages**

| Type | Normal message | Escalated message (repeat within 5 min) |
|---|---|---|
| Critical | "High risk detected. Please slow down and stay alert." | "Danger. High risk again. Slow down and stop safely as soon as possible." |
| Drowsy | "Warning. You appear drowsy." | "Warning again. You appear drowsy. Please take a break." |
| Phone | "Please avoid using your phone while driving." | "Put the phone away now. Keep your hands and eyes on driving." |
| Distraction | "Please keep your eyes on the road." | "Eyes on the road. You keep looking away." |
| Overspeed | "You are exceeding the speed limit." | "Slow down. You are still over the speed limit." |
| Mild fatigue | "Please stay alert." | "You seem tired. Consider taking a short break." |

**Rules:**
- **Cooldown:** the same type is not repeated within 20 s (critical: 8 s). A new episode of the same problem is always announced.
- **Escalation:** a repeat within 5 minutes uses the stronger wording + a tone.
- **Red-light rule:** distraction and phone warnings are not spoken while stopped (< 5 km/h).
- **Continuous CRITICAL alarm:**
  - While the displayed level is CRITICAL, a loud repeating alarm plays: alternating ~1400 / 1000 Hz square-wave beeps, ~250 ms on / ~150 ms off.
  - It plays even if voice warnings are turned off.
  - It stops when the level drops below CRITICAL or the monitoring page is closed.
  - Reason: in a critical situation, spoken messages alone may not be noticed.
- **Fallback:** if speech is unavailable or off → tone + on-screen banner text.

`[Insert Figure 5.7 — Warning escalation: SILENT → VISUAL (LOW) → VOICE (MEDIUM/HIGH) → ESCALATED VOICE (repeat) → CONTINUOUS ALARM (CRITICAL)]`

### 5.9 Database design (Supabase / PostgreSQL)

**Table 5.4**

| Table | Main columns | Purpose |
|---|---|---|
| participants | id, code (e.g. P01), glasses, beard, head_covering, notes | Volunteers (no real names) |
| sessions | id, participant_id, device, lighting, lux, eyewear, passenger, created_at | One test / driving session and its conditions |
| trips | id, session_id, started_at, ended_at, totals (JSON), summary (JSON) | Trip statistics |
| trip_events | id, trip_id, type, start, end, duration, speed, max_risk, message | Eye closure, yawn, distraction, phone use, overspeed, drowsiness, warnings |
| test_trials | id, session_id, trial, detector, expected, detected, cue_t, event_t, delay_s | One scripted cue and its outcome |
| test_results | id, session_id / condition, detector, tp, fp, fn, tn, accuracy, precision, recall, f1, mean_delay | Calculated metrics |

**Storage rules:**
- Row Level Security is on.
- No video or images are stored.
- localStorage is the offline fallback; unsynced records are uploaded when the device is back online.
- Each test session is also saved as files (session.json, trials.csv, events.csv, samples.csv, results.csv).

`[Insert Figure 5.6 — ER diagram: participants 1–N sessions 1–N trips 1–N trip_events; sessions 1–N test_trials; sessions 1–N test_results]`

### 5.10 Trip data flow and safety score
`[Insert Figure 5.8 — Trip data flow]`

- The logger records one sample per second plus exact-time events.
- `tripStats` computes:
  - duration, distance, average / max speed;
  - event counts;
  - attention score;
  - time at each risk level;
  - average risk;
  - the most significant risk factor (largest accumulated points × time).

**Safety score** = 100 − average risk − event penalties, clamped to 0–100. Penalties per event:

| Event | Penalty |
|---|---|
| Eye closure | 8 |
| Phone use | 8 |
| Drowsiness episode | 6 |
| Overspeed | 5 |
| Distraction | 4 |
| Yawn | 2 |

---

## CHAPTER 6 — IMPLEMENTATION

### 6.1 Technology choices
| Technology | Purpose | Reason |
|---|---|---|
| React + TypeScript + Vite | User interface | Component-based, typed, fast development and build |
| Tailwind CSS | Styling | Responsive, mobile-first design |
| MediaPipe Face Landmarker | 478 landmarks + head matrix | Real-time in the browser; offline model files |
| YOLO11n → ONNX + ONNX Runtime Web | Phone detection | Pretrained (no training), small (~10 MB), runs on CPU in the browser |
| Web Speech + Web Audio API | Voice warnings, tones, alarm | Built into browsers, no extra library |
| Supabase | Cloud database | PostgreSQL with a JS library, no separate backend server, table viewer and CSV export |
| Recharts | Report and Results charts | Simple React charts |
| GSAP | UI animations | Polish only; respects "reduce motion" |

### 6.2 Project structure
```
baseline/drowsyfinal.py        minor project (unchanged)
app/
  public/models/               face_landmarker.task, MediaPipe wasm, yolo11n.onnx, ORT wasm
  src/core/                    pure logic (no React):
     config.ts signals.ts settings.ts camera.ts faceTracker.ts overlay.ts
     ear.ts mar.ts headPose.ts attention.ts calibration.ts
     phoneDetector.ts phoneEvent.ts speed.ts riskEngine.ts warnings.ts beep.ts
     logger.ts trip.ts tripStats.ts tripStore.ts format.ts wakeLock.ts
     db.ts            (Supabase access + offline sync)
     testMode.ts      (participants, conditions, scripted cues, cue logging)
     testMetrics.ts   (trial matching, TP/FP/FN/TN, metrics)
  src/pages/                   Home, LiveMonitor, TripReport, History, Settings, TestResults
  src/components/              CameraView, MetricTile, StatusChip, RiskRing, AlertBanner, TripCharts, NavBar
  src/animations/motion.ts
  vite.config.ts               (+ dev endpoint that saves session logs to evaluation/results/)
evaluation/results/            saved test-session files (CSV / JSON)
docs/                          plan, progress, architecture, user guide, viva notes
```

### 6.3 Per-frame processing loop (summary)
1. Face detection (driver's face).
2. EAR, MAR, head pose.
3. Calibration (first 3 s).
4. Detectors with personal thresholds and eye gating.
5. YOLO every 250 ms.
6. Phone-use rule.
7. Speed / overspeed.
8. Write `DriverSignals`.
9. Risk engine.
10. Warnings / alarm.
11. Trip logging (+ test-mode cue logging).
12. UI refresh 10×/s.

### 6.4 Key parameters (config.ts)

**Table 6.1**

| Parameter | Value | Meaning |
|---|---|---|
| EAR_THRESHOLD | 0.30 | Default eye-closed limit (before calibration) |
| CALIBRATED_EAR_RATIO | 0.75 | Personal EAR limit = 75 % of normal EAR |
| CLOSURE_SECONDS | 1.5 | Eyes closed this long = drowsy |
| BLINK_MAX_SECONDS | 0.5 | Closures up to this long = blinks |
| PERCLOS_WINDOW_SECONDS | 60 | PERCLOS window |
| MAR_THRESHOLD | 0.6 | Default yawn limit |
| YAWN_SECONDS | 1.5 | Mouth open this long = yawn |
| CALIBRATION_SECONDS | 3 | Calibration time |
| YAW_LIMIT_DEG / PITCH_DOWN_LIMIT_DEG | 25 / 20 | Head-direction limits |
| DISTRACTION_SECONDS | 2 | Looking away this long = distraction |
| PHONE_CONFIDENCE | 0.25 | Minimum YOLO confidence |
| PHONE_DETECT_INTERVAL_MS | 250 | YOLO about 4 times per second |
| PHONE_USE_SECONDS | 1.5 | Phone + looking away this long = phone use |
| OVERSPEED_TOLERANCE_KMH / OVERSPEED_SECONDS | 5 / 3 | Overspeed rule |
| RISK_MEDIUM / HIGH / CRITICAL_FROM | 25 / 50 / 75 | Level limits |
| RISK_RAISE / LOWER_HOLD_SECONDS | 1 / 3 | Hysteresis |
| WARNING_COOLDOWN_SECONDS / CRITICAL | 20 / 8 | Cooldowns |
| ESCALATION_WINDOW_MINUTES | 5 | Escalation window |
| LOG_INTERVAL_MS | 1000 | 1 trip sample per second |
| MAX_FACES | 3 | Faces tracked |
| CRITICAL_ALARM_ON_MS / OFF_MS / VOLUME | ~250 / ~150 / ~0.6 | Continuous alarm pattern *(final values from implementation)* |
| DARK_BRIGHTNESS_LIMIT / FACE_LOST_ALERT_SECONDS | __ / __ | Monitoring check *(final values from implementation)* |

### 6.5 Enhancements in the final version
1. **Continuous loud alarm at CRITICAL:** replaces two short beeps that were not noticeable enough.
2. **Risk ring consistency:** the displayed score stays inside the shown level's band (the logged score stays exact).
3. **"Face not visible / camera too dark" alert:** monitoring never fails silently.
4. **Head-tilt check:** no false drowsiness when the driver looks down.
5. **Blink rate:** an additional fatigue indicator.
6. **Supabase database:** data from all devices and participants in one place.
7. **Test mode + Results page:** built-in, repeatable evaluation (Objective 3).

---

## CHAPTER 7 — TESTING

### 7.1 Testing techniques
- **Unit testing:** pure logic modules tested with scripted input signals at 30 FPS and 10 FPS (EAR, MAR, PERCLOS, head pose, attention, phone rule, speed, risk engine, warnings, logger, trip stats, storage, metrics).
- **Integration testing:** module interactions, e.g. phone + attention → phone use; signals → risk → warnings → logger; test mode → metrics → database.
- **System testing:** the complete workflow from opening the app to trip report, history, export and Results page.
- **Performance testing:** FPS, frame processing time, YOLO time, warning delay, long sessions.
- **Usability and compatibility testing:** laptop (Chrome / Edge) and Android phone; layout, audio, permissions.
- **Evaluation testing (Objective 3):** Chapter 8.

### 7.2 Test cases
*(Fill the "Result" column with Pass / Fail after running each test.)*

**A. Camera, face and calibration**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC01 | Camera access | Open Live, allow the camera | Mirrored live video, FPS shown | |
| TC02 | Camera denied | Deny permission | Clear message + "Try again" button | |
| TC03 | Face landmarks | Face in view | Landmark points drawn, "face detected" | |
| TC04 | Calibration success | Look at the road for 3 s | "Calibrated" + personal EAR / MAR limits | |
| TC05 | Calibration failure | No face / eyes closed during calibration | "Failed", default thresholds used | |
| TC06 | Recalibrate | Press Recalibrate | A new 3 s calibration runs | |
| TC07 | Driver's seat | Two faces, seat = Right | The right-side (on-screen) face is tracked | |
| TC08 | Face not visible | Leave the camera view > set time | "Face not visible" alert shown and spoken | |
| TC09 | Camera too dark | Cover the camera / dark room | "Camera too dark" alert | |

**B. Drowsiness and fatigue**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC10 | Normal blinking | Blink normally for 30 s | No drowsy event; blink rate updates | |
| TC11 | Short closure | Close the eyes for 1 s | "Eyes closed", no drowsy event | |
| TC12 | Prolonged closure | Close the eyes for 3 s | DROWSY!, 1 event, drowsy warning | |
| TC13 | FPS independence | Same closure at 30 and 10 FPS (simulated) | Same result | |
| TC14 | PERCLOS | Eyes closed 15 s within 60 s | PERCLOS ≈ 25 % | |
| TC15 | Yawn | Mouth wide open 2 s | YAWNING, yawn count +1 | |
| TC16 | Talking | Talk for 15 s | No yawn | |
| TC17 | Head down, eyes open | Look down at the lap 3 s | Looking down / distraction, **not** drowsy | |
| TC18 | Head turned | Turn the head > 25° | Eyes not judged; looking left / right | |

**C. Attention**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC19 | Short glance | Look at the mirror < 1.5 s | No distraction event | |
| TC20 | Look left / right | 4 s each | DISTRACTED!, event +1 each | |
| TC21 | Look down / up | 4 s | Down / up state, event | |
| TC22 | Direction sign | Turn to your right | Shows "Right" | |
| TC23 | Attention score | Look away 20 % of the time | Score ≈ 80 % | |

**D. Phone**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC24 | Phone visible | Hold the phone in view, look at the road | Box + "visible", **no** phone-use event | |
| TC25 | Phone use | Phone in hand + look down 3 s | PHONE!, phone-use event, warning | |
| TC26 | Phone at ear | Phone at the ear + head turned | Phone-use event | |
| TC27 | Detector unavailable | Model fails to load | "Phone detection off"; rest works | |

**E. Speed**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC28 | Below limit | Speed < limit | No overspeed | |
| TC29 | Within tolerance | Limit + 4 km/h | No overspeed | |
| TC30 | Overspeed | Limit + 20 km/h for 5 s | OVERSPEED!, 1 event, warning | |
| TC31 | Speed limit setting | Change the limit to 80 | New limit used and saved | |

**F. Risk engine**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC32 | Normal | No problem | LOW, score 0 | |
| TC33 | Single hazard | Eyes closed ≥ 2 s | HIGH (60) | |
| TC34 | Stopped context | Phone use at 0 km/h | LOW (15), no phone warning | |
| TC35 | No double count | Phone use + looking down | Distraction points 0 | |
| TC36 | Combination | Drowsy + overspeed | CRITICAL | |
| TC37 | Hysteresis | Short spike < 1 s | Level does not change | |
| TC38 | Ring consistency | Risk shown HIGH, then score drops | Ring / number stay in the HIGH band (50–74) until the level changes | |

**G. Warnings**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC39 | Correct message | Each problem type | Matching message (Table 5.3) | |
| TC40 | Priority | Phone + overspeed together | Phone message first | |
| TC41 | Cooldown | Same problem held 30 s | Not repeated within 20 s | |
| TC42 | Escalation | Same problem again within 5 min | Stronger wording + tone | |
| TC43 | CRITICAL alarm starts | Reach CRITICAL | Continuous loud alarm starts | |
| TC44 | CRITICAL alarm stops | Risk falls below CRITICAL | Alarm stops after the hold time | |
| TC45 | Alarm on page exit | Leave the Live page during CRITICAL | Alarm stops | |
| TC46 | Voice off | Voice disabled in Settings | Tone + banner only; alarm still plays at CRITICAL | |

**H. Trips, history and data**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC47 | Start trip | Press Start Trip | Counters reset, calibration, timer | |
| TC48 | End trip | Press End Trip | Report opens; counts match the actions | |
| TC49 | Safety score | Known events | Score = 100 − average risk − penalties | |
| TC50 | History | Refresh the page | Trip listed; opens the same report | |
| TC51 | Export | CSV / JSON buttons | Files download; CSV opens in Excel | |
| TC52 | Delete | Delete a trip / delete all | Removed after confirmation | |
| TC53 | Database save | End a trip online | Rows appear in Supabase | |
| TC54 | Offline fallback | End a trip offline, then reconnect | Saved locally, uploaded later | |
| TC55 | Multi-device | Session on phone, open Results on laptop | Same data visible | |

**I. Test mode and Results page**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC56 | Participant / conditions | Add P01, set low light + glasses | Saved with the session | |
| TC57 | Scripted cues | Start the test script | Cues spoken, cue times logged | |
| TC58 | Trial matching | Known hand-made trials | Correct TP / FP / FN / TN | |
| TC59 | Metrics | Known counts | Correct Accuracy / Precision / Recall / F1 | |
| TC60 | Filters | Filter by lighting / participant | Tables update | |
| TC61 | Results export | Download CSV | CSV with all metric columns; also saved in `evaluation/results/` | |

**J. Performance and compatibility**

| ID | Test case | Input / steps | Expected result | Result |
|---|---|---|---|---|
| TC62 | Laptop FPS | 2 min of monitoring | Average FPS __ (target ≥ 15) | |
| TC63 | Phone FPS | 2 min of monitoring | Average FPS __ (target ≥ 10) | |
| TC64 | Long session | 30–45 min | No crash; FPS stable; storage OK | |
| TC65 | Phone layout | Phone screen | Risk + warning visible without scrolling | |
| TC66 | Keep screen on | Trip on the phone | Screen does not turn off | |
| TC67 | Browsers | Chrome, Edge, Android Chrome | All features work | |

---

## CHAPTER 8 — EXPERIMENTAL EVALUATION (OBJECTIVE 3)

### 8.1 Aim
To evaluate the accuracy, timing and real-time performance of the developed system under different conditions.

### 8.2 Safety and ethics
- **No experiments were done while driving.** All sessions took place at a desk "driving" setup (camera at dashboard height) or in a parked car with the engine off.
- Speed situations were produced with the system's speed input.
- Participants gave informed consent.
- No video or images were stored; participants are identified only by codes (P01, P02, …).

### 8.3 Participants and setup
- **Participants:** __ volunteers (__ wearing glasses; describe the variety: beard, head covering, etc.).
- **Devices:** laptop (__ model, CPU __, RAM __, browser __) and Android phone (__ model).
- **Camera position:** in front of the driver at dashboard height, 50–80 cm away.
- **Lighting:** measured with a phone lux-meter app — normal __ lux, low __ lux, bright __ lux.

### 8.4 Test conditions
Only one condition is varied at a time; the others stay at normal.

| # | Condition | Levels | What it shows |
|---|---|---|---|
| C1 | Lighting | Normal, Low, Bright / backlit | Robustness to light |
| C2 | Eyewear | None, Clear glasses, Sunglasses | Whether eye detection still works |
| C3 | Different drivers | __ participants | Works for different people; value of calibration |
| C4 | Passenger in frame | Driver alone, Passenger visible | Whether the correct driver is tracked |

**Session matrix per participant:**
- normal
- low light
- bright light
- glasses (if owned)
- sunglasses
- passenger visible

That is about 6 sessions of ~8 minutes each.

### 8.5 Test protocol (scripted trials)
In test mode the system speaks each cue and logs the cue time automatically.

| Trial | Expected outcome | Detector |
|---|---|---|
| Normal blinking 20 s | No event (negative) | Drowsiness |
| Eyes closed 1 s | No drowsy event (negative) | Drowsiness |
| Eyes closed 3 s, 5 s | Drowsy (positive) | Drowsiness |
| Yawn ×3 | Yawn (positive) | Yawning |
| Talk / laugh 15 s | No yawn (negative) | Yawning |
| Short glance < 1.5 s | No distraction (negative) | Attention |
| Look left / right / down 4 s | Distraction (positive) | Attention |
| Phone on the mount | No phone use (negative) | Phone |
| Phone in hand looking down 4 s; phone at the ear | Phone use (positive) | Phone |
| Speed above limit 5 s / below limit | Overspeed yes / no | Overspeed |
| Combined: eyes closed + overspeed; phone + looking away | Expected risk level (HIGH / CRITICAL) | Risk engine |

### 8.6 Ground truth and metrics
- Each cue is a **trial** with an expected outcome (positive or negative). A trial is matched with the detected events inside the cue window + tolerance:

| Expected | Detected | Outcome |
|---|---|---|
| Yes | Yes | **TP** |
| Yes | No | **FN** |
| No | Yes | **FP** |
| No | No | **TN** |

- **Formulas:**
  - Accuracy = (TP + TN) / (TP + TN + FP + FN)
  - Precision = TP / (TP + FP)
  - Recall = TP / (TP + FN)
  - F1 = 2 · Precision · Recall / (Precision + Recall)
  - False-positive rate = FP / (FP + TN)
  - False-negative rate = FN / (FN + TP)
- **Delays:**
  - Detection delay = event start time − cue time.
  - Warning delay = time the voice / alarm starts − event time.
- **Real-time performance:** FPS, frame processing time (ms), YOLO time (ms).
- **Driver-selection accuracy** (passenger sessions): % of frames in which the tracked face was the driver.
- **Risk correctness:** expected vs displayed risk level in the combined trials (4×4 confusion table).
- All values are calculated automatically by the Results page and stored in the database / CSV.

`[Insert Figure 8.1 — Evaluation method]`

### 8.7 Results *(fill from the Results page)*

**Table 8.1 — Overall detection performance (all sessions)**

| Detector | TP | FP | FN | TN | Accuracy | Precision | Recall | F1 | Mean delay (s) |
|---|---|---|---|---|---|---|---|---|---|
| Drowsiness | __ | __ | __ | __ | __ | __ | __ | __ | __ |
| Yawning | __ | __ | __ | __ | __ | __ | __ | __ | __ |
| Attention | __ | __ | __ | __ | __ | __ | __ | __ | __ |
| Phone use | __ | __ | __ | __ | __ | __ | __ | __ | __ |
| Overspeed | __ | __ | __ | __ | __ | __ | __ | __ | __ |

**Table 8.2 — F1 by lighting (C1)**

| Detector | Normal | Low | Bright |
|---|---|---|---|
| Drowsiness | __ | __ | __ |
| Yawning | __ | __ | __ |
| Attention | __ | __ | __ |
| Phone use | __ | __ | __ |

**Table 8.3 — F1 by eyewear (C2)**

| Detector | None | Glasses | Sunglasses |
|---|---|---|---|
| Drowsiness | __ | __ | __ |
| Yawning | __ | __ | __ |
| Attention | __ | __ | __ |
| Phone use | __ | __ | __ |

**Table 8.4 — Per participant (C3)**

| Participant | Glasses | Drowsiness F1 | Yawn F1 | Attention F1 | Phone F1 |
|---|---|---|---|---|---|
| P01 | __ | __ | __ | __ | __ |
| … | | | | | |
| Mean ± SD | | __ ± __ | __ ± __ | __ ± __ | __ ± __ |

**Table 8.5 — Passenger in frame (C4)**

| Setting | Driver-selection accuracy | Drowsiness F1 | Attention F1 |
|---|---|---|---|
| Driver alone | __ | __ | __ |
| Passenger visible | __ | __ | __ |

**Table 8.6 — Real-time performance**

| Device | Avg FPS | Frame time (ms) | YOLO time (ms) | Warning delay (s) |
|---|---|---|---|---|
| Laptop | __ | __ | __ | __ |
| Phone | __ | __ | __ | __ |

**Table 8.7 — Risk-level correctness (combined trials)**

| Expected \ Shown | LOW | MEDIUM | HIGH | CRITICAL |
|---|---|---|---|---|
| LOW | __ | __ | __ | __ |
| MEDIUM | __ | __ | __ | __ |
| HIGH | __ | __ | __ | __ |
| CRITICAL | __ | __ | __ | __ |

**Table 8.8 — Warnings per scenario**

| Scenario | Warnings given | Correct message | CRITICAL alarm played |
|---|---|---|---|
| __ | __ | __ | __ |

### 8.8 Discussion *(write from the results)*
Points to discuss:
- Which detector performed best and worst, and why (e.g. eye detection with sunglasses, phone detection in low light).
- Effect of lighting and eyewear on each detector.
- Variation between participants, and the value of personal calibration.
- Whether a passenger affected driver tracking.
- Real-time performance: laptop vs phone.
- False alarms (talking vs yawning, short glances).
- Whether the risk levels and warnings matched the expected situations.
- Threats to validity:
  - acted (simulated) drowsiness is not the same as real fatigue;
  - small number of participants;
  - desk / parked-car setting.

---

## CHAPTER 9 — RESULTS AND OUTPUT SCREENS

### 9.1 Summary of the developed system
- Real-time, browser-based monitoring on laptops and smartphones, with no installation; video stays on the device.
- Detects:
  - eye closure, PERCLOS and blink rate;
  - yawning;
  - head direction and distraction;
  - possible phone use;
  - overspeed;
  - face-not-visible / too-dark situations.
- Explainable risk levels, shown with their main reason and per-factor points.
- Adaptive voice warnings with priority, cooldown, escalation and a red-light rule; continuous alarm at CRITICAL.
- Trip reports with a safety score, attention score, charts and event timeline; history; CSV / JSON export; cloud database.
- A built-in evaluation framework (test mode + Results page).

### 9.2 Output screens *(insert screenshots with one-line captions)*
1. Home screen
2. Live Monitoring — normal (LOW)
3. Live Monitoring — drowsiness warning
4. Live Monitoring — phone use detected (phone box + PHONE!)
5. Live Monitoring — CRITICAL with continuous alarm and red banner
6. Face not visible / camera too dark alert
7. Trip Report (safety score, charts, timeline)
8. Trip History
9. Settings (speed limit, driver's seat, voice, keep screen on, data)
10. Test mode (participant, conditions, cues)
11. Results page (metrics tables and charts)
12. Phone view of the Live screen

---

## CHAPTER 10 — CONCLUSION, LIMITATIONS AND FUTURE SCOPE

### 10.1 Conclusion
**Objective 1:**
- The literature analysis showed that existing vision-based approaches rely on single cues, fixed thresholds, frame-based timing and simple alarms.
- Frameworks and lightweight detectors provide perception components but no decision layer.

**Objective 2:**
- The developed Driver Drowsiness Detection System 2.0 addresses these limitations. It combines several cues with personal calibration and time-based rules in an explainable risk engine.
- It gives adaptive voice warnings with a continuous alarm at critical risk, and runs on ordinary phones and laptops in the browser.

**Objective 3:**
- The evaluation with __ participants under different lighting, eyewear, driver and passenger conditions showed *[write from results: overall F1 range, strongest / weakest detector, effect of conditions, FPS]*.

### 10.2 Limitations
- Drowsiness in the evaluation was acted, not real fatigue.
- A small number of participants in controlled (desk / parked-car) settings.
- No infrared camera, so performance drops in very dark conditions.
- Head direction is used instead of true eye-gaze tracking.
- Thresholds and risk points were chosen by reasoning and tuned by testing, not learned from data.
- The pretrained YOLO at 320 px can miss far, tilted or dark phones.

### 10.3 Future scope
- **GPS-based speed:** live vehicle speed from the phone's GPS.
- **Night driving:** an infrared (IR) camera.
- **Better phone detection:** fine-tune YOLO on in-car images.
- **Larger study:** more participants, a driving simulator, real fatigue (e.g. after long sessions).
- **Data-driven risk model:** learn weights from collected data and compare with the rule-based engine.
- **Local languages:** Hindi and Punjabi voice warnings.
- **Fleet dashboard:** for transport companies, with driver consent.

---

## REFERENCES
*(Check every detail against the original source before submission; add any further papers you actually cite.)*

1. T. Soukupová and J. Čech, "Real-Time Eye Blink Detection using Facial Landmarks," in *Proc. 21st Computer Vision Winter Workshop (CVWW)*, Rimske Toplice, Slovenia, 2016.
2. C. Lugaresi et al., "MediaPipe: A Framework for Building Perception Pipelines," arXiv:1906.08172, 2019.
3. Y. Zhou, S. Wen, D. Wang, J. Meng, J. Mu and R. Irampaye, "MobileYOLO: Real-Time Object Detection Algorithm in Autonomous Driving Scenarios," *Sensors*, 2022.
4. J. Redmon, S. Divvala, R. Girshick and A. Farhadi, "You Only Look Once: Unified, Real-Time Object Detection," in *Proc. IEEE CVPR*, 2016, pp. 779–788.
5. J. Kuo, S. Koppel, J. L. Charlton and C. Rudin-Brown, "Computer vision and driver distraction: Developing a behaviour-flagging protocol for naturalistic driving data," *Accident Analysis & Prevention*, vol. 72, pp. 177–183, 2014.
6. Y. Liang, M. L. Reyes and J. D. Lee, "Real-time detection of driver cognitive distraction using support vector machines," *IEEE Trans. Intelligent Transportation Systems*, vol. 8, no. 2, pp. 340–350, 2007.
7. Q. Cheng et al., "Assessment of Driver Mental Fatigue Using Facial Landmarks," *IEEE Access*, 2019.
8. Q. Wu, N. Li, L. Zhang and F. R. Yu, "Driver Drowsiness Detection Based on Joint Human Face and Facial Landmark Localization With Cheap Operations," *IEEE Trans. Intelligent Transportation Systems*, vol. 25, no. 12, pp. 19633–19645, 2024.
9. Google, "MediaPipe Face Landmarker" (official documentation), ai.google.dev/edge/mediapipe.
10. Ultralytics, "YOLO11" (official documentation), docs.ultralytics.com.
11. Microsoft, "ONNX Runtime Web" (official documentation), onnxruntime.ai.
12. Supabase, "Supabase Documentation," supabase.com/docs.
13. MDN Web Docs, "Web Speech API" and "Web Audio API," developer.mozilla.org.

---

## APPENDICES

### Appendix A — Development phases
| Phase | Work | Status |
|---|---|---|
| 0 | Planning and documentation | Done |
| 1 | Web app, camera, EAR (minor-project logic), time-based closure, PERCLOS | Done |
| 2 | MAR / yawning, head pose / attention, calibration | Done |
| 3 | YOLO phone detection, speed / overspeed | Done |
| 4 | Risk engine, adaptive voice warnings | Done |
| 5 | Trip logging, report, history, export | Done |
| 6 | UI polish, testing, documentation | Done |
| 7 | Fixes: continuous CRITICAL alarm, risk-ring consistency | *(update when done)* |
| 8 | Supabase database + session log files | *(update)* |
| 9 | Test mode + Results page | *(update)* |
| 10 | Pilot test; enhancements (dark / no-face alert, head-tilt check, blink rate) | *(update)* |
| 11 | Full evaluation (all participants × conditions) | *(update)* |
| 12 | Results analysis, report, poster | *(update)* |

### Appendix B — Participant consent form (template)
> I agree to take part in the evaluation of "Driver Drowsiness Detection System 2.0". I understand that:
> - the tests take place at a desk or in a parked car, never while driving;
> - I will act out behaviours such as closing my eyes, yawning and looking away;
> - no video or images of me are stored; only numbers and a participant code;
> - I can stop at any time.
>
> Name: ____  Signature: ____  Date: ____  Participant code: ____

### Appendix C — Session record sheet (template)
| Field | Value |
|---|---|
| Participant code | |
| Date / time | |
| Device | |
| Lighting (lux) | |
| Eyewear | |
| Passenger in frame | |
| Notes (problems, interruptions) | |

### Appendix D — Glossary
| Term | Meaning |
|---|---|
| EAR | Eye Aspect Ratio: how open the eye is |
| PERCLOS | Percentage of time the eyes are closed in a time window |
| MAR | Mouth Aspect Ratio: how open the mouth is |
| Yaw / Pitch / Roll | Head turn left-right / nod up-down / tilt sideways |
| YOLO | "You Only Look Once", a real-time object detector |
| ONNX | Open Neural Network Exchange, a portable model format |
| TP / FP / FN / TN | True positive / false positive / false negative / true negative |
| F1 score | Harmonic mean of precision and recall |
| Hysteresis | Holding a level for a short time before changing it, to avoid flicker |
| FPS | Frames processed per second |
