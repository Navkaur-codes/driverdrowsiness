import type { DriverSignals } from '../core/signals'
import { CONFIG } from '../core/config'

// Big coloured label with the driver's current status.
const STYLES = {
  noface: { text: 'No face', className: 'bg-slate-800 text-slate-300' },
  open: { text: 'Awake', className: 'bg-emerald-500/15 text-emerald-400' },
  closed: { text: 'Eyes closed', className: 'bg-amber-500/15 text-amber-400' },
  yawning: { text: 'YAWNING', className: 'bg-amber-500/20 text-amber-300' },
  overspeed: { text: 'OVERSPEED!', className: 'bg-fuchsia-500/20 text-fuchsia-400 animate-pulse' },
  distracted: { text: 'DISTRACTED!', className: 'bg-orange-500/20 text-orange-400 animate-pulse' },
  phone: { text: 'PHONE!', className: 'bg-red-500/20 text-red-400 animate-pulse' },
  drowsy: { text: 'DROWSY!', className: 'bg-red-500/20 text-red-400 animate-pulse' },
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
    <div className={`rounded-xl px-4 py-3 text-center text-xl font-bold ${style.className}`}>{style.text}</div>
  )
}

export default StatusChip
