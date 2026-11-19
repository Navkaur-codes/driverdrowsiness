import { useRef } from 'react'
import type { DriverSignals, RiskFactor, RiskLevel } from '../core/signals'
import { CONFIG } from '../core/config'
import { gsap, useGSAP, motionAllowed } from '../animations/motion'

const LEVEL_COLORS: Record<RiskLevel, string> = {
  LOW: '#2e9a5c', // green
  MEDIUM: '#e0a500', // amber
  HIGH: '#e2661a', // orange
  CRITICAL: '#d1311f', // red
}

const FACTOR_LABELS: Record<RiskFactor, string> = {
  drowsy: 'Drowsiness',
  phone: 'Phone use',
  overspeed: 'Overspeed',
  distraction: 'Looking away',
  yawn: 'Yawning',
}

const FACTORS: RiskFactor[] = ['drowsy', 'phone', 'overspeed', 'distraction', 'yawn']

// Order of the levels, to know if the risk went up or down
const LEVEL_RANK: Record<RiskLevel, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 }

// Score range of each level: LOW 0–24, MEDIUM 25–49, HIGH 50–74, CRITICAL 75–100
const LEVEL_BANDS: Record<RiskLevel, [number, number]> = {
  LOW: [0, CONFIG.RISK_MEDIUM_FROM - 1],
  MEDIUM: [CONFIG.RISK_MEDIUM_FROM, CONFIG.RISK_HIGH_FROM - 1],
  HIGH: [CONFIG.RISK_HIGH_FROM, CONFIG.RISK_CRITICAL_FROM - 1],
  CRITICAL: [CONFIG.RISK_CRITICAL_FROM, 100],
}

// The shown level has hysteresis (1 s to rise, 3 s to fall), but the score changes every frame.
// So the ring could say "HIGH" with a nearly empty arc. For DISPLAY only, keep the score inside the
// shown level's range. Logs and trip data still use the real score.
function scoreInLevelBand(score: number, level: RiskLevel): number {
  const [min, max] = LEVEL_BANDS[level]
  return Math.min(max, Math.max(min, Math.round(score)))
}

// Circular risk gauge: score 0–100, level colour, main reason, and points from each factor.
function RiskRing({ signals }: { signals: DriverSignals }) {
  const { riskScore, riskLevel, topFactor, riskPoints } = signals
  const color = LEVEL_COLORS[riskLevel]
  const shownScore = scoreInLevelBand(riskScore, riskLevel)

  // Animation when the level changes (not on every frame): the ring pulses when the risk goes UP,
  // and the level word eases in. The arc length and colour already change smoothly with CSS.
  const ringRef = useRef<HTMLDivElement>(null) // wrapper around the SVG (the SVG itself is rotated by CSS)
  const levelRef = useRef<HTMLParagraphElement>(null)
  const previousLevel = useRef(riskLevel)
  useGSAP(
    () => {
      const before = previousLevel.current
      previousLevel.current = riskLevel
      if (before === riskLevel || !motionAllowed()) return
      const wentUp = LEVEL_RANK[riskLevel] > LEVEL_RANK[before]
      if (wentUp) {
        gsap.fromTo(ringRef.current, { scale: 1.12 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)', clearProps: 'transform' })
      }
      gsap.fromTo(
        levelRef.current,
        { y: wentUp ? -8 : 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out', clearProps: 'transform,opacity' },
      )
    },
    { dependencies: [riskLevel] },
  )

  // SVG circle progress: the coloured arc length is proportional to the score
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const filled = (shownScore / 100) * circumference

  return (
    <div className="flex items-center gap-4 rounded-lg border border-line bg-card p-3">
      <div ref={ringRef} className="shrink-0">
        <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0 -rotate-90" role="img" aria-label={`Risk ${riskLevel}, score ${shownScore}`}>
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#ebe8e1" strokeWidth="10" />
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
          <text x="50" y="50" transform="rotate(90 50 50)" textAnchor="middle" dominantBaseline="central" fill="#17181b" fontSize="24" fontWeight="700" fontFamily="ui-monospace, Consolas, monospace">
            {shownScore}
          </text>
        </svg>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Risk level</p>
        <p ref={levelRef} className="text-2xl font-bold tracking-tight" style={{ color }}>
          {riskLevel}
        </p>
        <p className="text-xs text-muted">
          Main risk: <span className="font-medium text-ink">{topFactor ? FACTOR_LABELS[topFactor] : 'none'}</span>
        </p>

        {/* Points from each factor (out of its maximum) */}
        <div className="mt-1 flex flex-col gap-1">
          {FACTORS.map((f) => (
            <div key={f} className="flex items-center gap-2 text-[11px] text-muted">
              <span className="w-20 shrink-0">{FACTOR_LABELS[f]}</span>
              <div className="h-1.5 flex-1 rounded bg-sunk">
                <div
                  className="h-1.5 rounded"
                  style={{ width: `${Math.min(100, (riskPoints[f] / CONFIG.RISK_POINTS[f]) * 100)}%`, backgroundColor: color }}
                />
              </div>
              <span className="w-6 text-right font-mono tabular-nums">{Math.round(riskPoints[f])}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default RiskRing
