import { useEffect, useRef, useState } from 'react'
import {
  Gauge,
  MapPin,
  SlidersHorizontal,
  FlaskConical,
  Volume2,
  Play,
  Square,
  ScanFace,
  ArrowLeft,
  ArrowRight,
  Maximize,
  MonitorSmartphone,
  Database,
  Download,
  Trash2,
} from 'lucide-react'
import { loadSettings, saveSettings, MIN_SPEED_LIMIT, MAX_SPEED_LIMIT, type Settings as SettingsType } from '../core/settings'
import { playTestWarnings, speechAvailable } from '../core/warnings'
import { wakeLockSupported } from '../core/wakeLock'
import { loadTrips, deleteAllTrips, tripsStorageKb, allTripsToJson, allTripsFileName, downloadFile } from '../core/tripStore'
import { CONFIG } from '../core/config'

// Quick choices for the speed limit (easier than typing on a mounted phone)
const SPEED_PRESETS = [40, 60, 80, 100]

// Settings page: speed limit, speed source, driver's seat, voice warnings, keep screen on, demo mode
// and the saved trips ("Your data"). Changes are saved immediately.
function Settings() {
  const [settings, setSettings] = useState<SettingsType>(loadSettings)
  const [limitText, setLimitText] = useState(String(settings.speedLimitKmh))

  // "Test warnings": the message being played (null = not playing) and a function to stop the test
  const [testMessage, setTestMessage] = useState<string | null>(null)
  const stopTest = useRef<(() => void) | null>(null)
  useEffect(() => () => stopTest.current?.(), []) // stop the test when leaving the page

  // Saved trips, for the "Your data" card
  const [tripCount, setTripCount] = useState(() => loadTrips().length)
  const [storageKb, setStorageKb] = useState(tripsStorageKb)

  function toggleTest() {
    if (stopTest.current) {
      stopTest.current()
      stopTest.current = null
      return
    }
    stopTest.current = playTestWarnings(settings.voiceEnabled, (text) => {
      setTestMessage(text)
      if (text === null) stopTest.current = null
    })
  }

  function update(changes: Partial<SettingsType>) {
    const next = { ...settings, ...changes }
    setSettings(next)
    saveSettings(next)
  }

  // Save the speed limit only when it is a valid number in range
  function changeLimit(text: string) {
    setLimitText(text)
    const value = Number(text)
    if (Number.isFinite(value) && value >= MIN_SPEED_LIMIT && value <= MAX_SPEED_LIMIT) update({ speedLimitKmh: value })
  }
  const limitInvalid = Number(limitText) !== settings.speedLimitKmh

  function exportAllTrips() {
    downloadFile(allTripsFileName(), allTripsToJson(loadTrips()), 'application/json')
  }

  function removeAllTrips() {
    if (!window.confirm(`Delete all ${tripCount} saved trips? This cannot be undone.`)) return
    deleteAllTrips()
    setTripCount(loadTrips().length)
    setStorageKb(tripsStorageKb())
  }

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>
        <p className="text-sm text-muted">Saved on this device automatically. Changes apply the next time you open the Live page.</p>
      </div>

      {/* Phone: one column. Laptop: two columns of similar height (driving | warnings, screen and data). */}
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-3">
          <SectionTitle title="Driving" />

          {/* Speed limit: number box + quick buttons */}
          <div className="rounded-lg border border-line bg-card p-4">
            <label htmlFor="speed-limit" className="flex items-center gap-2 font-semibold text-ink">
              <Gauge size={18} className="text-ink" /> Speed limit
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                id="speed-limit"
                type="number"
                inputMode="numeric"
                min={MIN_SPEED_LIMIT}
                max={MAX_SPEED_LIMIT}
                value={limitText}
                onChange={(e) => changeLimit(e.target.value)}
                className="w-24 rounded-md border border-line bg-paper px-3 py-2 font-mono text-lg text-ink"
              />
              <span className="mr-2 text-muted">km/h</span>
              {/* Kept together, so on a narrow phone all four move to the next line at once */}
              <div className="flex gap-2">
                {SPEED_PRESETS.map((limit) => (
                  <button
                    key={limit}
                    onClick={() => {
                      setLimitText(String(limit))
                      update({ speedLimitKmh: limit })
                    }}
                    aria-pressed={settings.speedLimitKmh === limit}
                    className={`rounded-md border px-3 py-2 font-mono text-sm ${
                      settings.speedLimitKmh === limit ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-ink-soft hover:border-faint'
                    }`}
                  >
                    {limit}
                  </button>
                ))}
              </div>
            </div>
            <p className={`mt-2 text-xs ${limitInvalid ? 'text-warn' : 'text-faint'}`}>
              {limitInvalid
                ? `Enter a number from ${MIN_SPEED_LIMIT} to ${MAX_SPEED_LIMIT}. Using ${settings.speedLimitKmh} km/h.`
                : `Overspeed = more than ${settings.speedLimitKmh + CONFIG.OVERSPEED_TOLERANCE_KMH} km/h for ${CONFIG.OVERSPEED_SECONDS} s.`}
            </p>
          </div>

          {/* Speed source */}
          <div className="rounded-lg border border-line bg-card p-4">
            <p className="font-semibold text-ink">Speed source</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <OptionButton
                active={settings.speedSource === 'gps'}
                onClick={() => update({ speedSource: 'gps' })}
                icon={<MapPin size={18} />}
                title="Phone GPS"
                text="Real speed while driving"
              />
              <OptionButton
                active={settings.speedSource === 'simulation'}
                onClick={() => update({ speedSource: 'simulation' })}
                icon={<SlidersHorizontal size={18} />}
                title="Simulation"
                text="Speed slider (laptop / demo)"
              />
            </div>
          </div>

          {/* Driver's seat: which face to follow when several faces are visible */}
          <div className="rounded-lg border border-line bg-card p-4">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <ScanFace size={18} className="text-ink" /> Driver's seat
            </p>
            <p className="mt-1 text-xs text-muted">
              If a passenger is also in the camera, only the driver's face is followed. The camera picture is mirrored, so the
              driver appears on the same side of the screen as their seat.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <OptionButton
                active={settings.driverSeat === 'right'}
                onClick={() => update({ driverSeat: 'right' })}
                icon={<ArrowRight size={18} />}
                title="Right seat"
                text="e.g. India, UK"
              />
              <OptionButton
                active={settings.driverSeat === 'left'}
                onClick={() => update({ driverSeat: 'left' })}
                icon={<ArrowLeft size={18} />}
                title="Left seat"
                text="e.g. USA, Europe"
              />
              <OptionButton
                active={settings.driverSeat === 'auto'}
                onClick={() => update({ driverSeat: 'auto' })}
                icon={<Maximize size={18} />}
                title="Auto"
                text="Closest (largest) face"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <SectionTitle title="Warnings, screen and data" />

          {/* Voice warnings */}
          <div className="rounded-lg border border-line bg-card p-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span>
                <span className="flex items-center gap-2 font-semibold text-ink">
                  <Volume2 size={18} className="text-ink" /> Voice warnings
                </span>
                <span className="text-xs text-muted">
                  {speechAvailable()
                    ? 'Off = warning tone + text on screen only.'
                    : 'This browser cannot speak — tone + text on screen will be used.'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.voiceEnabled}
                onChange={(e) => update({ voiceEnabled: e.target.checked })}
                className="h-6 w-6 shrink-0 accent-[#17181b]"
              />
            </label>

            <button
              onClick={toggleTest}
              className="mt-3 flex items-center gap-2 rounded-md bg-sunk px-4 py-2 text-sm text-ink hover:bg-line"
            >
              {testMessage ? <Square size={16} /> : <Play size={16} />}
              {testMessage ? 'Stop test' : 'Test warnings'}
            </button>
            {testMessage && <p className="mt-2 text-sm text-warn">▶ {testMessage}</p>}
          </div>

          <SwitchCard
            icon={<MonitorSmartphone size={18} className="text-ink" />}
            title="Keep screen on"
            text={
              wakeLockSupported()
                ? 'Stops the phone screen from sleeping while the Live page is open, so monitoring never stops.'
                : 'This browser cannot keep the screen on. Set a longer screen timeout in the phone settings instead.'
            }
            checked={settings.keepScreenOn}
            onChange={(checked) => update({ keepScreenOn: checked })}
          />

          <SwitchCard
            icon={<FlaskConical size={18} className="text-ink" />}
            title="Demo mode"
            text={'Shows a "Simulate phone" switch on the Live page for indoor demos.'}
            checked={settings.demoMode}
            onChange={(checked) => update({ demoMode: checked })}
          />

          {/* Your data: the saved trips (privacy control + the whole dataset in one file) */}
          <div className="rounded-lg border border-line bg-card p-4">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Database size={18} className="text-ink" /> Your data
            </p>
            <p className="mt-1 text-xs text-muted">
              <span className="font-mono text-ink">
                {tripCount} of {CONFIG.MAX_SAVED_TRIPS}
              </span>{' '}
              trips saved
              {tripCount > 0 && ` · about ${Math.max(1, storageKb)} kB`} · stored only in this browser, nothing is uploaded.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={exportAllTrips}
                disabled={tripCount === 0}
                className="flex items-center gap-2 rounded-md bg-sunk px-4 py-2 text-sm text-ink hover:bg-line disabled:opacity-50"
              >
                <Download size={16} /> Export all trips (JSON)
              </button>
              <button
                onClick={removeAllTrips}
                disabled={tripCount === 0}
                className="flex items-center gap-2 rounded-md border border-crit/40 px-4 py-2 text-sm text-crit hover:bg-crit/5 disabled:opacity-50"
              >
                <Trash2 size={16} /> Delete all trips
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// Small uppercase heading with a line (same style as the tile groups on the Live page).
function SectionTitle({ title }: { title: string }) {
  return (
    <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
      {title}
      <span className="h-px flex-1 bg-line" />
    </p>
  )
}

// A card with a title, a short explanation and an on/off switch (keep screen on, demo mode).
type SwitchCardProps = { icon: React.ReactNode; title: string; text: string; checked: boolean; onChange: (checked: boolean) => void }

function SwitchCard({ icon, title, text, checked, onChange }: SwitchCardProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-card p-4">
      <span>
        <span className="flex items-center gap-2 font-semibold text-ink">
          {icon} {title}
        </span>
        <span className="text-xs text-muted">{text}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-6 w-6 shrink-0 accent-[#17181b]" />
    </label>
  )
}

// One choice in a group of choices (speed source, driver's seat). The selected one is solid black.
type OptionButtonProps = { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; text: string }

function OptionButton({ active, onClick, icon, title, text }: OptionButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-md border p-3 text-left ${
        active ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-ink-soft hover:border-faint'
      }`}
    >
      <span className="flex items-center gap-2 font-semibold">
        {icon} {title}
      </span>
      <span className={`text-xs ${active ? 'text-white/70' : 'text-muted'}`}>{text}</span>
    </button>
  )
}

export default Settings
