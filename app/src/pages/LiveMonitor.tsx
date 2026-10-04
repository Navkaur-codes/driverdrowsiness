import { useEffect, useRef, useState } from 'react'
import CameraView from '../components/CameraView'
import MetricTile from '../components/MetricTile'
import StatusChip from '../components/StatusChip'
import RiskRing from '../components/RiskRing'
import AlertBanner from '../components/AlertBanner'
import { loadFaceTracker, detectDriverFace } from '../core/faceTracker'
import { averageEAR, createEyeMonitor } from '../core/ear'
import { mouthAspectRatio, createYawnMonitor } from '../core/mar'
import { getHeadPose, relativePose } from '../core/headPose'
import { createAttentionMonitor } from '../core/attention'
import { createCalibrator } from '../core/calibration'
import { createEmptySignals, type DriverSignals, type PhoneBox, type Warning } from '../core/signals'
import { drawFace, drawPhoneBoxes } from '../core/overlay'
import { loadPhoneDetector, detectObjects } from '../core/phoneDetector'
import { createPhoneUseMonitor } from '../core/phoneEvent'
import { startGpsWatch, createSpeedMonitor } from '../core/speed'
import { loadSettings } from '../core/settings'
import { createRiskEngine } from '../core/riskEngine'
import { createWarningManager, announce } from '../core/warnings'
import { CONFIG } from '../core/config'

const BANNER_SECONDS = 6 // how long the warning text stays on screen

const ATTENTION_LABELS = {
  focused: 'Road',
  left: 'Left',
  right: 'Right',
  down: 'Down',
  up: 'Up',
  away: 'Away',
}

const MAX_SIM_SPEED = 160 // km/h, range of the demo speed slider

const PHONE_DETECTOR_LABELS = {
  loading: 'YOLO loading…',
  ready: 'YOLO ready',
  off: 'phone detection off',
}

// Live Monitoring page:
// camera -> MediaPipe face (eyes, mouth, head) + YOLO phone + GPS/simulated speed -> DriverSignals -> screen.
function LiveMonitor() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const [modelStatus, setModelStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [signals, setSignals] = useState<DriverSignals>(createEmptySignals())
  // Set to true by the "Recalibrate" button; the detection loop picks it up on the next frame
  const recalibrateRequested = useRef(false)

  // Settings are read once when the page opens (changed on the Settings page)
  const [settings] = useState(loadSettings)
  // Demo controls. Kept in refs too, so the detection loop always reads the latest value.
  const [simSpeed, setSimSpeed] = useState(0)
  const [simulatePhone, setSimulatePhone] = useState(false)
  const simSpeedRef = useRef(0)
  const simulatePhoneRef = useRef(false)
  // Warning text shown on screen for a few seconds after each warning
  const [banner, setBanner] = useState<Warning | null>(null)
  // Latest GPS reading (written by the GPS watcher, read by the detection loop)
  const gpsRef = useRef<{ speedKmh: number | null; status: string }>({ speedKmh: null, status: 'waiting for GPS' })

  // GPS: only watch the location when the speed source is "Phone GPS"
  useEffect(() => {
    if (settings.speedSource !== 'gps') return
    return startGpsWatch((speedKmh, status) => {
      gpsRef.current = { speedKmh, status }
    })
  }, [settings.speedSource])

  useEffect(() => {
    let stopped = false
    let frameId = 0
    let bannerTimer = 0 // hides the warning banner after a few seconds

    // YOLO phone detector loads in parallel with the face model; if it fails, the rest keeps working.
    let phoneSession: Awaited<ReturnType<typeof loadPhoneDetector>> | null = null
    let phoneDetectorState: DriverSignals['phoneDetector'] = 'loading'
    loadPhoneDetector()
      .then((session) => {
        if (stopped) return session.release() // page was left while loading
        phoneSession = session
        phoneDetectorState = 'ready'
      })
      .catch((error) => {
        console.error('Could not load the YOLO phone model', error)
        phoneDetectorState = 'off'
      })

    loadFaceTracker()
      .then((tracker) => {
        if (stopped) return tracker.close()
        setModelStatus('ready')

        const eyeMonitor = createEyeMonitor()
        const yawnMonitor = createYawnMonitor()
        const attentionMonitor = createAttentionMonitor()
        const calibrator = createCalibrator()
        const phoneUseMonitor = createPhoneUseMonitor()
        const speedMonitor = createSpeedMonitor()
        const riskEngine = createRiskEngine()
        const warningManager = createWarningManager()
        const current = createEmptySignals() // updated every frame, copied to React a few times per second
        let phoneBoxes: PhoneBox[] = [] // latest YOLO result, reused between YOLO runs
        let phoneBusy = false
        let lastPhoneRun = 0
        let frames = 0
        let fpsTimer = performance.now()
        let lastUiUpdate = 0
        let lastVideoTime = -1

        const loop = () => {
          if (stopped) return
          const video = videoRef.current
          const now = performance.now()

          // Only process when the camera has a NEW frame
          if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime
            frames++

            // 1) Face -> 2) raw measurements: EAR, MAR, head angles
            const face = detectDriverFace(tracker, video, now)
            const ear = face ? averageEAR(face.landmarks) : null
            const mar = face ? mouthAspectRatio(face.landmarks) : null
            const rawPose = face ? getHeadPose(face.matrix, face.landmarks) : null

            // 3) Calibration: starts when the face is first seen, or when "Recalibrate" is pressed
            if (recalibrateRequested.current || (calibrator.getState() === 'waiting' && face)) {
              calibrator.start(now)
              recalibrateRequested.current = false
            }
            calibrator.update(face && ear !== null && mar !== null && rawPose ? { ear, mar, pose: rawPose } : null, now)
            const calibration = calibrator.getResult() // personal values, or fixed fallback values

            // 4) Detectors, using the (personal) thresholds
            const eyes = eyeMonitor.update(ear, now, calibration.earThreshold)
            const yawn = yawnMonitor.update(mar, now, calibration.marThreshold)
            const pose = rawPose ? relativePose(rawPose, calibration.neutralPose) : null
            const attention = attentionMonitor.update(pose, now)

            // 5) YOLO phone detection: only every PHONE_DETECT_INTERVAL_MS, and never two runs at once.
            //    In between, the last result is reused.
            if (phoneSession && !phoneBusy && now - lastPhoneRun >= CONFIG.PHONE_DETECT_INTERVAL_MS) {
              phoneBusy = true
              lastPhoneRun = now
              detectObjects(phoneSession, video)
                .then((boxes) => (phoneBoxes = boxes))
                .catch((error) => console.error('YOLO detection failed', error))
                .finally(() => (phoneBusy = false))
            }
            // Phone-use rule: phone (YOLO or demo switch) + looking away + time
            const phoneVisible = phoneBoxes.length > 0 || simulatePhoneRef.current
            const phoneUse = phoneUseMonitor.update(phoneVisible, attention.attention, now)

            // 6) Speed: GPS or demo slider -> same overspeed / distance logic
            const speedKmh = settings.speedSource === 'simulation' ? simSpeedRef.current : gpsRef.current.speedKmh
            const speed = speedMonitor.update(speedKmh, now, settings.speedLimitKmh)

            // 7) Write everything into the shared DriverSignals object
            current.faceDetected = face !== null
            current.ear = ear
            current.eyeState = eyes.eyeState
            current.closedSeconds = eyes.closedSeconds
            current.perclos = eyes.perclos
            current.eyeClosureEvents = eyes.eyeClosureEvents

            current.calibration = calibrator.getState()
            current.earThreshold = calibration.earThreshold
            current.marThreshold = calibration.marThreshold

            current.mar = mar
            current.isYawning = yawn.isYawning
            current.yawnCount = yawn.yawnCount
            current.lastYawnSeconds = yawn.lastYawnSeconds
            current.yawnsPer10Min = yawn.yawnsPer10Min

            current.yaw = pose?.yaw ?? null
            current.pitch = pose?.pitch ?? null
            current.roll = pose?.roll ?? null

            current.attention = attention.attention
            current.offRoadSeconds = attention.offRoadSeconds
            current.distractionEvents = attention.distractionEvents
            current.longestGlanceSeconds = attention.longestGlanceSeconds
            current.attentionScore = attention.attentionScore

            current.phoneDetector = phoneDetectorState
            current.phoneVisible = phoneVisible
            current.phoneBox = phoneBoxes[0] ?? null
            current.phoneSimulated = simulatePhoneRef.current
            current.isPhoneUse = phoneUse.isPhoneUse
            current.phoneUseEvents = phoneUse.phoneUseEvents
            current.phoneUseSeconds = phoneUse.phoneUseSeconds

            current.speedSource = settings.speedSource
            current.gpsStatus = settings.speedSource === 'gps' ? gpsRef.current.status : 'simulation'
            current.speedKmh = speedKmh
            current.speedLimitKmh = settings.speedLimitKmh
            current.isOverspeed = speed.isOverspeed
            current.overspeedEvents = speed.overspeedEvents
            current.overspeedSeconds = speed.overspeedSeconds
            current.totalOverspeedSeconds = speed.totalOverspeedSeconds
            current.distanceKm = speed.distanceKm
            current.avgSpeedKmh = speed.avgSpeedKmh
            current.maxSpeedKmh = speed.maxSpeedKmh

            // Draw face points and phone boxes on the overlay
            if (overlayRef.current) {
              drawFace(overlayRef.current, video, face?.landmarks ?? null, eyes.eyeState !== 'open')
              drawPhoneBoxes(overlayRef.current, phoneBoxes)
            }

            // 8) Multimodal risk engine: reads ALL the signals written above
            const risk = riskEngine.update(current, now)
            current.riskScore = risk.score
            current.riskLevel = risk.shownLevel
            current.topFactor = risk.topFactor
            current.riskPoints = risk.points

            // 9) Adaptive warnings (replace the minor project's fixed beep)
            const warning = warningManager.update(current, risk.shownLevel, now)
            if (warning) {
              announce(warning, settings.voiceEnabled)
              current.lastWarning = warning
              current.warningsGiven++
              setBanner(warning)
              clearTimeout(bannerTimer)
              bannerTimer = window.setTimeout(() => setBanner(null), BANNER_SECONDS * 1000)
            }

            // Copy to React state only a few times per second
            if (now - lastUiUpdate > 1000 / CONFIG.UI_UPDATES_PER_SECOND) {
              lastUiUpdate = now
              setSignals({ ...current })
            }
          }

          // FPS = processed frames in the last second
          if (now - fpsTimer >= 1000) {
            current.fps = frames
            frames = 0
            fpsTimer = now
          }

          frameId = requestAnimationFrame(loop)
        }
        loop()
      })
      .catch((error) => {
        console.error('Could not load the face model', error)
        if (!stopped) setModelStatus('error')
      })

    return () => {
      stopped = true
      cancelAnimationFrame(frameId)
      clearTimeout(bannerTimer)
      phoneSession?.release() // free the YOLO model's memory when leaving the page
      if ('speechSynthesis' in window) window.speechSynthesis.cancel() // stop talking when leaving the page
    }
  }, [settings])

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-slate-100">Live Monitoring</h1>

      {/* Phone: camera on top, stats below. Laptop: camera left, stats right. */}
      <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <CameraView videoRef={videoRef} overlayRef={overlayRef} />

        <div className="flex flex-col gap-3">
          <CalibrationBanner signals={signals} onRecalibrate={() => (recalibrateRequested.current = true)} />
          <AlertBanner warning={banner} />
          <RiskRing signals={signals} />
          <StatusChip signals={signals} />

          {/* Demo panel: speed slider (Simulation source) and "Simulate phone" (Demo mode) */}
          {(settings.speedSource === 'simulation' || settings.demoMode) && (
            <div className="flex flex-col gap-3 rounded-xl border border-sky-900 bg-sky-950/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">Demo controls</p>
              {settings.speedSource === 'simulation' && (
                <label className="flex flex-col gap-1 text-sm text-slate-300">
                  Simulated speed: <span className="font-semibold text-slate-100">{simSpeed} km/h</span>
                  <input
                    type="range"
                    min={0}
                    max={MAX_SIM_SPEED}
                    value={simSpeed}
                    onChange={(e) => {
                      setSimSpeed(Number(e.target.value))
                      simSpeedRef.current = Number(e.target.value)
                    }}
                    className="accent-sky-400"
                  />
                </label>
              )}
              {settings.demoMode && (
                <label className="flex items-center justify-between text-sm text-slate-300">
                  Simulate phone detected
                  <input
                    type="checkbox"
                    checked={simulatePhone}
                    onChange={(e) => {
                      setSimulatePhone(e.target.checked)
                      simulatePhoneRef.current = e.target.checked
                    }}
                    className="h-5 w-5 accent-sky-400"
                  />
                </label>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <MetricTile
              label="EAR"
              value={signals.ear === null ? '--' : signals.ear.toFixed(2)}
              hint={`closed below ${signals.earThreshold.toFixed(2)}`}
            />
            <MetricTile label="Eyes closed" value={`${signals.closedSeconds.toFixed(1)} s`} hint={`drowsy at ${CONFIG.CLOSURE_SECONDS} s`} />
            <MetricTile label="PERCLOS" value={`${signals.perclos.toFixed(0)} %`} hint={`last ${CONFIG.PERCLOS_WINDOW_SECONDS} s`} />
            <MetricTile label="Drowsy events" value={String(signals.eyeClosureEvents)} />

            {/* Phase 2: yawning */}
            <MetricTile
              label="MAR"
              value={signals.mar === null ? '--' : signals.mar.toFixed(2)}
              hint={`yawn above ${signals.marThreshold.toFixed(2)}`}
            />
            <MetricTile
              label="Yawns"
              value={String(signals.yawnCount)}
              hint={`${signals.yawnsPer10Min} in last ${CONFIG.YAWN_RATE_WINDOW_MINUTES} min · last ${signals.lastYawnSeconds.toFixed(1)} s`}
            />

            {/* Phase 2: head direction + attention */}
            <MetricTile
              label="Head yaw / pitch"
              value={signals.yaw === null || signals.pitch === null ? '--' : `${signals.yaw.toFixed(0)}° / ${signals.pitch.toFixed(0)}°`}
              hint="yaw + = right · pitch + = up"
            />
            <MetricTile
              label="Looking"
              value={ATTENTION_LABELS[signals.attention]}
              hint={signals.offRoadSeconds > 0 ? `away for ${signals.offRoadSeconds.toFixed(1)} s` : 'at the road'}
            />
            <MetricTile
              label="Distractions"
              value={String(signals.distractionEvents)}
              hint={`longest ${signals.longestGlanceSeconds.toFixed(1)} s`}
            />
            <MetricTile label="Attention score" value={`${signals.attentionScore.toFixed(0)} %`} hint="time looking at the road" />

            {/* Phase 3: phone */}
            <MetricTile
              label="Phone"
              value={signals.phoneVisible ? 'visible' : 'none'}
              hint={
                signals.phoneSimulated
                  ? 'simulated (demo)'
                  : signals.phoneBox
                    ? `YOLO ${(signals.phoneBox.confidence * 100).toFixed(0)}%`
                    : PHONE_DETECTOR_LABELS[signals.phoneDetector]
              }
            />
            <MetricTile
              label="Phone use"
              value={String(signals.phoneUseEvents)}
              hint={signals.isPhoneUse ? `now · ${signals.phoneUseSeconds.toFixed(1)} s` : `last ${signals.phoneUseSeconds.toFixed(1)} s`}
            />

            {/* Phase 3: speed */}
            <MetricTile
              label="Speed"
              value={signals.speedKmh === null ? '--' : `${signals.speedKmh.toFixed(0)} km/h`}
              hint={`limit ${signals.speedLimitKmh} · ${signals.gpsStatus}`}
            />
            <MetricTile
              label="Overspeed"
              value={String(signals.overspeedEvents)}
              hint={`total ${signals.totalOverspeedSeconds.toFixed(0)} s`}
            />
            <MetricTile
              label="Distance"
              value={`${signals.distanceKm.toFixed(2)} km`}
              hint={`avg ${signals.avgSpeedKmh.toFixed(0)} · max ${signals.maxSpeedKmh.toFixed(0)} km/h`}
            />

            <MetricTile label="FPS" value={String(signals.fps)} />
            <MetricTile label="Model" value={modelStatus} />
          </div>
        </div>
      </div>
    </section>
  )
}

// Shows the calibration status and a button to repeat it.
function CalibrationBanner({ signals, onRecalibrate }: { signals: DriverSignals; onRecalibrate: () => void }) {
  const messages = {
    waiting: 'Waiting for your face to calibrate…',
    calibrating: `Calibrating — look at the road normally (${CONFIG.CALIBRATION_SECONDS} s)…`,
    done: `Calibrated · EAR limit ${signals.earThreshold.toFixed(2)} · MAR limit ${signals.marThreshold.toFixed(2)}`,
    failed: 'Calibration failed — using default limits. Face the camera and try again.',
  }
  const color = signals.calibration === 'failed' ? 'text-amber-400' : signals.calibration === 'done' ? 'text-emerald-400' : 'text-sky-400'

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2">
      <p className={`text-sm ${color}`}>{messages[signals.calibration]}</p>
      <button
        onClick={onRecalibrate}
        className="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-100 hover:bg-slate-700"
      >
        Recalibrate
      </button>
    </div>
  )
}

export default LiveMonitor
