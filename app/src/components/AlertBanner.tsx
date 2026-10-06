import { useRef, useState } from 'react'
import { Volume2, AlertTriangle } from 'lucide-react'
import type { Warning } from '../core/signals'
import { gsap, useGSAP, motionAllowed } from '../animations/motion'

// Shows the text of the latest warning (also the fallback when the device cannot speak).
// It slides in when a warning arrives and slides out when the page clears it.
function AlertBanner({ warning }: { warning: Warning | null }) {
  // The warning on screen. It stays a little longer than `warning` so the slide-out can finish.
  const [shown, setShown] = useState<Warning | null>(warning)
  const ref = useRef<HTMLDivElement>(null)

  // A new warning replaces the one on screen straight away (React's "adjust state during render" pattern)
  if (warning && warning !== shown) setShown(warning)

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      gsap.killTweensOf(el) // stop a slide-out that may still be running
      if (warning) {
        // Slide in from above
        if (motionAllowed()) gsap.fromTo(el, { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' })
      } else {
        // Slide out, then remove it. With reduced motion the duration is 0, so it is removed at once.
        gsap.to(el, { y: -8, opacity: 0, duration: motionAllowed() ? 0.25 : 0, ease: 'power1.in', onComplete: () => setShown(null) })
      }
    },
    { dependencies: [warning] },
  )

  if (!shown) return null
  const urgent = shown.type === 'critical' || shown.type === 'drowsy' || shown.escalated

  return (
    <div
      ref={ref}
      role="alert"
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-semibold ${
        urgent ? 'border-crit bg-crit text-white' : 'border-warn/40 border-l-4 border-l-warn bg-card text-ink'
      }`}
    >
      {urgent ? <AlertTriangle size={20} className="shrink-0" /> : <Volume2 size={20} className="shrink-0" />}
      <span>{shown.message}</span>
    </div>
  )
}

export default AlertBanner
