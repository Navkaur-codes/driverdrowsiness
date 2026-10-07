import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Square } from 'lucide-react'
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
import { loadSettings, type DriverSeat } from '../core/settings'
import { createRiskEngine } from '../core/riskEngine'
import { createWarningManager, announce } from '../core/warnings'
import { createTripLogger } from '../core/logger'
import { keepScreenOn } from '../core/wakeLock'
import { summarizeTrip } from '../core/tripStats'
import { createTripId, saveTrip } from '../core/tripStore'
import type { Trip } from '../core/trip'
import { CONFIG } from '../core/config'
import { gsap, useGSAP, whenMotionAllowed } from '../animations/motion'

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

  // Trip: the buttons set a command, the detection loop carries it out on its next tick
  const tripCommand = useRef<'start' | 'end' | null>(null)
  const [tripSeconds, setTripSeconds] = useState<number | null>(null) // null = no trip running
  const navigate = useNavigate()

  // Keep the screen on while this page is open (Settings → Keep screen on), so detection never stops
  useEffect(() => {
    if (!settings.keepScreenOn) return
    return keepScreenOn()
  }, [settings.keepScreenOn])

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
    // Ends and saves a running trip; set up once the models are loaded (used when leaving the page)
    let finishTrip: ((openReport: boolean) => void) | null = null
    const saveOnPageHide = () => finishTrip?.(false) // phone: tab closed, app switched away, reload
    window.addEventListener('pagehide', saveOnPageHide)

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

        // Monitors are recreated (all counters back to 0) when a trip starts
        let eyeMonitor = createEyeMonitor()
        let yawnMonitor = createYawnMonitor()
        let attentionMonitor = createAttentionMonitor()
        const calibrator = createCalibrator()
        let phoneUseMonitor = createPhoneUseMonitor()
        let speedMonitor = createSpeedMonitor()
        let riskEngine = createRiskEngine()
        let warningManager = createWarningManager()
        const current = createEmptySignals() // updated every frame, copied to React a few times per second

        // The running trip (null = just monitoring, nothing recorded)
        let trip: { logger: ReturnType<typeof createTripLogger>; startMs: number; startedAt: Date } | null = null

        function startTrip(now: number) {
          eyeMonitor = createEyeMonitor()
          yawnMonitor = createYawnMonitor()
          attentionMonitor = createAttentionMonitor()
          phoneUseMonitor = createPhoneUseMonitor()
          speedMonitor = createSpeedMonitor()
          riskEngine = createRiskEngine()
          warningManager = createWarningManager()
          const { phoneDetector, fps } = current
          Object.assign(current, createEmptySignals(), { phoneDetector, fps }) // counters back to 0
          calibrator.start(now) // fresh 3 s calibration at the start of every trip
          trip = { logger: createTripLogger(current, now), startMs: now, startedAt: new Date() }
          setTripSeconds(0)
        }

        // End the trip: summary -> save to History -> (optionally) open its report
        finishTrip = (openReport: boolean) => {
          if (!trip) return
          const now = performance.now()
          const recording = trip.logger.finish(current, now)
          const result: Trip = {
            id: createTripId(),
            startedAt: trip.startedAt.toISOString(),
            endedAt: new Date().toISOString(),
            settings: { speedLimitKmh: settings.speedLimitKmh, speedSource: settings.speedSource },
            calibration: { state: current.calibration, earThreshold: current.earThreshold, marThreshold: current.marThreshold },
            ...recording,
            summary: summarizeTrip(recording),
          }
          trip = null
          const saved = saveTrip(result)
          if (!saved) console.warn('Trip could not be saved to History (storage full or blocked)')
          if (openReport) {
            setTripSeconds(null)
            // The trip is passed along too, so the report works even if saving failed
            navigate(`/report/${result.id}`, { state: { trip: result, saved } })
          }
        }
        let phoneBoxes: PhoneBox[] = [] // latest YOLO result, reused between YOLO runs
        let lastPhoneSeenAt = -Infinity // time of the last YOLO run that found a phone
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

          // Start / End Trip buttons (checked every tick, even if the camera has no new frame)
          if (tripCommand.current === 'start' && !trip) startTrip(now)
          if (tripCommand.current === 'end') {
            tripCommand.current = null
            if (trip) {
              finishTrip?.(true)
              return // the page is changing to the report
            }
          }
          tripCommand.current = null

          // Only process when the camera has a NEW frame
          if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime
            frames++

            // 1) Face -> 2) raw measurements: EAR, MAR, head angles
            const face = detectDriverFace(tracker, video, now, settings.driverSeat)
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
            // While calibrating, the personal EAR limit is not known yet: the fixed 0.3 can be above a
            // phone camera's normal open-eye EAR (false DROWSY!), so the eyes are judged only afterwards.
            const calibrating = calibrator.getState() === 'calibrating'
            const pose = rawPose ? relativePose(rawPose, calibration.neutralPose) : null
            // Head turned far left/right: the far eye is hidden, so EAR is not reliable (false "closed").
            // The eyes are not judged then; the turn itself is caught by the attention check below.
            const headTurned = pose !== null && Math.abs(pose.yaw) > CONFIG.EYE_CHECK_MAX_YAW_DEG
            const eyes = eyeMonitor.update(calibrating || headTurned ? null : ear, now, calibration.earThreshold)
            const yawn = yawnMonitor.update(mar, now, calibration.marThreshold)
            // Same for head direction: the "road" position is not known yet while calibrating, so a face
            // counts as looking at the road (the driver is asked to). No face still counts as away.
            const attentionPose = calibrating && pose ? { yaw: 0, pitch: 0, roll: 0 } : pose
            const attention = attentionMonitor.update(attentionPose, now)

            // 5) YOLO phone detection: only every PHONE_DETECT_INTERVAL_MS, and never two runs at once.
            //    In between, the last result is reused.
            if (phoneSession && !phoneBusy && now - lastPhoneRun >= CONFIG.PHONE_DETECT_INTERVAL_MS) {
              phoneBusy = true
              lastPhoneRun = now
              detectObjects(phoneSession, video)
                .then((boxes) => {
                  phoneBoxes = boxes
                  if (boxes.length > 0) lastPhoneSeenAt = performance.now()
                })
                .catch((error) => console.error('YOLO detection failed', error))
                .finally(() => (phoneBusy = false))
            }
            // Phone-use rule: phone (YOLO or demo switch) + looking away + time
            // (a phone seen in the last PHONE_HOLD_MS still counts, so one missed YOLO run does not reset the timer)
            const phoneSeenRecently = now - lastPhoneSeenAt <= CONFIG.PHONE_HOLD_MS
            const phoneVisible = phoneSeenRecently || simulatePhoneRef.current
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

            // 10) Trip recording (only while a trip is running)
            trip?.logger.update(current, now)

            // Copy to React state only a few times per second
            if (now - lastUiUpdate > 1000 / CONFIG.UI_UPDATES_PER_SECOND) {
              lastUiUpdate = now
              setSignals({ ...current })
              if (trip) setTripSeconds((now - trip.startMs) / 1000)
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
      finishTrip?.(false) // leaving the Live page during a trip: save it (no navigation)
      window.removeEventListener('pagehide', saveOnPageHide)
      stopped = true
      cancelAnimationFrame(frameId)
      clearTimeout(bannerTimer)
      phoneSession?.release() // free the YOLO model's memory when leaving the page
      if ('speechSynthesis' in window) window.speechSynthesis.cancel() // stop talking when leaving the page
    }
  }, [settings, navigate])

  // Entrance animation (once, when the page opens): the camera, the driver panel and the tile groups
  // (everything marked data-enter) fade and slide up one after another. Skipped with "reduce motion".
  const pageRef = useRef<HTMLElement>(null)
  useGSAP(
    () =>
      whenMotionAllowed(() => {
        const items = gsap.utils.selector(pageRef)('[data-enter]')
        // Hide ALL items first, then bring them in one by one. (With gsap.from + stagger, only the first
        // item was hidden at once; the others would show, vanish and fade in again = a flicker.)
        gsap.set(items, { y: 14, opacity: 0 })
        gsap.to(items, {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity', // leave no inline styles behind (the panel is sticky)
        })
      }),
    { scope: pageRef },
  )

  return (
    <section ref={pageRef} className="flex flex-col gap-4">
      {/* Hidden on phones to save height (the "Live" tab in the bottom menu already shows the page) */}
      <div className="hidden items-end justify-between md:flex">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Live Monitoring</h1>
        <SystemLine fps={signals.fps} modelStatus={modelStatus} seat={settings.driverSeat} />
      </div>

      {/* Phone: one column — camera, driver panel, then the detail tiles.
          Laptop: camera top-left with the detail tiles below it; the driver panel on the right
          spans both rows (md:row-span-2), so the right side is no longer one long list. */}
      <div className="grid gap-4 md:grid-cols-[1.7fr_1fr] md:items-start">
        <div data-enter>
          <CameraView videoRef={videoRef} overlayRef={overlayRef} />
        </div>

        {/* Driver panel. On a laptop it stays in view (sticky) while the tiles are scrolled. */}
        <div data-enter className="flex flex-col gap-3 md:sticky md:top-4 md:row-span-2">
          <TripBar
            seconds={tripSeconds}
            ready={modelStatus === 'ready'}
            onStart={() => (tripCommand.current = 'start')}
            onEnd={() => (tripCommand.current = 'end')}
          />
          <CalibrationBanner signals={signals} onRecalibrate={() => (recalibrateRequested.current = true)} />
          {/* What the driver must see at a glance. On a phone this group moves up to just below the
              camera (order-first), so it is visible without scrolling. Laptop order is unchanged. */}
          <div className="order-first flex flex-col gap-3 md:order-none">
            <AlertBanner warning={banner} />
            <RiskRing signals={signals} />
            <StatusChip signals={signals} />
          </div>

          {/* Demo panel: speed slider (Simulation source) and "Simulate phone" (Demo mode) */}
          {(settings.speedSource === 'simulation' || settings.demoMode) && (
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-faint bg-card p-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Demo controls</p>
              {settings.speedSource === 'simulation' && (
                <label className="flex flex-col gap-1 text-sm text-ink-soft">
                  Simulated speed: <span className="font-mono font-semibold text-ink">{simSpeed} km/h</span>
                  <input
                    type="range"
                    min={0}
                    max={MAX_SIM_SPEED}
                    value={simSpeed}
                    onChange={(e) => {
                      setSimSpeed(Number(e.target.value))
                      simSpeedRef.current = Number(e.target.value)
                    }}
                    className="accent-[#17181b]"
                  />
                </label>
              )}
              {settings.demoMode && (
                <label className="flex items-center justify-between text-sm text-ink-soft">
                  Simulate phone detected
                  <input
                    type="checkbox"
                    checked={simulatePhone}
                    onChange={(e) => {
                      setSimulatePhone(e.target.checked)
                      simulatePhoneRef.current = e.target.checked
                    }}
                    className="h-5 w-5 accent-[#17181b]"
                  />
                </label>
              )}
            </div>
          )}
        </div>

        {/* Detail tiles, in groups */}
        <div className="flex flex-col gap-4">
          {/* Phase 1 + 2: eyes and mouth */}
          <TileGroup title="Fatigue · eyes and mouth" cols="grid-cols-2 sm:grid-cols-3">
            <MetricTile
              label="EAR"
              value={signals.ear === null ? '--' : signals.ear.toFixed(2)}
              hint={`closed below ${signals.earThreshold.toFixed(2)}`}
            />
            <MetricTile label="Eyes closed" value={`${signals.closedSeconds.toFixed(1)} s`} hint={`drowsy at ${CONFIG.CLOSURE_SECONDS} s`} />
            <MetricTile label="PERCLOS" value={`${signals.perclos.toFixed(0)} %`} hint={`last ${CONFIG.PERCLOS_WINDOW_SECONDS} s`} />
            <MetricTile label="Drowsy events" value={String(signals.eyeClosureEvents)} />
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
          </TileGroup>

          {/* Phase 2: head direction + attention */}
          <TileGroup title="Attention · head direction" cols="grid-cols-2 sm:grid-cols-4">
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
          </TileGroup>

          {/* Phase 3: phone + speed, side by side on wider screens */}
          <div className="grid gap-4 sm:grid-cols-[2fr_3fr]">
            <TileGroup title="Phone" cols="grid-cols-2">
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
            </TileGroup>
            <TileGroup title="Speed" cols="grid-cols-2 sm:grid-cols-3">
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
            </TileGroup>
          </div>

          {/* FPS + model status (on a laptop this is shown next to the page title instead) */}
          <div className="md:hidden">
            <SystemLine fps={signals.fps} modelStatus={modelStatus} seat={settings.driverSeat} />
          </div>
        </div>
      </div>
    </section>
  )
}

// A titled group of metric tiles. `cols` = the Tailwind grid-column classes for this group.
function TileGroup({ title, cols, children }: { title: string; cols: string; children: React.ReactNode }) {
  return (
    <div data-enter className="flex flex-col gap-2">
      <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
        {title}
        <span className="h-px flex-1 bg-line" />
      </p>
      <div className={`grid gap-2 ${cols}`}>{children}</div>
    </div>
  )
}

// Small technical status: frames per second, the face model state and which face is followed.
function SystemLine({ fps, modelStatus, seat }: { fps: number; modelStatus: string; seat: DriverSeat }) {
  const seatText = seat === 'auto' ? 'closest face' : `${seat} seat`
  return (
    <p className="font-mono text-xs text-muted">
      {fps} FPS · face model {modelStatus} · driver: {seatText}
    </p>
  )
}

// Start / End Trip button with the trip timer.
type TripBarProps = { seconds: number | null; ready: boolean; onStart: () => void; onEnd: () => void }

function TripBar({ seconds, ready, onStart, onEnd }: TripBarProps) {
  if (seconds === null) {
    return (
      <button
        onClick={onStart}
        disabled={!ready}
        className="flex items-center justify-center gap-2 rounded-lg bg-ok px-4 py-3 font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        <Play size={18} /> Start Trip
      </button>
    )
  }
  const minutes = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-ok/30 bg-ok/10 px-4 py-2">
      <span className="flex items-center gap-2 text-sm font-medium text-ok">
        <span className="h-2.5 w-2.5 motion-safe:animate-pulse rounded-full bg-crit" />
        Trip running <span className="font-mono">{String(minutes).padStart(2, '0')}:{String(secs).padStart(2, '0')}</span>
      </span>
      <button onClick={onEnd} className="flex items-center gap-2 rounded-md bg-crit px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">
        <Square size={14} /> End Trip
      </button>
    </div>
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
  const color = signals.calibration === 'failed' ? 'text-warn' : signals.calibration === 'done' ? 'text-ok' : 'text-signal'

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3 py-2">
      <p className={`text-sm ${color}`}>{messages[signals.calibration]}</p>
      <button
        onClick={onRecalibrate}
        className="shrink-0 rounded-md bg-sunk px-3 py-1.5 text-xs font-medium text-ink hover:bg-line"
      >
        Recalibrate
      </button>
    </div>
  )
}

export default LiveMonitor
