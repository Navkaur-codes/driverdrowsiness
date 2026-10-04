import type { DriverSignals, RiskFactor, RiskLevel } from '../core/signals'
import { CONFIG } from '../core/config'

const LEVEL_COLORS: Record<RiskLevel, string> = {
  LOW: '#34d399', // green
  MEDIUM: '#fbbf24', // amber
  HIGH: '#fb923c', // orange
  CRITICAL: '#f87171', // red
}

const FACTOR_LABELS: Record<RiskFactor, string> = {
  drowsy: 'Drowsiness',
  phone: 'Phone use',
  overspeed: 'Overspeed',
  distraction: 'Looking away',
  yawn: 'Yawning',
}

const FACTORS: RiskFactor[] = ['drowsy', 'phone', 'overspeed', 'distraction', 'yawn']

// Circular risk gauge: score 0–100, level colour, main reason, and points from each factor.
function RiskRing({ signals }: { signals: DriverSignals }) {
  const { riskScore, riskLevel, topFactor, riskPoints } = signals
  const color = LEVEL_COLORS[riskLevel]

  // SVG circle progress: the coloured arc length is proportional to the score
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const filled = (Math.min(100, riskScore) / 100) * circumference

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0 -rotate-90" role="img" aria-label={`Risk ${riskLevel}, score ${Math.round(riskScore)}`}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#1e293b" strokeWidth="10" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          style={{ transition: 'stroke-dasharray 0.3s, stroke 0.3s' }}
        />
        <text x="50" y="50" transform="rotate(90 50 50)" textAnchor="middle" dominantBaseline="central" fill="#f1f5f9" fontSize="24" fontWeight="700">
          {Math.round(riskScore)}
        </text>
      </svg>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-xs uppercase tracking-wide text-slate-400">Risk level</p>
        <p className="text-2xl font-bold" style={{ color }}>
          {riskLevel}
        </p>
        <p className="text-xs text-slate-400">
          Main risk: <span className="text-slate-200">{topFactor ? FACTOR_LABELS[topFactor] : 'none'}</span>
        </p>

        {/* Points from each factor (out of its maximum) */}
        <div className="mt-1 flex flex-col gap-1">
          {FACTORS.map((f) => (
            <div key={f} className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="w-20 shrink-0">{FACTOR_LABELS[f]}</span>
              <div className="h-1.5 flex-1 rounded bg-slate-800">
                <div
                  className="h-1.5 rounded"
                  style={{ width: `${Math.min(100, (riskPoints[f] / CONFIG.RISK_POINTS[f]) * 100)}%`, backgroundColor: color }}
                />
              </div>
              <span className="w-6 text-right tabular-nums">{Math.round(riskPoints[f])}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default RiskRing
