import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Download, FileJson, FileText, ShieldCheck, AlertTriangle } from 'lucide-react'
import MetricTile from '../components/MetricTile'
import { RiskChart, EventChart, EarMarChart } from '../components/TripCharts'
import { getTrip, loadTrips, tripToCsv, tripToJson, tripFileName, downloadFile } from '../core/tripStore'
import { formatClock, formatDateTime, formatDuration } from '../core/format'
import type { Trip, TripEventType } from '../core/trip'
import type { RiskFactor, RiskLevel } from '../core/signals'
import { gsap, useGSAP, whenMotionAllowed, countUp } from '../animations/motion'

const FACTOR_LABELS: Record<RiskFactor, string> = {
  drowsy: 'Drowsiness',
  phone: 'Phone use',
  overspeed: 'Overspeed',
  distraction: 'Looking away',
  yawn: 'Yawning',
}

const EVENT_LABELS: Record<TripEventType, string> = {
  eye_closure: 'Eye closure',
  drowsiness: 'Drowsiness',
  yawn: 'Yawn',
  distraction: 'Distraction',
  phone_use: 'Phone use',
  overspeed: 'Overspeed',
  warning: 'Warning',
}

const LEVEL_COLORS: Record<RiskLevel, string> = { LOW: '#2e9a5c', MEDIUM: '#e0a500', HIGH: '#e2661a', CRITICAL: '#d1311f' }

// Which trip to show: the one just finished (passed by End Trip), one from History by id,
// or — on plain /report — the most recent saved trip.
function useTrip(): { trip: Trip | null; notSaved: boolean } {
  const { id } = useParams()
  const state = useLocation().state as { trip?: Trip; saved?: boolean } | null
  const [result] = useState(() => {
    if (state?.trip && (!id || state.trip.id === id)) return { trip: state.trip, notSaved: state.saved === false }
    return { trip: id ? getTrip(id) : (loadTrips()[0] ?? null), notSaved: false }
  })
  return result
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-ok'
  if (score >= 50) return 'text-warn'
  return 'text-crit'
}

// Small ring in place of the old shield icon: it fills up to the safety score (0–100), in the score's colour.
const RING_RADIUS = 20
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

function ScoreRing({ score }: { score: number }) {
  return (
    <div className={`relative h-12 w-12 shrink-0 ${scoreColor(score)}`}>
      <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
        <circle cx="24" cy="24" r={RING_RADIUS} fill="none" stroke="#ebe8e1" strokeWidth="5" />
        {/* The coloured arc: dash offset hides the part above the score. Starts at the top (rotate -90). */}
        <circle
          data-score-arc
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - score / 100)}
          transform="rotate(-90 24 24)"
        />
      </svg>
      <ShieldCheck size={18} className="absolute inset-0 m-auto" />
    </div>
  )
}

function TripReport() {
  const { trip, notSaved } = useTrip()

  // When the report opens: every number counts up from 0 and the score ring draws itself.
  // Skipped with "reduce motion" (the final values are shown straight away).
  const pageRef = useRef<HTMLElement>(null)
  useGSAP(
    () =>
      whenMotionAllowed(() => {
        if (!pageRef.current) return // empty state: nothing to animate
        const q = gsap.utils.selector(pageRef)
        q('[data-value]').forEach((el) => countUp(el))
        gsap.from(q('[data-score-arc]'), { strokeDashoffset: RING_LENGTH, duration: 0.9, ease: 'power2.out', clearProps: 'strokeDashoffset' })
      }),
    { scope: pageRef },
  )

  // Printing / "Save as PDF" (PDF button or Ctrl+P) while the numbers are still counting up:
  // finish every running animation first, so the real values are printed (not 0 or a value in between).
  useEffect(() => {
    const finishAnimations = () => gsap.globalTimeline.getChildren(true, true, false).forEach((tween) => tween.progress(1))
    window.addEventListener('beforeprint', finishAnimations)
    return () => window.removeEventListener('beforeprint', finishAnimations)
  }, [])

  if (!trip) {
    return (
      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold text-ink">Trip Report</h1>
        <p className="text-muted">No trip to show yet. Start a trip on the Live page, then tap End Trip.</p>
        <Link to="/live" className="self-start rounded-md bg-ink px-4 py-2 font-semibold text-white hover:bg-ink-soft">
          Go to Live
        </Link>
      </section>
    )
  }

  const s = trip.summary
  const problemEvents = trip.events.filter((e) => e.type !== 'warning')

  // PDF: the browser's own print window ("Save as PDF"), using the print layout in index.css (no extra library).
  // The page title is used as the suggested file name, so it is set to the trip's name while printing.
  function exportPdf(trip: Trip) {
    const previousTitle = document.title
    document.title = tripFileName(trip, 'pdf').replace(/\.pdf$/, '')
    window.addEventListener('afterprint', () => (document.title = previousTitle), { once: true })
    window.print()
  }

  return (
    <section ref={pageRef} className="flex flex-col gap-4">
      {/* Shown only on paper / in the PDF */}
      <p className="hidden border-b border-line pb-2 text-sm text-muted print:block">
        <b className="text-ink">DriveSafe</b> — Driver Drowsiness Detection System 2.0
      </p>

      {/* Title + export */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Trip Report</h1>
          <p className="text-sm text-muted">
            {formatDateTime(trip.startedAt)} · {formatDuration(s.durationSeconds)} · speed limit {trip.settings.speedLimitKmh} km/h
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button
            onClick={() => exportPdf(trip)}
            className="flex items-center gap-2 rounded-md bg-sunk px-3 py-2 text-sm text-ink hover:bg-line"
          >
            <FileText size={16} /> PDF
          </button>
          <button
            onClick={() => downloadFile(tripFileName(trip, 'csv'), tripToCsv(trip), 'text/csv')}
            className="flex items-center gap-2 rounded-md bg-sunk px-3 py-2 text-sm text-ink hover:bg-line"
          >
            <Download size={16} /> CSV
          </button>
          <button
            onClick={() => downloadFile(tripFileName(trip, 'json'), tripToJson(trip), 'application/json')}
            className="flex items-center gap-2 rounded-md bg-sunk px-3 py-2 text-sm text-ink hover:bg-line"
          >
            <FileJson size={16} /> JSON
          </button>
        </div>
      </div>

      {notSaved && (
        <p className="flex items-center gap-2 rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-sm text-warn">
          <AlertTriangle size={16} /> This trip could not be saved to History (browser storage full or blocked). Download it now if you need it.
        </p>
      )}

      {/* Main scores */}
      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
        <div className="flex items-center gap-4 rounded-lg border border-line bg-card p-4">
          <ScoreRing score={s.safetyScore} />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Safety score</p>
            <p data-value={String(s.safetyScore)} className={`font-mono text-5xl font-bold tracking-tight tabular-nums ${scoreColor(s.safetyScore)}`}>
              {s.safetyScore}
            </p>
            <p className="text-xs text-faint">
              100 − average risk {s.averageRisk} − event penalties {s.eventPenalty}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <MetricTile label="Main risk factor" value={s.mostSignificantFactor ? FACTOR_LABELS[s.mostSignificantFactor] : 'None'} />
          <MetricTile label="Attention score" value={`${s.attentionScore.toFixed(0)} %`} hint="time looking at the road" />
        </div>
      </div>

      {/* Time at each risk level */}
      <div className="rounded-lg border border-line bg-card p-3">
        <p className="mb-2 text-sm font-semibold text-ink">Time at each risk level</p>
        <div className="flex h-4 w-full overflow-hidden rounded">
          {(Object.keys(LEVEL_COLORS) as RiskLevel[]).map((level) => (
            <div key={level} style={{ width: `${s.levelPercent[level]}%`, backgroundColor: LEVEL_COLORS[level] }} title={`${level} ${s.levelPercent[level]}%`} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {(Object.keys(LEVEL_COLORS) as RiskLevel[]).map((level) => (
            <span key={level} className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: LEVEL_COLORS[level] }} />
              {level} {s.levelPercent[level]}%
            </span>
          ))}
        </div>
      </div>

      {/* Trip statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricTile label="Duration" value={formatDuration(s.durationSeconds)} />
        <MetricTile label="Distance" value={`${s.distanceKm.toFixed(2)} km`} />
        <MetricTile label="Average speed" value={`${s.avgSpeedKmh.toFixed(0)} km/h`} />
        <MetricTile label="Max speed" value={`${s.maxSpeedKmh.toFixed(0)} km/h`} />
        <MetricTile label="Overspeed time" value={formatDuration(s.totalOverspeedSeconds)} />
        <MetricTile label="Warnings" value={String(s.warningsGiven)} />
      </div>

      {/* Event counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricTile label="Eye-closure events" value={String(s.counts.eye_closure)} hint="eyes closed ≥ 1.5 s" />
        <MetricTile label="Drowsiness events" value={String(s.counts.drowsiness)} hint="PERCLOS ≥ 15 %" />
        <MetricTile label="Yawning events" value={String(s.counts.yawn)} />
        <MetricTile label="Distraction events" value={String(s.counts.distraction)} hint="looking away ≥ 2 s" />
        <MetricTile label="Phone-related" value={String(s.counts.phone_use)} hint="phone + looking away" />
        <MetricTile label="Overspeed events" value={String(s.counts.overspeed)} />
      </div>

      {/* Charts */}
      <div className="grid gap-3 lg:grid-cols-2">
        <RiskChart trip={trip} />
        <EventChart trip={trip} />
        <div className="lg:col-span-2">
          <EarMarChart trip={trip} />
        </div>
      </div>

      {/* Event list */}
      <div className="rounded-lg border border-line bg-card p-3">
        <p className="mb-2 text-sm font-semibold text-ink">Event timeline ({problemEvents.length} events)</p>
        {problemEvents.length === 0 ? (
          <p className="text-sm text-muted">No risky events in this trip. Well driven!</p>
        ) : (
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs text-ink-soft">
              <thead className="text-faint">
                <tr>
                  <th className="py-1 pr-2">Time</th>
                  <th className="py-1 pr-2">Event</th>
                  <th className="py-1 pr-2">Duration</th>
                  <th className="py-1 pr-2">Speed</th>
                  <th className="py-1">Max risk</th>
                </tr>
              </thead>
              <tbody>
                {problemEvents.map((e, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-1 pr-2 tabular-nums">{formatClock(e.start)}</td>
                    <td className="py-1 pr-2">{EVENT_LABELS[e.type]}</td>
                    <td className="py-1 pr-2 tabular-nums">
                      {e.duration.toFixed(1)} s{e.end === null ? ' (until end)' : ''}
                    </td>
                    <td className="py-1 pr-2 tabular-nums">{e.speedKmh === null ? '--' : `${e.speedKmh.toFixed(0)} km/h`}</td>
                    <td className="py-1 tabular-nums">{e.maxRisk.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

export default TripReport
