import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, Save } from 'lucide-react'
import {
  loadDbTrips,
  loadParticipants,
  loadSessions,
  loadTestTrials,
  type ParticipantRow,
  type SessionRow,
  type TestTrialRow,
  type TripRow,
} from '../core/db'
import { DETECTORS, LEVELS, formatMeanSd, meanSd, metricsFor, percent, riskTable } from '../core/testMetrics'
import { csvCell, downloadFile } from '../core/tripStore'
import { saveResultFiles } from '../core/sessionLog'

// Results page (Final plan Step 6): the evaluation results of all test sessions, from the database
// (or the rows still waiting to upload). Every number is calculated here from the saved trials.

type Data = { participants: ParticipantRow[]; sessions: SessionRow[]; trials: TestTrialRow[]; trips: TripRow[] }
type Filters = { participant: string; lighting: string; eyewear: string; passenger: string; device: string }
type Dimension = 'lighting' | 'eyewear' | 'passenger' | 'device'
// One results table: shown on the page and exported as CSV with the same columns
type Table = { name: string; title: string; note?: string; columns: string[]; rows: (string | number)[][] }

const ALL = 'all'
const AXIS = { stroke: '#8d8f95', fontSize: 11 }
const GRID = '#ebe8e1'
const TOOLTIP_STYLE = { backgroundColor: '#ffffff', border: '1px solid #dcd8cf', borderRadius: 6, fontSize: 12, color: '#17181b' }
const BAR_COLORS = ['#17181b', '#e8590c', '#1d7a46', '#8d8f95']

const f1Text = (value: number | null) => (value === null ? '–' : value.toFixed(2))
const avg = (values: (number | null | undefined)[]) => meanSd(values.filter((v): v is number => typeof v === 'number'))?.mean ?? null
const fixed = (value: number | null, digits = 1) => (value === null ? '–' : value.toFixed(digits))
const conditionValue = (session: SessionRow, dimension: Dimension) =>
  dimension === 'passenger' ? (session.passenger ? 'passenger' : 'alone') : (session[dimension] ?? 'unknown')

function TestResults() {
  const [data, setData] = useState<Data | null>(null)
  const [filters, setFilters] = useState<Filters>({ participant: ALL, lighting: ALL, eyewear: ALL, passenger: ALL, device: ALL })
  const [dimension, setDimension] = useState<Dimension>('lighting')
  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([loadParticipants(), loadSessions(), loadTestTrials(), loadDbTrips()]).then(([participants, sessions, trials, trips]) => {
      if (!cancelled) setData({ participants, sessions, trials, trips: trips.filter((t) => t.session_id !== null) })
    })
    return () => {
      cancelled = true
    }
  }, [])

  // All tables, recalculated when the data or the filters change
  const view = useMemo(() => (data ? buildView(data, filters, dimension) : null), [data, filters, dimension])

  if (!data || !view) return <p className="text-sm text-muted">Loading results…</p>

  const setFilter = (key: keyof Filters, value: string) => setFilters({ ...filters, [key]: value })
  const distinct = (key: 'lighting' | 'eyewear' | 'device') => [...new Set(data.sessions.map((s) => s[key] ?? 'unknown'))]

  async function saveAll() {
    if (!view) return
    const where = await saveResultFiles(Object.fromEntries(view.tables.map((t) => [`${t.name}.csv`, tableToCsv(t)])))
    setSaveMessage(where === 'project' ? 'Saved to evaluation/results/summary/' : 'The dev server is not running: the tables were downloaded instead.')
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Test results</h1>
          <p className="text-sm text-muted">
            {view.sessionCount} sessions · {view.participantCount} participants · {view.trials.length} trials (filters applied)
          </p>
        </div>
        <button onClick={saveAll} className="flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          <Save size={16} /> Save all tables (CSV)
        </button>
      </div>
      {saveMessage && <p className="text-sm text-ok">{saveMessage}</p>}

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-card p-3 sm:grid-cols-5">
        <FilterSelect label="Participant" value={filters.participant} onChange={(v) => setFilter('participant', v)}
          options={data.participants.map((p) => [p.id, p.code])} />
        <FilterSelect label="Lighting" value={filters.lighting} onChange={(v) => setFilter('lighting', v)} options={distinct('lighting').map((v) => [v, v])} />
        <FilterSelect label="Eyewear" value={filters.eyewear} onChange={(v) => setFilter('eyewear', v)} options={distinct('eyewear').map((v) => [v, v])} />
        <FilterSelect label="Passenger" value={filters.passenger} onChange={(v) => setFilter('passenger', v)} options={[['yes', 'passenger'], ['no', 'alone']]} />
        <FilterSelect label="Device" value={filters.device} onChange={(v) => setFilter('device', v)} options={distinct('device').map((v) => [v, v])} />
      </div>

      {view.trials.length === 0 ? (
        <p className="rounded-lg border border-dashed border-faint bg-card p-6 text-center text-sm text-muted">
          No test trials yet. Run a test session (Settings → Research → Test mode), then come back here.
        </p>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <SummaryCard label="Overall accuracy" value={percent(view.overall.accuracy)} />
            <SummaryCard label="Mean F1 (detectors)" value={f1Text(view.meanF1)} />
            <SummaryCard label="Detection delay" value={formatMeanSd(view.overall.delay)} />
            <SummaryCard label="Warning delay" value={formatMeanSd(view.overall.warningDelay)} />
            <SummaryCard label="Average FPS" value={fixed(view.avgFps)} />
            <SummaryCard label="Sessions / participants" value={`${view.sessionCount} / ${view.participantCount}`} />
          </div>

          {/* Charts */}
          <div className="grid gap-3 md:grid-cols-2">
            <ChartCard title={`F1 per detector × ${dimension}`}>
              <BarChart data={view.f1Chart.data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="detector" {...AXIS} />
                <YAxis domain={[0, 1]} {...AXIS} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {view.f1Chart.levels.map((level, i) => (
                  <Bar key={level} dataKey={level} fill={BAR_COLORS[i % BAR_COLORS.length]} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                ))}
              </BarChart>
            </ChartCard>
            <ChartCard title="Mean delay per detector (s)">
              <BarChart data={view.delayChart} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="detector" {...AXIS} />
                <YAxis {...AXIS} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="detection" name="Detection delay" fill="#17181b" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="warning" name="Warning delay" fill="#e8590c" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ChartCard>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-soft">
            Condition for the table and chart:
            <select value={dimension} onChange={(e) => setDimension(e.target.value as Dimension)}
              className="rounded-md border border-line bg-paper px-2 py-1 text-ink">
              <option value="lighting">lighting</option>
              <option value="eyewear">eyewear</option>
              <option value="passenger">passenger</option>
              <option value="device">device</option>
            </select>
          </label>

          {view.tables.map((table) => (
            <ResultTable key={table.name} table={table} />
          ))}
        </>
      )}
    </section>
  )
}

// ---------- Calculations (all tables from the filtered sessions) ----------

// Exported only so the calculations can be tested without a browser
export function buildView(data: Data, filters: Filters, dimension: Dimension) {
  const sessions = data.sessions.filter(
    (s) =>
      (filters.participant === ALL || s.participant_id === filters.participant) &&
      (filters.lighting === ALL || (s.lighting ?? 'unknown') === filters.lighting) &&
      (filters.eyewear === ALL || (s.eyewear ?? 'unknown') === filters.eyewear) &&
      (filters.device === ALL || (s.device ?? 'unknown') === filters.device) &&
      (filters.passenger === ALL || s.passenger === (filters.passenger === 'yes')),
  )
  const sessionIds = new Set(sessions.map((s) => s.id))
  const trials = data.trials.filter((t) => sessionIds.has(t.session_id))
  const trialsOf = (list: SessionRow[]) => {
    const ids = new Set(list.map((s) => s.id))
    return trials.filter((t) => ids.has(t.session_id))
  }
  const tripOf = (session: SessionRow) => data.trips.find((t) => t.session_id === session.id)
  const perf = (list: SessionRow[]) => list.map((s) => tripOf(s)?.totals.performance).filter((p) => p !== undefined)

  const overall = metricsFor(trials)
  const byDetector = DETECTORS.map((d) => ({ detector: d, m: metricsFor(trials.filter((t) => t.detector === d)) }))
  const meanF1 = avg(byDetector.filter((d) => d.detector !== 'risk').map((d) => d.m.f1))
  const tables: Table[] = []

  // 1) Per detector
  tables.push({
    name: 'per-detector',
    title: 'Per detector',
    columns: ['Detector', 'Trials', 'TP', 'FP', 'FN', 'TN', 'Accuracy', 'Precision', 'Recall', 'F1', 'FPR', 'FNR', 'Detection delay', 'Warning delay'],
    rows: byDetector.map(({ detector, m }) => [
      detector, m.trials, m.tp, m.fp, m.fn, m.tn, percent(m.accuracy), percent(m.precision), percent(m.recall), f1Text(m.f1),
      percent(m.fpr), percent(m.fnr), formatMeanSd(m.delay), formatMeanSd(m.warningDelay),
    ]),
  })

  // 2) Per condition: F1 per detector for each level of the chosen condition
  const levels = [...new Set(sessions.map((s) => conditionValue(s, dimension)))].sort()
  const levelTrials = levels.map((level) => trialsOf(sessions.filter((s) => conditionValue(s, dimension) === level)))
  tables.push({
    name: `per-condition-${dimension}`,
    title: `F1 per detector × ${dimension}`,
    columns: [dimension, 'Sessions', 'Trials', ...DETECTORS],
    rows: levels.map((level, i) => [
      level,
      sessions.filter((s) => conditionValue(s, dimension) === level).length,
      levelTrials[i].length,
      ...DETECTORS.map((d) => f1Text(metricsFor(levelTrials[i].filter((t) => t.detector === d)).f1)),
    ]),
  })

  // 3) Per participant: F1 over all trials, then mean ± SD across participants
  const participantRows = data.participants
    .map((p) => {
      const own = sessions.filter((s) => s.participant_id === p.id)
      return { p, sessions: own.length, m: metricsFor(trialsOf(own)) }
    })
    .filter((r) => r.sessions > 0)
  const participantF1 = meanSd(participantRows.flatMap((r) => (r.m.f1 === null ? [] : [r.m.f1])))
  tables.push({
    name: 'per-participant',
    title: 'Per participant',
    note: participantF1 ? `F1 across participants: ${participantF1.mean.toFixed(2)} ± ${participantF1.sd.toFixed(2)} (n = ${participantF1.n})` : undefined,
    columns: ['Participant', 'Glasses', 'Beard', 'Head covering', 'Sessions', 'Trials', 'Accuracy', 'F1'],
    rows: participantRows.map(({ p, sessions: n, m }) => [
      p.code, p.glasses ? 'yes' : 'no', p.beard ? 'yes' : 'no', p.head_covering ? 'yes' : 'no', n, m.trials, percent(m.accuracy), f1Text(m.f1),
    ]),
  })

  // 4) Performance per device
  const devices = [...new Set(sessions.map((s) => s.device ?? 'unknown'))]
  tables.push({
    name: 'performance',
    title: 'Performance per device',
    columns: ['Device', 'Sessions', 'FPS', 'Frame ms', 'YOLO ms', 'Warning → voice (s)'],
    rows: devices.map((device) => {
      const p = perf(sessions.filter((s) => (s.device ?? 'unknown') === device))
      return [device, p.length, fixed(avg(p.map((x) => x?.avgFps))), fixed(avg(p.map((x) => x?.avgFrameMs))),
        fixed(avg(p.map((x) => x?.avgYoloMs))), fixed(avg(p.map((x) => x?.avgSpeechDelayS)), 2)]
    }),
  })

  // 5) Driver selection: alone vs passenger
  tables.push({
    name: 'driver-selection',
    title: 'Driver selection',
    note: 'Correct driver = % of samples with 2+ faces where the followed face was on the driver\'s side.',
    columns: ['Group', 'Sessions', 'Samples with 2+ faces', 'Correct driver', 'F1 (all detectors)'],
    rows: [false, true].map((passenger) => {
      const group = sessions.filter((s) => s.passenger === passenger)
      const p = perf(group)
      const correct = avg(p.map((x) => x?.driverCorrectPercent))
      return [passenger ? 'passenger visible' : 'driver alone', group.length, `${fixed(avg(p.map((x) => x?.multiFacePercent)))} %`,
        correct === null ? '–' : `${correct.toFixed(1)} %`, f1Text(metricsFor(trialsOf(group)).f1)]
    }),
  })

  // 6) Risk correctness: expected vs highest shown level in the combined trials
  tables.push({
    name: 'risk-levels',
    title: 'Risk level: expected vs. highest shown level',
    note: 'Only the combined trials have an expected level (HIGH = HIGH or CRITICAL counts as correct).',
    columns: ['Expected', ...LEVELS],
    rows: riskTable(trials).map((r) => [r.expected === 'HIGH' ? 'HIGH or CRITICAL' : r.expected, ...LEVELS.map((l) => r.counts[l])]),
  })

  // Charts
  const f1Chart = {
    levels,
    data: DETECTORS.map((d) => ({
      detector: d,
      ...Object.fromEntries(levels.map((level, i) => [level, metricsFor(levelTrials[i].filter((t) => t.detector === d)).f1 ?? 0])),
    })),
  }
  const delayChart = byDetector.map(({ detector, m }) => ({ detector, detection: m.delay?.mean ?? 0, warning: m.warningDelay?.mean ?? 0 }))

  return {
    trials,
    overall,
    meanF1,
    avgFps: avg(perf(sessions).map((p) => p?.avgFps)),
    sessionCount: sessions.length,
    participantCount: new Set(sessions.map((s) => s.participant_id)).size,
    tables,
    f1Chart,
    delayChart,
  }
}

function tableToCsv(table: Table): string {
  return [table.columns, ...table.rows].map((row) => row.map(csvCell).join(',')).join('\n')
}

// ---------- Small display pieces ----------

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink">
        <option value={ALL}>all</option>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-card p-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold text-ink">{value}</p>
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <div className="rounded-lg border border-line bg-card p-3">
      <p className="mb-2 text-sm font-semibold text-ink">{title}</p>
      <div className="h-60 w-full">
        <ResponsiveContainer>{children}</ResponsiveContainer>
      </div>
    </div>
  )
}

function ResultTable({ table }: { table: Table }) {
  return (
    <div className="rounded-lg border border-line bg-card p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{table.title}</p>
        <button
          onClick={() => downloadFile(`drivesafe-results-${table.name}.csv`, tableToCsv(table), 'text/csv')}
          className="flex shrink-0 items-center gap-1.5 rounded-md bg-sunk px-3 py-1.5 text-xs text-ink hover:bg-line"
        >
          <Download size={14} /> CSV
        </button>
      </div>
      {/* Wide tables scroll sideways inside the card on a phone */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-muted">
              {table.columns.map((c) => (
                <th key={c} className="whitespace-nowrap px-2 py-1.5 font-medium">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => (
              <tr key={i} className="border-b border-line/60 last:border-0">
                {row.map((cell, j) => (
                  <td key={j} className={`whitespace-nowrap px-2 py-1.5 ${j === 0 ? 'font-medium text-ink' : 'font-mono text-ink-soft'}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.note && <p className="mt-2 text-xs text-muted">{table.note}</p>}
    </div>
  )
}

export default TestResults
