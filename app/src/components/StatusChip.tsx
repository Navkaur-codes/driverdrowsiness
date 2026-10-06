import type { DriverSignals } from '../core/signals'
import { CONFIG } from '../core/config'

// Big coloured label with the driver's current status.
const STYLES = {
  // Calm states: light tint. Dangerous states: solid colour with white text, so they stand out at a glance.
  noface: { text: 'No face', className: 'border border-line bg-sunk text-muted' },
  open: { text: 'Awake', className: 'border border-ok/30 bg-ok/10 text-ok' },
  closed: { text: 'Eyes closed', className: 'border border-warn/30 bg-warn/10 text-warn' },
  yawning: { text: 'YAWNING', className: 'border border-warn/30 bg-warn/15 text-warn' },
  overspeed: { text: 'OVERSPEED!', className: 'bg-high text-white motion-safe:animate-pulse' },
  distracted: { text: 'DISTRACTED!', className: 'bg-high text-white motion-safe:animate-pulse' },
  phone: { text: 'PHONE!', className: 'bg-crit text-white motion-safe:animate-pulse' },
  drowsy: { text: 'DROWSY!', className: 'bg-crit text-white motion-safe:animate-pulse' },
}

// When several things happen at once, show the most serious one first.
// (Phase 4's risk engine will combine them into one risk level.)
function pickStatus(s: DriverSignals): keyof typeof STYLES {
  if (s.faceDetected && s.eyeState === 'drowsy') return 'drowsy'
  if (s.isPhoneUse) return 'phone'
  if (s.offRoadSeconds >= CONFIG.DISTRACTION_SECONDS) return 'distracted'
  if (s.isOverspeed) return 'overspeed'
  if (!s.faceDetected) return 'noface'
  if (s.isYawning) return 'yawning'
  if (s.eyeState === 'closed') return 'closed'
  return 'open'
}

function StatusChip({ signals }: { signals: DriverSignals }) {
  const style = STYLES[pickStatus(signals)]
  return (
    <div className={`rounded-lg px-4 py-3 text-center text-xl font-bold tracking-tight ${style.className}`}>{style.text}</div>
  )
}

export default StatusChip
