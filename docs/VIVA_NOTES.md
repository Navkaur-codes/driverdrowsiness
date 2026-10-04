# DriveSafe AI — Viva Notes

> Plain-language explanations and likely examiner questions, one section per phase.
> Updated whenever something is built. Items marked *(planned)* are not implemented yet; only describe as working what is actually working.

---

## Project Overview (the 1-minute pitch)

"My minor project detected drowsiness with a webcam. It used MediaPipe face landmarks and the Eye Aspect Ratio, and beeped if the eyes stayed closed for 15 frames.

My major project, **DriveSafe AI**, extends this into a **multimodal driver safety monitoring system** that runs in a browser on a phone or a laptop. It:
- detects drowsiness (eye closure, PERCLOS, yawning);
- detects distraction (head direction);
- detects a mobile phone using a pretrained YOLO model, combined with where the driver is looking;
- checks overspeeding using GPS.

All of these feed a transparent, rule-based **risk engine** that outputs LOW, MEDIUM, HIGH or CRITICAL. The app then gives **adaptive voice warnings** matched to the problem. After a trip it shows a safety report, and all data can be exported for future research."

**Positioning statement:** *"A multimodal driver safety monitoring system that combines facial landmark-based fatigue and attention analysis, pretrained object detection for phone detection, GPS-based speed monitoring, multimodal risk assessment, and adaptive voice warnings."*

**What is new compared to the minor project?**
- More signals: mouth (yawning), head direction, phone, speed.
- A combined risk decision instead of a single rule.
- Adaptive voice warnings instead of a fixed beep.
- A trip report with data export.
- Runs on phones.

**What is NOT claimed:** the individual techniques (EAR, MAR, YOLO, head pose) are not new. The contribution is integrating them into one risk engine with adaptive warnings. Formal evaluation is future work.

---

## Phase 1 — Foundation + Camera + EAR Baseline ✅ (built and tested)

**Explain Phase 1 in simple words:**
"First I moved my minor project into a modern web app:
- The browser opens the camera.
- MediaPipe finds 478 points on the face.
- From 6 points around each eye I calculate the Eye Aspect Ratio, with exactly the formula from my minor project.
- If the eyes stay closed for 1.5 seconds, the app marks the driver as drowsy.
- I also added PERCLOS, the percentage of time the eyes were closed in the last minute."

**Q: What is EAR?**
EAR = (sum of the two vertical eye distances) / (2 × horizontal eye distance), using 6 eye landmarks: p1…p6.
- Eye open → EAR stays roughly constant.
- Eye closed → the vertical distances shrink, so EAR drops towards 0.

Because it is a ratio, it doesn't depend on how far the face is from the camera.

**Q: Why move from Python to a web app?**
- In a car, drivers have phones, not laptops.
- A web app runs on both with the same code and needs no installation.
- Processing still happens on the device and no video is uploaded, which is good for privacy.

**Q: Is it still MediaPipe?**
Yes. The web version (MediaPipe Tasks – FaceLandmarker) uses the same face-mesh landmark numbering, so the same eye indices from the minor project work. It also gives head-orientation information, used in Phase 2.

**Q: Why seconds instead of 15 frames?**
Frame counting depends on device speed: 15 frames is 0.5 s at 30 FPS but 1.5 s at 10 FPS. Measuring time makes detection consistent on every device.

**Q: How did you make sure the new EAR code is the same as the minor project?** *(Task 1.8)*
I gave the same 478 points to the Python function from the minor project and to the new TypeScript function, and both produced exactly the same EAR values (to 10 decimal places). The formula and the eye landmark numbers are unchanged.

**Q: How does the drowsiness logic work step by step?** *(Task 1.8)*
1. Each frame: compute the average EAR of both eyes.
2. If EAR < threshold, the eye is **closed**; the app remembers *when* it closed.
3. If it stays closed for **≥ 1.5 seconds**, the state is **drowsy**, and this counts as **one** drowsiness event, however long it lasts.
4. When the eyes open, the timer resets.
5. In parallel, every frame is recorded as open or closed, and **PERCLOS** = closed frames ÷ all frames in the last 60 seconds × 100.
6. If no face is visible, the closure timer resets (same as the minor project).

**Q: What does the Live Monitoring screen show?** *(built in Task 1.9)*
- The camera with the **face points drawn on top**. The 12 eye points used for EAR are bigger: **green** when the eyes are open, **red** when closed.
- A big **status label**: No face / Awake / Eyes closed / DROWSY!
- **Live tiles:** EAR, how long the eyes have been closed, PERCLOS, number of drowsy events, FPS, and the model status.
- While drowsy, a **beep** repeats. This is the same idea as the minor project's alarm and is only a placeholder; Phase 4 replaces it with voice warnings.

**Q: How does the screen stay fast if detection runs every frame?**
- Detection and drawing the points happen every frame **directly on a canvas**, without React.
- The numbers on screen (React) refresh only **10 times per second**, which is enough for people to read and avoids slowing down the phone.

**Q: How was it tested?**
- With simulated eye data at 30 FPS and 10 FPS: closing for 2 s gives "drowsy" at both speeds, closing for 1 s doesn't, two long closures give 2 events, and 15 s closed in a minute gives PERCLOS = 25 %.
- Live testing with a real face comes next.

**Q: What is PERCLOS and why add it?**
PERcentage of eye CLOSure over a time window (here 60 s). It is a widely used fatigue measure in driver-monitoring research. It catches slow, frequent eye closing that a single long-closure check can miss.

**Q: How do you choose the driver when two people are visible?**
The app picks the largest face, because the driver is usually closest to the camera. The minor project asked LEFT/RIGHT in the console; this is automatic, and a left/right option stays in settings.

**Q: What tools did you use to build the app, and why?** *(set up in Task 1.2)*
- **React:** builds the UI from reusable components (camera view, metric tiles, pages).
- **TypeScript:** JavaScript with types, which catches mistakes (e.g. passing a wrong value to the EAR function) before running.
- **Vite:** the development server and build tool. It starts in under a second and reloads instantly when code changes.
- **Tailwind CSS:** styles written as small classes directly in the components, which makes a modern dark dashboard quick to build.
- **react-router-dom:** moves between the 5 pages without reloading.
- **lucide-react:** a free icon set.

All of these are free and open source.

**Q: How is the app designed for phones and laptops?** *(built in Task 1.3)*
- It is **mobile-first and responsive**: the same pages adapt to the screen width.
- On a phone the menu is a **bottom tab bar**, easy to reach with the thumb, like normal phone apps. On a laptop it becomes a **top navigation bar**.
- The app has 5 pages: Home, Live Monitoring, Trip Report, History, Settings.
- Navigation uses react-router, so switching pages doesn't reload the app or stop the camera logic.

**Q: How does the app open the camera?** *(built in Task 1.4)*
- It uses the browser's `getUserMedia` API, which is the browser version of `cv2.VideoCapture(0)` in the minor project.
- It asks for the **front camera** (`facingMode: 'user'`) at 640×480. That resolution is enough for face landmarks and keeps processing fast on phones.
- **Fallback:** if that request fails, it tries again with any available camera.
- The video is **mirrored** like a selfie, the same as `cv2.flip(frame, 1)` in the minor project, so moving left on screen feels natural.
- If permission is denied or the camera is busy, the app shows a clear message and a **Try again** button instead of crashing.
- When the user leaves the page, the camera is stopped (the light turns off). This saves battery and respects privacy.

**Q: How does face detection work in the app?** *(built in Task 1.7)*
- **What:** MediaPipe **FaceLandmarker**, the web version of the Face Mesh used in the minor project. It finds **478 points** on each face (eyes, lips, nose, face outline, irises).
- **Offline:** the model file (`face_landmarker.task`, 3.7 MB) and its runtime are **stored inside the app**, so it works without internet.
- **Fallback:** if the GPU is not available it uses the CPU. If the local files fail, it loads them from the official online source.
- **Per frame:** the app gives each new camera frame to the model in "video" mode, which uses information from previous frames to track faster and more smoothly.
- **Driver selection:** the model looks for up to 2 faces, and the app picks the **largest** one, because the driver is closest to the camera.
- **Head pose data:** the model also returns a **4×4 transformation matrix** for the head, which is used in Phase 2 for head direction.

**Q: What is FPS and why show it?**
Frames Per Second = how many camera frames the app analyses each second. It shows whether the device is fast enough. Our timings use seconds, not frames, so detection stays correct even when FPS is low.

**Q: Where are the thresholds defined? Why not write them directly in the code?** *(Task 1.5)*
- All numbers (EAR threshold, closure time, PERCLOS window, etc.) live in **one file, `config.ts`**, each with a comment explaining it.
- This makes the system **transparent and easy to tune**: to change behaviour you change one value instead of searching through the code.
- It also prepares for future research, where these values will be tuned experimentally.

**Q: How do the different modules communicate?** *(Task 1.6)*
- Through one shared object called **`DriverSignals`**, like a notice board.
- Each detector (eyes, mouth, head, phone, speed) writes its results there.
- The risk engine, voice warnings and trip logger only **read** from it.
- **Benefit:** modules are independent. A detector can be replaced by a simpler fallback or a demo value (e.g. a speed slider instead of GPS) without changing anything else.

**Q: Why HTTPS during development, and why does the browser say "Your connection is not private"?**
- Browsers only allow camera and GPS on **secure pages**: HTTPS, or `localhost`.
- On the laptop we open `http://localhost`, which already counts as secure, so there is no warning.
- The phone connects over the laptop's Wi-Fi IP, so it needs HTTPS. In development we use a **self-signed certificate** (made on our own laptop, not by a trusted authority), so Chrome warns once and we tap "Proceed".
- After deployment (e.g. Vercel), the site gets a real trusted certificate and the warning disappears.

**Limitations (be honest):**
- A fixed EAR threshold doesn't suit every eye shape; personal calibration is added in Phase 2.
- Low light and sunglasses reduce landmark accuracy.

---

## Phase 2 — MAR/Yawning + Head Pose/Attention ✅ (built and tested)

**Explain Phase 2 in simple words:**
"Phase 2 adds two new checks using the same MediaPipe face points: **yawning**, using the mouth (MAR), and **where the driver is looking**, using the head angle. It also adds a short calibration at the start, so the limits fit each driver."

**Q: What new settings did you add, and why those values?** *(Task 2.1)*
- **Yawn:** mouth open with MAR above 0.6 for at least **1.5 s**. The time limit means talking or a quick mouth movement does not count as a yawn.
- **Calibration:** 3 seconds at the start. The personal EAR limit = **75 %** of the driver's normal open-eye EAR, because people with naturally narrow eyes would otherwise be flagged as "closed" with a fixed 0.3.
- **Looking away:** head turned more than **25°** left/right, or tilted more than **20°** down/up, from the driver's normal road position.
- **Distraction:** looking away for **2 seconds or more** counts as one event. Taking the eyes off the road for more than about 2 s is known to greatly increase crash risk, while normal mirror checks are shorter.
- All of these live in `config.ts`, so they can be tuned later with experiments (future work).

**Q: What is MAR and how is a yawn detected?** *(Task 2.3)*
- **MAR (Mouth Aspect Ratio)** = (sum of 3 vertical inner-lip distances) / (3 × distance between the inner mouth corners).
  - Points used: 13–14 (middle), 81–178 (left), 311–402 (right) for height; 78–308 for width.
- Mouth closed → MAR ≈ 0. Mouth wide open → MAR is high. Being a ratio, it doesn't depend on the distance to the camera, just like EAR.
- **Yawn rule:** MAR above the threshold **continuously for ≥ 1.5 s**, counted **once** per yawn.
- **Recorded:** total yawns, how long the last yawn lasted, and **yawns in the last 10 minutes**. Frequent yawning is an early sign of tiredness.
- **Why the time rule?** Talking, eating or a short "O" shape opens the mouth only briefly, so they don't count as yawns.
- **How it was tested:** simulated mouth data. Open 1 s gives no yawn; open 2 s gives 1 yawn of about 2 s, at both 30 and 10 FPS. Old yawns drop out of the 10-minute count.

**Q: How do you find where the head is pointing?** *(Task 2.4)*
- MediaPipe gives a **4×4 transformation matrix** for the face: how the face is rotated and positioned in 3D compared with a straight-ahead face.
- From the rotation part of that matrix we compute three angles in degrees:
  - **Yaw:** turning the head left/right (saying "no").
  - **Pitch:** nodding up/down (saying "yes").
  - **Roll:** tilting the head towards a shoulder.
- These are standard rotation-matrix formulas: pitch = atan2(r21, r22), yaw = asin(−r20), roll = atan2(r10, r00).
- **Backup method:** if the matrix is missing, estimate the angles from where the **nose tip** sits between the cheeks (left/right) and between the forehead and chin (up/down).
- **Relative angles:** the angles are measured **relative to the driver's own "looking at the road" position**, recorded during calibration. This matters because the phone is often mounted to the side, so "straight at the road" might be 15° on the raw scale.
- **How it was tested:** we built rotation matrices for known angles (e.g. 30° left, 25° down, mixed angles) and checked that the code gets exactly those angles back.

**Q: Did you face any bugs? How did you fix them?** *(example: left/right was reversed)*
- **Bug:** during testing, turning the head to the **right** showed **"Left"**.
- **Cause:** MediaPipe measures the head direction in the **camera's own image**, which is **not mirrored**; we only mirror the video on screen so it looks like a selfie. The camera faces the driver, so **the driver's right appears on the left side of the camera image**, and the angle came out with the opposite sign.
- **Fix:** flip the sign of the left/right angle (yaw) in **one place**, the function that returns the head angles. Both the main method and the backup method go through it, and calibration stays correct because it uses the same function.
- **Lesson:** always check coordinate directions with a real test, not only with simulated data.

**Q: How do you decide if the driver is distracted?** *(Task 2.5)*
1. Take the head angles **relative to the driver's normal road position**.
2. Classify the direction:
   - head down more than 20° → **Looking down** (checked first, because this is the typical phone posture);
   - turned more than 25° right/left → **Looking right / left**;
   - up more than 20° → **Looking up**;
   - no face visible → **Away**;
   - otherwise → **Focused**.
3. If the driver is not focused **continuously for 2 seconds or more**, that is **one distraction event**. Quick mirror checks (< 2 s) are normal driving behaviour and are not counted.
4. The app also remembers the **longest glance away**.
5. **Attention score** = time spent focused ÷ total time × 100. It is based on time, not frames, so it is fair on slow and fast phones.

**How it was tested:** simulated head angles.
- A 1 s glance gives 0 events.
- Looking left for 3 s gives 1 event, at both 30 and 10 FPS.
- Three long glances give 3 events.
- Looking at the road for 8 of 10 seconds gives a score of 80 %.

**Q: What is calibration and why is it needed?** *(Task 2.6)*
- **Problem:** a fixed threshold (like 0.3 in the minor project) does not suit everyone. People with naturally narrow eyes have a low EAR even when awake, so they would get false "eyes closed" alarms. Also, the phone may be mounted to the side, so "looking at the road" is not 0° for the camera.
- **Solution:** for the first **3 seconds**, the driver looks at the road normally. The app averages their EAR, MAR and head angles, then:
  - personal **eye limit** = 75 % of their normal open-eye EAR;
  - personal **mouth limit** = their normal MAR + 0.3, never below 0.4;
  - their average head angles become the **"road" position**, and all later angles are measured from it.
- **Safety checks / fallback:** if there were too few face frames, or the average EAR is unrealistic (e.g. eyes closed during calibration), calibration **fails safely**. The app then uses the fixed default limits, the same as the minor project.
- It starts automatically when the face is first seen, and a **Recalibrate** button can repeat it (e.g. after changing seat position).
- **Research angle:** comparing personalised vs fixed thresholds is a planned future experiment.

**Q: What does the Live screen show after Phase 2?** *(Task 2.7)*
- A **calibration banner** (Calibrating → Calibrated, showing the personal EAR and MAR limits) with a Recalibrate button.
- A **status label** that shows the most serious current state: **DROWSY! > DISTRACTED! > YAWNING > Eyes closed > Awake** (or No face). Short glances do not change it.
- **12 live tiles:**
  - eyes: EAR, eyes-closed time, PERCLOS, drowsy events;
  - mouth: MAR, yawns (with yawns in the last 10 min);
  - head: yaw/pitch angles, where the driver is looking, distraction events (with the longest glance), attention score;
  - system: FPS, model status.

**Q: Why does the status show only one state at a time?**
A driver should understand the screen with one quick glance. So the app shows the **most dangerous** current problem. Drowsiness is the most serious, then looking away, then yawning. Phase 4's risk engine will combine them properly into one risk level.

**Q: What extra information does the app now keep about the driver?** *(Task 2.2)*
The shared `DriverSignals` notice board now also holds:
- calibration status and the thresholds in use;
- mouth openness (MAR), whether the driver is yawning, the yawn count and how long the last yawn lasted;
- head angles: yaw (left/right), pitch (up/down), roll (tilt);
- attention state (focused / left / right / down / up / away), how long they have been looking away, the number of distraction events, the longest glance, and the attention score.

## Phase 3 — YOLO Phone Detection + GPS Overspeed ✅ (built and tested)

**Explain Phase 3 in simple words:**
"Phase 3 adds two new senses. First, a **pretrained YOLO** object detector looks for a **mobile phone** in the camera image. It only finds the phone; the app then combines it with **where the driver is looking** (from MediaPipe) and **time** to decide whether it is a possible phone-use event. Second, the phone's **GPS** measures speed and warns when it stays above the driver's speed limit."

**Q: What is YOLO and why did you use it?** *(Task 3.2)*
- **YOLO (You Only Look Once)** is a fast object-detection model: in one pass over the image it outputs boxes and class scores for objects.
- We use **YOLO11n** ("nano", the smallest version) **pretrained on the COCO dataset**, which already knows 80 everyday objects. **Class 67 is "cell phone"**, so **no training was needed**.
- Small (about 10 MB) and fast enough to run **inside the browser**, on a phone or laptop, without a server.

**Q: How did you get YOLO to run in a browser?** *(Task 3.2)*
1. Ultralytics provides YOLO in PyTorch format (`.pt`). We converted it once to **ONNX**, a standard model format many runtimes can execute, using the command `yolo export model=yolo11n.pt format=onnx imgsz=320`.
2. **imgsz = 320** means images are resized to 320×320 before detection. That is smaller than the default 640, so it is about 4× less work and fast enough for phones.
3. In the app, **ONNX Runtime Web** runs the model using WebAssembly. Its files are stored inside the app, so it also works offline.
4. The conversion was done in a separate Python environment so it doesn't disturb other Python projects. It is a **one-time developer step**; the app never needs Python.

**Q: What does the model output?**
- Input: one image, 3 colour channels, 320×320.
- Output: **2100 candidate boxes**. Each has 4 numbers for the box (centre x, centre y, width, height) and 80 scores, one per object class.
- We keep only boxes where the "cell phone" score is high enough, then remove duplicate boxes for the same phone (Non-Maximum Suppression).

**Q: Walk us through how one frame is checked for a phone.** *(Task 3.3)*
1. **Letterbox:** shrink the camera frame to fit inside 320×320 **without stretching it**, filling the empty space with grey. Stretching would distort the shapes the model learned.
2. **To numbers:** turn the pixels into three 320×320 grids (Red, Green, Blue) with values from 0 to 1. This is the format the model expects: `[1, 3, 320, 320]`.
3. **Run YOLO:** the model returns 2100 candidate boxes, each with 80 class scores.
4. **Keep phones:** keep only candidates whose **"cell phone" (class 67)** score is at least **0.4**.
5. **Convert back:** undo the letterbox (remove the padding, undo the scaling) to get the box position on the real camera frame.
6. **Remove duplicates (NMS):** several candidates often cover the same phone. Keep the most confident box and drop the others that overlap it by more than 45 %.

To keep face tracking smooth, this runs about **4 times per second**, not on every frame.

**Q: How do you know your YOLO code is correct?** *(Task 3.3)*
- I ran the **official Ultralytics Python code** and **our browser code** on the same sample photo with the same settings.
- Both found the **same 3 people**, with box positions within **1 %** of each other. The small confidence differences come from slightly different image-resizing methods.
- On the same photo, our detector found **no phone**, which is correct.
- One detection takes about **100 ms** on the laptop.

**Q: Did you face problems running YOLO in the browser?** *(Task 3.3)*
- **Problem 1:** the default ONNX Runtime package expects extra WebGPU runtime files. **Fix:** use its **WebAssembly-only** version, which is all we need.
- **Problem 2:** the development server refused to load one of the runtime's helper files from the `public` folder. **Fix:** tell the runtime the path of only the `.wasm` file, so it uses the helper code already bundled inside the package.

**Q: How exactly is a "possible phone use" event decided?** *(Task 3.4)*
Three conditions must **all** be true **at the same time**:
1. **Phone visible:** YOLO sees a cell phone (or the demo "Simulate phone" switch is on).
2. **Driver looking away:** MediaPipe head direction is Down, Left, Right or Away (not Road, not Up).
3. **Time:** both continue for **at least 1.5 seconds**.

Then it counts as **one** event, and the app records how long it lasted.

| Situation | Result |
|---|---|
| Phone on the dashboard, driver watching the road | Not phone use |
| Driver looks down, but no phone visible | Not phone use (it is a distraction instead) |
| Phone + looking down for only 1 s | Not phone use (too short) |
| Phone + looking down for 2.5 s | **1 possible phone-use event** |

**Q: Why combine two models instead of just YOLO?**
- YOLO answers *"is there a phone?"*, MediaPipe answers *"where is the driver looking?"*, and time answers *"is it more than a glance?"*.
- Each piece of evidence alone gives false alarms. Combining them is much more reliable, and every decision can be explained.
- This is the **multimodal** idea of the project.

**Q: What is "Simulate phone"?**
A demo switch that pretends a phone is visible. It feeds the **same rule**, so the full chain (rule → risk → warning) can be demonstrated even if lighting is poor or YOLO is slow on a device.

**Q: How does the app measure speed?** *(Task 3.5)*
1. The browser's **Geolocation API** gives GPS fixes: latitude, longitude, accuracy, and usually speed.
2. **Accuracy filter:** fixes worse than **50 m** (common indoors) are ignored, because they make the speed jump.
3. **Speed:** the phone's GPS speed (m/s × 3.6 = km/h). If the phone doesn't give it, we calculate it: **distance between the last two fixes ÷ time**, using the **haversine formula** (the distance between two points on a sphere, the Earth).
4. **Smoothing:** the speed shown is the **average of the last 5 readings**, so one bad reading doesn't trigger a false alarm.
5. **Demo mode:** on a laptop (no real GPS) or indoors, a **slider** gives the speed instead. The overspeed logic after this point is exactly the same.

**Q: When is it "overspeed"?**
- Speed above **your limit + 5 km/h** (a small tolerance, because speedometers and GPS are not perfect), **continuously for 3 seconds** = **one overspeed event**.
- The app records **how long** each overspeed period lasted and the **total overspeed time**.
- A quick spike, e.g. one bad GPS reading or briefly overtaking, does not count.

**Q: How are distance and average speed calculated?**
- **Distance** = speed × time, added up many times per second.
- **Average speed** = distance ÷ trip time, **including stops**, the same way a car's trip computer does it.
- **Max speed** = the highest speed seen.
- **Tested:** 60 km/h for one minute gives exactly 1.00 km.

**Q: What is the haversine formula?**
It calculates the straight-line distance between two GPS points **on the curved surface of the Earth**:
d = 2R · asin(√(sin²(Δlat/2) + cos(lat₁)·cos(lat₂)·sin²(Δlon/2))), with R = 6371 km.
**Check:** 1° of latitude = 111.19 km, which is the known value.

**Q: What can the user change in Settings?** *(Task 3.6)*
- **Speed limit** (10–200 km/h, default 60). Overspeed means more than limit + 5 km/h for 3 s.
- **Speed source:**
  - **Phone GPS:** the real speed while driving.
  - **Simulation:** a slider, used on a laptop (no GPS) or for indoor demos.
  - Phones start on GPS and laptops on Simulation automatically.
- **Demo mode:** shows a "Simulate phone" switch for presentations.

**Q: Where are settings stored? Is there a database?**
- No server or database. Settings are saved in the browser's **localStorage** on the device, so they are remembered next time. This keeps the system simple, offline and private.
- If saved data is missing or broken, each setting **falls back to its default**, so the app always starts safely.

**Q: How do face tracking (MediaPipe) and YOLO run together without slowing each other down?** *(Task 3.7)*
- **MediaPipe** runs on **every** camera frame, because eyes and head change fast.
- **YOLO** runs only about **4 times per second** (every 250 ms), and never twice at the same time. A phone doesn't appear and disappear within a fraction of a second, so the last result is reused in between.
- Both models **load in parallel** when the page opens. If YOLO fails to load, the app shows "phone detection off" and **everything else keeps working**, including the Simulate-phone demo switch.
- When the user leaves the page, the YOLO model is released to free memory.

**Q: How did you test the full pipeline without a camera or a car?** *(Task 3.7)*
- I replaced the camera, for the test only, with a **fake video**: an animated test pattern, so the whole loop runs.
- **Speed slider at 80 km/h** with a 60 km/h limit → after 3 seconds, **OVERSPEED!** and 1 overspeed event. The distance matched: 80 km/h for about 6 s ≈ 0.13 km.
- **Simulate phone ON** while no face was visible (counts as looking away) → after 1.5 s, **PHONE!** and 1 phone-use event.
- Then real testing: a real phone in front of the camera, and real GPS on an Android phone.

**Q: What does the Live screen show after Phase 3?**
Everything from Phases 1–2, plus:
- an orange **phone box** on the video;
- tiles for **Phone**, **Phone use**, **Speed vs limit**, **Overspeed** and **Distance** (with average/max speed);
- a **Demo controls** panel (speed slider, Simulate phone);
- new statuses **PHONE!** and **OVERSPEED!**.

**Q: Does YOLO detect phone *usage*?**
No. YOLO only detects that a **phone object** is visible. **Usage** is decided by a rule: phone visible **and** the driver looking down/away (MediaPipe head direction) **and** both lasting ≥ 1.5 s. A phone lying on the dashboard while the driver watches the road is **not** counted.

## Phase 4 — Risk Engine + Adaptive Voice Warnings ✅ (built and tested)

**Explain Phase 4 in simple words:**
"Phase 4 is the brain of the system. It looks at everything at once (eyes, yawning, head direction, phone and speed) and turns it into **one risk score from 0 to 100** and a level: LOW, MEDIUM, HIGH or CRITICAL. Then, instead of the minor project's same beep every time, it **speaks a warning that fits the problem**, without repeating itself too often."

**Q: How is the risk score calculated, and why that way?** *(design approved, Task 4.1)*
- Each problem gets a **severity from 0 to 1**. For example, eyes closed 1 s = 0.5 and 2 s = 1.0.
- Each problem has **maximum risk points** based on how dangerous it is:
  - **eyes closed / drowsy: 60**, because the driver has no control at all;
  - **phone use: 50**, because eyes, hands and attention are all off driving;
  - **overspeed: 50**, because there is less time to react and crashes are harder;
  - **looking away: 40**, because taking the eyes off the road for more than about 2 s greatly increases crash risk;
  - **yawning: 20**, an early warning sign that is not immediately dangerous.
- **Score = sum of (points × severity)**, capped at 100.
- **Levels:** LOW < 25 ≤ MEDIUM < 50 ≤ HIGH < 75 ≤ CRITICAL.

**Q: Why points instead of percentage weights?**
- The first plan used percentage weights that add up to 100 % (drowsy 30 %, phone 25 %, and so on). The problem: **one serious danger alone could never be serious enough**. Eyes closed for 2 s would only score 30 (MEDIUM).
- With points, **one serious problem alone reaches HIGH**, e.g. eyes closed 2 s = 60, and **two problems together reach CRITICAL**, e.g. drowsy + overspeed ≥ 85. The order of importance stays the same, and it is just as easy to explain.

**Q: What makes it "multimodal" and context-aware?**
- **Speed changes the meaning of other signals:** looking at a phone while **stopped** (< 5 km/h) counts only 30 %, while at **high speed** (> 60 km/h) it counts 120 %.
- **No double counting:** when phone use is detected, the "looking away" points are not added again, because the phone *is* the reason for looking away.
- **Combination rule:** two serious problems at the same time → CRITICAL.
- **No flickering:** a new level must last 1 s (going up) or 3 s (going down) before it is shown.
- **Explainable:** the screen shows the **top reason** (e.g. "Main risk: Drowsiness") and the points from each factor.

**Q: Show a worked example of the risk calculation.** *(Task 4.2)*
Driver at **70 km/h** (limit 60) with **eyes closed for 2 s**:
- Drowsy: severity = 2 s ÷ 2 s = 1.0 → **60 points**.
- Overspeed: 70 is 5 km/h above limit + 5. Severity = 0.5 + 0.5 × (5 ÷ 12) ≈ 0.71 → **35 points**.
- Score = 60 + 35 = **95 → CRITICAL**. Also two factors are ≥ 0.7, so the combination rule agrees. Top reason: **Drowsiness**.

Same phone use, different speed:
- **At 50 km/h:** phone 50 points → **HIGH**.
- **Stopped (0 km/h):** 50 × 0.3 = 15 points → **LOW**. Checking a phone while parked is far less dangerous.

**Q: How did you test the risk engine?** *(Task 4.2)*
- I wrote **12 driving situations** with the level each *should* get, plus extra rule checks: **26 automatic checks**, all passing.
- **A real lesson:** my first expected table said "looking away + overspeed = HIGH", but the engine said **CRITICAL**. The engine was right: I had forgotten my own rule that looking away counts ×1.2 above 60 km/h (40 × 1.2 + 27 = 75). Writing the expected values first and comparing found this mistake in my **design notes**, not in the code.
- **Anti-flicker checked:** a higher level appears only after 1 s, and a lower level only after 3 s, so the screen doesn't jump between levels.

**Q: How do the adaptive voice warnings work?** *(Task 4.3)*
The minor project played the **same beep** every time. Now the warning depends on four things:
1. **Type** of problem → a different sentence:

   | Problem | Message |
   |---|---|
   | Early tiredness (≥ 2 yawns in 10 min, or PERCLOS ≥ 15 %) | "Please stay alert." |
   | Eyes closed (drowsy) | "Warning. You appear drowsy." |
   | Looking away ≥ 2 s | "Please keep your eyes on the road." |
   | Possible phone use | "Please avoid using your phone while driving." |
   | Overspeed | "You are exceeding the speed limit." |
   | Risk level CRITICAL | "High risk detected. Please slow down and stay alert." |

2. **Severity:** urgent warnings (drowsy, critical, repeated) also play a **tone**; critical plays two high beeps.
3. **Persistence:** warnings only come from events that already lasted 1.5–3 s, so a quick glance or blink never triggers speech.
4. **Repetition:** if the same problem comes back within 5 minutes, the wording becomes **stronger**, e.g. "Warning again. You appear drowsy. Please take a break."

**Q: How do you stop the warnings from becoming annoying?**
- **One message at a time**, and the **most dangerous problem first** (critical > drowsy > phone > looking away > overspeed > tiredness).
- **Cooldown:** the same message is not repeated within **20 s** (**8 s** for critical).
- If the most important problem was *just* warned about, the app **stays quiet** instead of saying a less important message.
- **Tested:** eyes kept closed for 45 s gives exactly three warnings, at 0, 20 and 40 s, and the 2nd and 3rd use the stronger wording.

**Q: Does the app nag the driver at a red light?**
No. When the vehicle is **stopped** (speed below 5 km/h), looking around or at the phone is normal and much less dangerous:
- the **risk score** counts these at only 30 %;
- the **"keep your eyes on the road"** and **phone** voice warnings are **not spoken at all**.

Drowsiness, overspeed and high-risk warnings still speak. If the speed is **unknown** (no GPS signal yet), the app assumes the car is moving, the safe choice.

**Q: Can the driver control the warnings?** *(Task 4.5)*
- **Settings → Voice warnings** on/off. Off means the app uses a **warning tone + the message on screen** instead of speaking.
- **"Test warnings"** plays all six messages once, a few seconds apart, so the driver can check the voice and volume **before starting a trip**. It uses exactly the same code as real warnings, so if the test works, real warnings will too.

**Q: What if the phone can't speak, or voice is turned off?**
It falls back to a **tone** plus the **message shown on screen**, so the driver is always alerted.

**Q: What does the screen show for the risk?** *(Task 4.4)*
- A **risk ring**: a circle that fills up with the score (0–100). Its colour shows the level: **green LOW, amber MEDIUM, orange HIGH, red CRITICAL**.
- **"Main risk: …"**, the problem adding the most points right now.
- A small **bar for each problem** with its points, so anyone can see *why* the score is what it is.
- A **warning banner** with the last spoken message (red for urgent ones). It also helps if the sound is off.
- The minor project's fixed beep is gone; the adaptive voice warnings replace it.

**Q: Show the whole system working in one scenario.** *(Task 4.4, tested in the browser)*
1. Driver **looks away**, car **stopped** → score **12 (LOW)**, because looking away while stopped counts only 30 %. The voice says *"Please keep your eyes on the road."* After 20 s it repeats more strongly: *"Eyes on the road. You keep looking away."*
2. Car speeds up to **80 km/h** (limit 60) → looking away now counts 120 % (48 points). After 3 s, overspeed adds 50 → **98 = CRITICAL**. The voice says *"High risk detected. Please slow down and stay alert."*
3. **Phone use** starts → phone **60** + overspeed **50**, and "looking away" is **not counted twice** → **100 = CRITICAL**, main risk *Phone use*. 8 s later: *"Danger. High risk again. Slow down and stop safely as soon as possible."*

**Q: Did testing find a real bug here?**
Yes. The "stay alert" warning was meant to start at **2 yawns in 10 minutes**, but I had written it as a fraction, 0.67. Since 2 ÷ 3 = 0.666…, which is less than 0.67, it **never triggered**. The automatic test caught it, and I replaced the fraction with a plain count: "2 yawns". It's clearer and has no rounding problem.

## Deployment

**Q: How is the app hosted, and why is there no backend server?**
- The app is a **static website**: HTML, JavaScript, and the model files. It is hosted free on **Vercel**, which serves it over **HTTPS**.
- All AI (MediaPipe, YOLO) and all logic run **in the user's browser**. Vercel only delivers the files once, and nothing is sent back. So no server, database or API is needed, and camera images never leave the device.
- **HTTPS** is required by browsers for the camera and GPS, so a phone can simply open the link.
- **First visit** downloads about 40–50 MB (models + runtimes); after that the browser cache makes it fast.
- One small config file (`vercel.json`) makes page links like `/live` work when opened directly. Without it, refreshing a page would show "404 Not Found", because those pages exist only inside the app, not as files on the server.

## Phase 5 — Trip Logging, Report & History
*(Added when Phase 5 is built.)*

## Phase 6 — GSAP Polish + Final Testing
*(Added when Phase 6 is built.)*
