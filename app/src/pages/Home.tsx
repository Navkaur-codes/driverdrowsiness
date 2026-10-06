import { Link } from 'react-router-dom'
import { ArrowRight, Eye, Smartphone, Gauge, ShieldAlert } from 'lucide-react'
import { CONFIG } from '../core/config'

const features = [
  { icon: Eye, title: 'Fatigue & attention', text: 'Eye closure, yawning and head direction using MediaPipe.' },
  { icon: Smartphone, title: 'Phone detection', text: 'Pretrained YOLO spots a phone while you look away.' },
  { icon: Gauge, title: 'Speed monitoring', text: 'GPS speed compared with your speed limit.' },
  { icon: ShieldAlert, title: 'Risk & warnings', text: 'One combined risk level with voice warnings.' },
]

// The four risk levels with their score ranges (from config.ts), shown as a quick legend.
const levels = [
  { name: 'LOW', range: `0–${CONFIG.RISK_MEDIUM_FROM - 1}`, text: 'Normal driving', color: '#2e9a5c' },
  { name: 'MEDIUM', range: `${CONFIG.RISK_MEDIUM_FROM}–${CONFIG.RISK_HIGH_FROM - 1}`, text: 'Early warning signs', color: '#e0a500' },
  { name: 'HIGH', range: `${CONFIG.RISK_HIGH_FROM}–${CONFIG.RISK_CRITICAL_FROM - 1}`, text: 'A serious hazard right now', color: '#e2661a' },
  { name: 'CRITICAL', range: `${CONFIG.RISK_CRITICAL_FROM}–100`, text: 'Several hazards at once', color: '#d1311f' },
]

// Start page. Phone: one column. Laptop: introduction on the left, risk-level legend on the right,
// and the four parts of the system in one row below.
function Home() {
  return (
    <section className="flex flex-col gap-8 md:gap-10 md:pt-6">
      <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-12">
        {/* Introduction */}
        <div className="flex flex-col gap-5">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-signal">
            <span className="h-2 w-2 rotate-45 bg-signal" /> Driver safety monitor
          </p>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-ink md:text-6xl">
            Keep your eyes
            <br />
            on the road.
          </h1>
          <p className="max-w-md text-base text-ink-soft md:text-lg">
            DriveSafe AI watches for drowsiness, distraction, phone use and overspeeding, combines them into one risk
            level and warns you by voice. It runs in the browser on your phone or laptop.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/live"
              className="flex items-center gap-2 rounded-md bg-ink px-5 py-3 font-semibold text-white hover:bg-ink-soft"
            >
              Start Monitoring <ArrowRight size={18} />
            </Link>
            <Link
              to="/history"
              className="rounded-md border border-line bg-card px-5 py-3 font-semibold text-ink hover:border-faint"
            >
              Trip history
            </Link>
          </div>
          <p className="text-xs text-faint">Video is processed on this device · nothing is uploaded</p>
        </div>

        {/* Risk-level legend */}
        <div className="rounded-lg border border-line bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Risk levels · score 0–100</p>
          <ul className="mt-4 flex flex-col">
            {levels.map((level) => (
              <li key={level.name} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0 first:pt-0">
                <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: level.color }} />
                <span className="w-20 font-bold tracking-tight" style={{ color: level.color }}>
                  {level.name}
                </span>
                <span className="flex-1 text-sm text-ink-soft">{level.text}</span>
                <span className="font-mono text-sm text-faint tabular-nums">{level.range}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* The four parts of the system */}
      <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="flex flex-col gap-2 bg-card p-5">
            <div className="flex items-center justify-between">
              <Icon className="text-ink" size={22} />
              <span className="font-mono text-xs text-faint">0{i + 1}</span>
            </div>
            <h2 className="mt-2 font-semibold text-ink">{title}</h2>
            <p className="text-sm text-muted">{text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Home
