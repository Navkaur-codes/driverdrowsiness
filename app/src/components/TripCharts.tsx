// Charts for the Trip Report (Recharts). Kept separate so the report page stays easy to read.
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CONFIG } from '../core/config'
import { formatClock } from '../core/format'
import type { Trip } from '../core/trip'

// Shared look for the light theme (same colours as the tokens in index.css)
const AXIS = { stroke: '#8d8f95', fontSize: 11 }
const GRID = '#ebe8e1'
const TOOLTIP_STYLE = { backgroundColor: '#ffffff', border: '1px solid #dcd8cf', borderRadius: 6, fontSize: 12, color: '#17181b' }

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-card p-3">
      <p className="mb-2 text-sm font-semibold text-ink">{title}</p>
      <div className="h-56 w-full">{children}</div>
    </div>
  )
}

// 1) Risk score over the trip, with the level limits as dashed lines
export function RiskChart({ trip }: { trip: Trip }) {
  return (
    <ChartCard title="Risk score over time">
      <ResponsiveContainer>
        <AreaChart data={trip.samples} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis dataKey="t" tickFormatter={formatClock} {...AXIS} />
          <YAxis domain={[0, 100]} {...AXIS} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(t) => `Time ${formatClock(Number(t))}`} />
          <ReferenceLine y={CONFIG.RISK_MEDIUM_FROM} stroke="#e0a500" strokeDasharray="4 4" />
          <ReferenceLine y={CONFIG.RISK_HIGH_FROM} stroke="#e2661a" strokeDasharray="4 4" />
          <ReferenceLine y={CONFIG.RISK_CRITICAL_FROM} stroke="#d1311f" strokeDasharray="4 4" />
          <Area type="monotone" dataKey="riskScore" name="Risk" stroke="#d1311f" fill="#d1311f22" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

const EVENT_LABELS = {
  eye_closure: 'Eye closure',
  drowsiness: 'Drowsiness',
  yawn: 'Yawning',
  distraction: 'Distraction',
  phone_use: 'Phone use',
  overspeed: 'Overspeed',
} as const

// 2) How many of each event
export function EventChart({ trip }: { trip: Trip }) {
  const data = (Object.keys(EVENT_LABELS) as (keyof typeof EVENT_LABELS)[]).map((type) => ({
    name: EVENT_LABELS[type],
    count: trip.summary.counts[type],
  }))
  return (
    <ChartCard title="Events in this trip">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10 }} />
          <YAxis allowDecimals={false} {...AXIS} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#ebe8e1' }} />
          <Bar dataKey="count" name="Events" fill="#17181b" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

// 3) Eye (EAR) and mouth (MAR) openness over time, with the driver's personal limits
export function EarMarChart({ trip }: { trip: Trip }) {
  // No face was seen during the whole trip -> nothing to draw
  if (!trip.samples.some((sample) => sample.ear !== null)) {
    return (
      <div className="rounded-lg border border-line bg-card p-3">
        <p className="text-sm font-semibold text-ink">Eyes (EAR) and mouth (MAR) over time</p>
        <p className="mt-2 text-sm text-muted">No face was detected during this trip, so there is no eye or mouth data.</p>
      </div>
    )
  }
  return (
    <ChartCard title="Eyes (EAR) and mouth (MAR) over time">
      <ResponsiveContainer>
        <LineChart data={trip.samples} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis dataKey="t" tickFormatter={formatClock} {...AXIS} />
          <YAxis domain={[0, 1]} {...AXIS} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(t) => `Time ${formatClock(Number(t))}`} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <ReferenceLine y={trip.calibration.earThreshold} stroke="#2e9a5c" strokeDasharray="4 4" />
          <ReferenceLine y={trip.calibration.marThreshold} stroke="#e2661a" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="ear" name="EAR (eyes)" stroke="#2e9a5c" dot={false} connectNulls={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="mar" name="MAR (mouth)" stroke="#e2661a" dot={false} connectNulls={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
