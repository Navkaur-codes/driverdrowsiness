# Poster Content — Driver Drowsiness Detection System 2.0

New content for the existing Canva poster, in the same layout as the minor-project poster:
**Header → Title → Abstract | Objectives → Methodology (2 figures) → Results | Conclusions → Future Scope → Footer**

This file describes the **final system as per the approved plan**, including the features still being built:
- continuous CRITICAL alarm
- risk-ring fix
- blink rate
- "face not visible / too dark" alert
- head-tilt check
- Supabase database
- test mode
- Results page

Every section has two versions:
- **A3** (297 × 420 mm): fuller text.
- **A4** (210 × 297 mm): shorter text that still fits at a readable size.

> **The only thing to fill later:** the `__` values in **Results** and one sentence in **Conclusions**. They must come from the real Objective 3 tests (the app's Results page will calculate them).

---

## 0. Images (folder `images/`)

| Slot on the poster | A3 poster | A4 poster |
|---|---|---|
| Methodology — left | `fig1_architecture_a3.png` | `fig1_architecture_a4.png` |
| Methodology — right | `fig2_flowchart_a3.png` | `fig2_flowchart_a4.png` |
| Results (full width under the table) | `fig3_evaluation_a3.png` | `fig3_evaluation_a4.png` |

- PNGs are 3200 px wide (about 300 dpi even at full A3 width). `.svg` versions are included too; Canva accepts SVG and it never blurs, so prefer it.
- The **A4** figures have fewer words and bigger text. If a figure still looks small on A4, stack Fig. 1 and Fig. 2 vertically (each full width).

**Captions:**
- Fig. 1: *System architecture — camera and speed inputs, detectors, multimodal risk engine and outputs.*
- Fig. 2: *Working flowchart of one monitoring trip (repeats for every camera frame).*
- Fig. 3: *Evaluation method used for Objective 3.*

---

## 1. Header (keep as it is)
Keep the college logos and the header lines exactly as in the current poster.

## 2. Title
**DRIVER DROWSINESS DETECTION SYSTEM 2.0**
Subtitle: *Multimodal Driver Safety Monitoring with Risk Assessment and Adaptive Voice Warnings*

---

## 3. Abstract

**A3 (~105 words)**
> Driver Drowsiness Detection System 2.0 extends our webcam-based drowsiness detector into a multimodal driver-safety system that runs in a web browser on a phone or laptop. MediaPipe Face Landmarker measures eye closure (EAR, PERCLOS, blink rate), yawning (MAR) and head direction, and a pretrained YOLO11n model detects mobile-phone use. Vehicle speed is checked against a user-set limit. An explainable, rule-based risk engine combines these signals into LOW, MEDIUM, HIGH or CRITICAL risk and gives adaptive voice warnings, with a continuous loud alarm at critical risk. Trips and test results are stored in a cloud database, and the system is evaluated under different lighting, eyewear, driver and passenger conditions.

**A4 (~60 words)**
> A browser-based system for phones and laptops that detects drowsiness (eye closure, PERCLOS, blink rate, yawning), distraction (head direction), mobile-phone use (YOLO11n) and overspeeding. An explainable risk engine gives four risk levels with adaptive voice warnings and a loud alarm at critical risk. The system is evaluated under different lighting, eyewear, driver and passenger conditions.

---

## 4. Objectives (A3 and A4 — official)
1. To analyze existing vision-based driver drowsiness detection approaches and identify their limitations.
2. To develop and implement a multimodal driver monitoring and risk assessment system with adaptive voice-based warnings.
3. To evaluate the developed system under different driving conditions.

---

## 5. Methodology
Place **Fig. 1** (left) and **Fig. 2** (right); add the bullets below them.

**A3**
- **Personal calibration (3 s):** the driver's normal eye opening, mouth and head position give personal thresholds (EAR limit = 75 % of their normal EAR).
- **Fatigue:** eyes closed ≥ 1.5 s, PERCLOS (% of time eyes closed in 60 s), blink rate, and yawning (mouth open ≥ 1.5 s). Eye closure is ignored while the head is tilted down, so looking down is not mistaken for sleep.
- **Attention:** head pose from face landmarks; looking away ≥ 2 s is a distraction. A short mirror glance is not.
- **Phone use:** YOLO11n (class "cell phone", running in the browser with ONNX) **and** the driver looking away for ≥ 1.5 s. A phone that is only visible does not count.
- **Monitoring check:** an alert when the face is not visible or the camera is too dark, so monitoring never stops silently.
- **Risk engine:** points per factor (drowsiness 60, phone 50, overspeed 50, distraction 40, yawning 20) → score 0–100 → LOW / MEDIUM / HIGH / CRITICAL. Includes speed context, a combination rule and an anti-flicker hold.
- **Adaptive warnings:** a message for each problem, with priority, cooldown and stronger wording when the problem repeats. At **CRITICAL**, a continuous loud alarm sounds until the risk drops.
- **Data:** trips and test sessions are saved to a Supabase cloud database, plus CSV/JSON files.

**A4**
- 3 s personal calibration
- Eyes ≥ 1.5 s, PERCLOS, blink rate, yawn ≥ 1.5 s
- Head pose: looking away ≥ 2 s
- YOLO11n phone + looking away = phone use
- Risk score 0–100 → 4 levels
- Voice warnings; loud alarm at CRITICAL
- Cloud database + CSV

---

## 6. Results

**A3 — Developed system**
- Real-time monitoring in the browser on a laptop and an Android phone. The camera video never leaves the device.
- Detects eye closure, PERCLOS, blink rate, yawning, head direction, phone use and overspeed, and warns when the face is not visible or the camera is too dark.
- An explainable risk level with the main reason shown (e.g. "Main risk: Phone use"), and a risk ring that always matches the level.
- Adaptive voice warnings with priority, cooldown and escalation; a continuous alarm at CRITICAL; no distraction or phone warnings while stopped (red-light rule).
- Trip report (safety score, attention score, timeline, charts), history, CSV/JSON export, and a cloud database for data from all devices.
- **Test mode + Results page:** scripted spoken cues, automatic calculation of Accuracy, Precision, Recall, F1, delays and FPS.

**A3 — Evaluation (Objective 3)**
- **Conditions:** lighting (normal / low / bright), eyewear (none / glasses / sunglasses), different drivers (__ participants), passenger in frame.

| Detector | Accuracy | Precision | Recall | F1 |
|---|---|---|---|---|
| Drowsiness (eye closure) | __ % | __ % | __ % | __ |
| Yawning | __ % | __ % | __ % | __ |
| Attention (looking away) | __ % | __ % | __ % | __ |
| Phone use | __ % | __ % | __ % | __ |
| Overspeed | __ % | __ % | __ % | __ |

- **Performance:** average FPS laptop __ / phone __; mean detection delay __ s; warning delay __ s.
- **Driver selection:** the correct driver was tracked with a passenger in frame __ % of the time.
- **Lighting / eyewear:** best F1 __ (normal light), lowest __ (__).
- Place **Fig. 3** under the table.

**A4**
- Real-time browser system on laptop + phone
- 5 detectors + face/darkness alert
- Explainable risk, voice warnings, CRITICAL alarm
- Trip report, history, cloud database
- Test mode + Results page (Acc, P, R, F1)
- F1: drowsiness __ · yawn __ · attention __ · phone __ (4 conditions, __ participants); FPS laptop __ / phone __

---

## 7. Conclusions

**A3**
> The project extends a single-cue eye-closure detector into a multimodal driver-safety system that runs on ordinary phones and laptops without extra hardware. Facial landmarks, head pose, object detection and speed are combined in one explainable risk engine. As a result, the system recognises several kinds of unsafe behaviour, escalates from voice warnings to a continuous alarm as risk rises, and records every trip for review. The evaluation under different lighting, eyewear, driver and passenger conditions shows *[one sentence from the real results — where it works best and where it is weakest]*.

**A4**
> A low-cost, browser-based multimodal system that detects several unsafe driving behaviours and gives explainable, adaptive warnings. *[One sentence from the real results.]*

---

## 8. Future Scope

**A3**
- **GPS-based speed:** live vehicle speed from the phone's GPS.
- **Night driving** with an infrared (IR) camera.
- **Better phone detection** by fine-tuning YOLO on in-car images.
- **Larger study** with more participants in a driving simulator.
- **Local languages:** Hindi and Punjabi voice warnings.
- **Fleet dashboard** for transport companies, with driver consent.

**A4**
- GPS-based live speed
- IR camera for night
- Fine-tuned phone detector
- Larger study, local-language warnings

---

## 9. Footer
**Navpreet Kaur (2302622) · Mankaran Saini (2302605) · Navneet Saini (2302620) | Guide: Prof. Jaswant Singh Taur**

---

## 10. Font sizes (Canva)

| Element | A3 | A4 |
|---|---|---|
| Title | 60–72 pt | 40–48 pt |
| Subtitle | 24–28 pt | 16–18 pt |
| Section headings | 28–32 pt | 20–22 pt |
| Body / bullets | 16–18 pt | 11–12 pt |
| Figure captions | 13–14 pt | 9–10 pt |

Canva: File → *Resize* → A3 or A4 (or a new A3/A4 design and copy sections across). Keep the current section colours. Export as **PDF Print**.
