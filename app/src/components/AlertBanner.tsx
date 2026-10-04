import { Volume2, AlertTriangle } from 'lucide-react'
import type { Warning } from '../core/signals'

// Shows the text of the latest warning (also the fallback when the device cannot speak).
function AlertBanner({ warning }: { warning: Warning | null }) {
  if (!warning) return null
  const urgent = warning.type === 'critical' || warning.type === 'drowsy' || warning.escalated

  return (
    <div
      role="alert"
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${
        urgent ? 'border-red-500/60 bg-red-500/15 text-red-200' : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
      }`}
    >
      {urgent ? <AlertTriangle size={20} className="shrink-0" /> : <Volume2 size={20} className="shrink-0" />}
      <span>{warning.message}</span>
    </div>
  )
}

export default AlertBanner
