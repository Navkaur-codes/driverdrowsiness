import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trash2 } from 'lucide-react'
import { loadTrips, deleteTrip } from '../core/tripStore'
import { formatDateTime, formatDuration } from '../core/format'
import { CONFIG } from '../core/config'
import type { RiskFactor } from '../core/signals'

const FACTOR_LABELS: Record<RiskFactor, string> = {
  drowsy: 'Drowsiness',
  phone: 'Phone use',
  overspeed: 'Overspeed',
  distraction: 'Looking away',
  yawn: 'Yawning',
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-ok border-ok/40 bg-ok/5'
  if (score >= 50) return 'text-warn border-warn/40 bg-warn/5'
  return 'text-crit border-crit/40 bg-crit/5'
}

// Trip History: the trips saved on this device, newest first.
function History() {
  const [trips, setTrips] = useState(loadTrips)

  function remove(id: string) {
    if (!window.confirm('Delete this trip? This cannot be undone.')) return
    deleteTrip(id)
    setTrips(loadTrips())
  }

  if (trips.length === 0) {
    return (
      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold text-ink">Trip History</h1>
        <p className="text-muted">No trips yet. Start a trip on the Live page, then tap End Trip — it will appear here.</p>
        <Link to="/live" className="self-start rounded-md bg-ink px-4 py-2 font-semibold text-white hover:bg-ink-soft">
          Start a trip
        </Link>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">Trip History</h1>
        <p className="text-sm text-muted">
          {trips.length} saved {trips.length === 1 ? 'trip' : 'trips'} · stored only on this device · the last {CONFIG.MAX_SAVED_TRIPS} are kept
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {trips.map((trip) => {
          const s = trip.summary
          const totalEvents = Object.values(s.counts).reduce((sum, n) => sum + n, 0)
          return (
            <li key={trip.id} className="flex items-stretch gap-2">
              <Link
                to={`/report/${trip.id}`}
                className="flex flex-1 items-center gap-3 rounded-lg border border-line bg-card p-3 hover:border-faint"
              >
                {/* Safety score badge */}
                <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md border ${scoreColor(s.safetyScore)}`}>
                  <span className="text-xl font-bold tabular-nums">{s.safetyScore}</span>
                  <span className="text-[9px] uppercase text-muted">safety</span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{formatDateTime(trip.startedAt)}</p>
                  <p className="text-xs text-muted">
                    {formatDuration(s.durationSeconds)} · {s.distanceKm.toFixed(2)} km · max {s.maxSpeedKmh.toFixed(0)} km/h
                  </p>
                  <p className="text-xs text-faint">
                    {totalEvents} {totalEvents === 1 ? 'event' : 'events'} · main risk:{' '}
                    {s.mostSignificantFactor ? FACTOR_LABELS[s.mostSignificantFactor] : 'none'}
                  </p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-faint" />
              </Link>

              <button
                onClick={() => remove(trip.id)}
                aria-label="Delete trip"
                className="flex w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-card text-faint hover:border-crit/50 hover:text-crit"
              >
                <Trash2 size={18} />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default History
