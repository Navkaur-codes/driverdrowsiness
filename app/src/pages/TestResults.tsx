import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { loadTestTrials, type TestTrialRow } from '../core/db'
import { DETECTORS, metricsFor, percent, type Metrics } from '../core/testMetrics'
import { csvCell, downloadFile } from '../core/tripStore'

// Results page (Final plan Step 6): accuracy, precision, recall and F1 per detector, and for the whole
// system (all trials together). Calculated from the saved test trials (database + rows still waiting to
// upload). The page only READS data.
// Risk-level trials are not shown: every one of them expects a high level, so they have no negatives and
// cannot give a fair accuracy. They are still saved in the database as before.

const COLUMNS = ['Detector', 'Trials', 'TP', 'FP', 'FN', 'TN', 'Accuracy', 'Precision', 'Recall', 'F1']

const SHOWN_DETECTORS = DETECTORS.filter((d) => d !== 'risk')

const f1Text = (value: number | null) => (value === null ? '–' : value.toFixed(2))

// One table row: [name, trials, TP, FP, FN, TN, accuracy, precision, recall, F1]
function row(name: string, m: Metrics): (string | number)[] {
  return [name, m.trials, m.tp, m.fp, m.fn, m.tn, percent(m.accuracy), percent(m.precision), percent(m.recall), f1Text(m.f1)]
}

function TestResults() {
  const [trials, setTrials] = useState<TestTrialRow[] | null>(null)

  useEffect(() => {
    let cancelled = false
    loadTestTrials().then((rows) => {
      if (!cancelled) setTrials(rows)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!trials) return <p className="text-sm text-muted">Loading results…</p>

  const scored = trials.filter((t) => t.detector !== 'risk')
  const detectorRows = SHOWN_DETECTORS.map((detector) => row(detector, metricsFor(scored.filter((t) => t.detector === detector))))
  const overall = metricsFor(scored) // the whole system: all trials of the detectors above together
  const overallRow = row('Overall system', overall)

  function exportCsv() {
    const csv = [COLUMNS, ...detectorRows, overallRow].map((r) => r.map(csvCell).join(',')).join('\n')
    downloadFile('drivesafe-results-per-detector.csv', csv, 'text/csv')
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight text-ink">Test results</h1>

      {scored.length === 0 ? (
        <p className="rounded-lg border border-dashed border-faint bg-card p-6 text-center text-sm text-muted">
          No test trials yet. Run a test session (Settings → Research → Test mode), then come back here.
        </p>
      ) : (
        <>
          {/* Per detector + the overall system row */}
          <div className="rounded-lg border border-line bg-card p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-semibold text-ink">Per detector</p>
              <button
                onClick={exportCsv}
                className="flex shrink-0 items-center gap-1.5 rounded-md bg-sunk px-3 py-1.5 text-xs text-ink hover:bg-line"
              >
                <Download size={14} /> CSV
              </button>
            </div>
            {/* On a phone the table scrolls sideways inside the card */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-muted">
                    {COLUMNS.map((c, i) => (
                      <th key={c} className={`whitespace-nowrap px-3 py-2 font-medium ${i === 0 ? 'text-left' : 'text-center'}`}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {detectorRows.map((r) => (
                    <tr key={r[0]} className="border-b border-line/60">
                      {r.map((cell, j) => (
                        <td key={j} className={`whitespace-nowrap px-3 py-2 ${j === 0 ? 'text-left font-medium capitalize text-ink' : 'text-center font-mono text-ink-soft'}`}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-sunk/60 font-semibold">
                    {overallRow.map((cell, j) => (
                      <td key={j} className={`whitespace-nowrap px-3 py-2.5 text-ink ${j === 0 ? 'text-left' : 'text-center font-mono'}`}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Overall system: the 4 parameters, all trials together */}
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
              Overall system
              <span className="h-px flex-1 bg-line" />
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <OverallCard label="Accuracy" value={percent(overall.accuracy)} />
              <OverallCard label="Precision" value={percent(overall.precision)} />
              <OverallCard label="Recall" value={percent(overall.recall)} />
              <OverallCard label="F1 score" value={f1Text(overall.f1)} />
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function OverallCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-line bg-card px-3 py-5 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className="font-mono text-2xl font-semibold text-ink">{value}</p>
    </div>
  )
}

export default TestResults
