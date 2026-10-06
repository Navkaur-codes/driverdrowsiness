type Props = {
  label: string
  value: string
  hint?: string
}

// Small card showing one number (EAR, PERCLOS, FPS, ...). Monospace digits read like a car instrument.
function MetricTile({ label, value, hint }: Props) {
  return (
    <div className="rounded-md border border-line bg-card p-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
      {/* data-value = the real value, used by the Report page's count-up animation */}
      <p data-value={value} className="mt-1 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
    </div>
  )
}

export default MetricTile
