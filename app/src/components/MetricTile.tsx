type Props = {
  label: string
  value: string
  hint?: string
}

// Small card showing one live number (EAR, PERCLOS, FPS, ...).
function MetricTile({ label, value, hint }: Props) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-100 tabular-nums">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export default MetricTile
