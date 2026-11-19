import { useEffect, useState } from 'react'
import { ClipboardList, UserPlus } from 'lucide-react'
import { loadParticipants, saveParticipant, type ParticipantRow } from '../core/db'
import { createTripId } from '../core/tripStore'
import {
  loadPreparedSession,
  savePreparedSession,
  SCRIPT_SECONDS,
  TEST_SCRIPT,
  type PreparedSession,
  type SessionConditions,
} from '../core/testMode'

// Settings → Test mode (Final plan Step 5): choose or add a participant and set the session conditions.
// Saved at once; the Live page then shows "Start test session" instead of "Start Trip".
function TestSetup() {
  const [prepared, setPrepared] = useState<PreparedSession>(loadPreparedSession)
  const [participants, setParticipants] = useState<ParticipantRow[]>([])
  const [luxText, setLuxText] = useState(prepared.conditions.lux === null ? '' : String(prepared.conditions.lux))
  const [newCode, setNewCode] = useState('')
  const [newTraits, setNewTraits] = useState({ glasses: false, beard: false, head_covering: false })
  const [newNotes, setNewNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Participants from the database (or the ones still waiting to upload, when offline)
  useEffect(() => {
    let cancelled = false
    loadParticipants().then((rows) => {
      if (!cancelled) setParticipants(rows.sort((a, b) => a.code.localeCompare(b.code)))
    })
    return () => {
      cancelled = true
    }
  }, [])

  function update(changes: Partial<PreparedSession>) {
    const next = { ...prepared, ...changes }
    setPrepared(next)
    savePreparedSession(next)
  }

  function updateConditions(changes: Partial<SessionConditions>) {
    update({ conditions: { ...prepared.conditions, ...changes } })
  }

  function changeLux(text: string) {
    setLuxText(text)
    const value = Number(text)
    updateConditions({ lux: text.trim() !== '' && Number.isFinite(value) && value >= 0 ? value : null })
  }

  function addParticipant() {
    // The code becomes a folder name for the log files, so only letters, digits, - and _
    const code = newCode.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{1,12}$/.test(code)) return setError('Use a short code like P01 (letters, digits, - or _). Never a real name.')
    if (participants.some((p) => p.code === code)) return setError(`${code} already exists — choose it from the list.`)
    const participant: ParticipantRow = { id: createTripId(), code, ...newTraits, notes: newNotes.trim() || null }
    saveParticipant(participant) // queued + uploaded in the background
    setParticipants([...participants, participant].sort((a, b) => a.code.localeCompare(b.code)))
    update({ participant })
    setNewCode('')
    setNewTraits({ glasses: false, beard: false, head_covering: false })
    setNewNotes('')
    setError(null)
  }

  // The chosen participant may not be in the loaded list yet (e.g. added offline on another visit)
  const options = prepared.participant && !participants.some((p) => p.id === prepared.participant?.id)
    ? [prepared.participant, ...participants]
    : participants
  const { conditions } = prepared
  const minutes = Math.ceil(SCRIPT_SECONDS / 60)

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4">
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="flex items-center gap-2 font-semibold text-ink">
            <ClipboardList size={18} className="text-ink" /> Test mode
          </span>
          <span className="text-xs text-muted">
            For the evaluation: the Live page speaks {TEST_SCRIPT.length} cues (about {minutes} min) and records when each one
            starts. The speed is set by the script.
          </span>
        </span>
        <input
          type="checkbox"
          checked={prepared.enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
          className="h-6 w-6 shrink-0 accent-[#17181b]"
        />
      </label>

      {prepared.enabled && (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Participant */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-ink">Participant</p>
            <select
              value={prepared.participant?.id ?? ''}
              onChange={(e) => update({ participant: options.find((p) => p.id === e.target.value) ?? null })}
              className="rounded-md border border-line bg-paper px-3 py-2 text-ink"
            >
              <option value="">— choose —</option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                  {p.glasses ? ' · glasses' : ''}
                  {p.beard ? ' · beard' : ''}
                  {p.head_covering ? ' · head covering' : ''}
                </option>
              ))}
            </select>

            <div className="flex flex-col gap-2 rounded-md border border-dashed border-faint p-3">
              <p className="text-xs font-medium text-muted">New participant (code only, no names)</p>
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="P01"
                className="rounded-md border border-line bg-paper px-3 py-2 font-mono text-ink"
              />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                {(['glasses', 'beard', 'head_covering'] as const).map((trait) => (
                  <label key={trait} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newTraits[trait]}
                      onChange={(e) => setNewTraits({ ...newTraits, [trait]: e.target.checked })}
                      className="h-4 w-4 accent-[#17181b]"
                    />
                    {trait === 'head_covering' ? 'head covering' : trait}
                  </label>
                ))}
              </div>
              <input
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Notes (optional, no personal details)"
                className="rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink"
              />
              <button
                onClick={addParticipant}
                className="flex items-center justify-center gap-2 rounded-md bg-sunk px-4 py-2 text-sm text-ink hover:bg-line"
              >
                <UserPlus size={16} /> Add participant
              </button>
              {error && <p className="text-xs text-warn">{error}</p>}
            </div>
          </div>

          {/* Session conditions */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-ink">Session conditions</p>
            <ConditionSelect
              label="Device"
              value={conditions.device}
              options={['laptop', 'phone']}
              onChange={(device) => updateConditions({ device })}
            />
            <ConditionSelect
              label="Lighting"
              value={conditions.lighting}
              options={['normal', 'low', 'bright']}
              onChange={(lighting) => updateConditions({ lighting })}
            />
            <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
              Light (lux, optional)
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={luxText}
                onChange={(e) => changeLux(e.target.value)}
                className="w-28 rounded-md border border-line bg-paper px-3 py-1.5 font-mono text-ink"
              />
            </label>
            <ConditionSelect
              label="Eyewear"
              value={conditions.eyewear}
              options={['none', 'glasses', 'sunglasses']}
              onChange={(eyewear) => updateConditions({ eyewear })}
            />
            <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
              Passenger visible in the camera
              <input
                type="checkbox"
                checked={conditions.passenger}
                onChange={(e) => updateConditions({ passenger: e.target.checked })}
                className="h-5 w-5 accent-[#17181b]"
              />
            </label>
            {/* Truth for driver-selection accuracy: on which side of the (mirrored) screen the driver sits */}
            {conditions.passenger && (
              <ConditionSelect
                label="Driver's seat (side of the screen)"
                value={conditions.driverSide}
                options={['right', 'left']}
                onChange={(driverSide) => updateConditions({ driverSide })}
              />
            )}
            <p className={`mt-1 text-xs ${prepared.participant ? 'text-ok' : 'text-warn'}`}>
              {prepared.participant
                ? `Ready: open the Live page and press "Start test session" for ${prepared.participant.code}.`
                : 'Choose or add a participant first.'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// A labelled drop-down for one session condition
type ConditionSelectProps<T extends string> = { label: string; value: T; options: T[]; onChange: (value: T) => void }

function ConditionSelect<T extends string>({ label, value, options, onChange }: ConditionSelectProps<T>) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-28 rounded-md border border-line bg-paper px-2 py-1.5 text-ink"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

export default TestSetup
