import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Eye, Smartphone, Gauge, ShieldAlert } from 'lucide-react'
import { CONFIG } from '../core/config'
import { gsap, useGSAP, whenMotionAllowed } from '../animations/motion'

// tech = what each part really uses (small monospace line at the bottom of the card)
const features = [
  { icon: Eye, title: 'Fatigue & attention', text: 'Eye closure, yawning and head direction using MediaPipe.', tech: 'EAR · PERCLOS · MAR · head pose' },
  { icon: Smartphone, title: 'Phone detection', text: 'Pretrained YOLO spots a phone while you look away.', tech: 'YOLO11n · ONNX · on device' },
  { icon: Gauge, title: 'Speed monitoring', text: 'Simulated speed compared with your speed limit.', tech: 'speed slider · limit + 5 km/h · 3 s' },
  { icon: ShieldAlert, title: 'Risk & warnings', text: 'One combined risk level with voice warnings.', tech: 'LOW → CRITICAL · voice' },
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
  // Entrance: the four feature cards fade and slide up one after another (skipped with "reduce motion").
  const cardsRef = useRef<HTMLDivElement>(null)
  useGSAP(
    () =>
      whenMotionAllowed(() => {
        const cards = gsap.utils.selector(cardsRef)('[data-card]')
        gsap.set(cards, { y: 16, opacity: 0 }) // hide all first, so none flickers before its turn
        gsap.to(cards, { y: 0, opacity: 1, duration: 0.45, stagger: 0.08, delay: 0.1, ease: 'power2.out', clearProps: 'transform,opacity' })
      }),
    { scope: cardsRef },
  )

  return (
    // Laptop: everything fits on one screen (no scrolling) down to ~660 px of visible height.
    <section className="flex flex-col gap-8 md:gap-10">
      <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-12">
        {/* Introduction */}
        <div className="flex flex-col gap-5">
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-ink md:text-6xl">
            Keep your eyes
            <br />
            on the road.
          </h1>
          <p className="max-w-md text-base text-ink-soft md:text-lg">
            DriveSafe watches for drowsiness, distraction, phone use and overspeeding, combines them into one risk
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

      {/* The four parts of the system. Hover (laptop): an orange line grows along the top, the icon tile
          turns ink and the number turns orange — CSS only, and no movement with "reduce motion". */}
      <div ref={cardsRef} className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text, tech }, i) => (
          <div key={title} data-card className="group relative flex flex-col gap-2 bg-card p-5 md:py-4 transition-colors duration-200 hover:bg-paper">
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-signal transition-transform duration-300 ease-out group-hover:scale-x-100 motion-reduce:transition-none" />
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-ink transition-colors duration-200 group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                <Icon size={20} />
              </span>
              <h2 className="flex-1 font-semibold text-ink">{title}</h2>
              <span className="font-mono text-xs text-faint transition-colors duration-200 group-hover:text-signal">0{i + 1}</span>
            </div>
            <p className="text-sm text-muted">{text}</p>
            <p className="mt-auto border-t border-line pt-3 font-mono text-[11px] text-faint">{tech}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Home
