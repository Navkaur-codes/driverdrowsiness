import { useEffect, useRef, useState } from 'react'
import { Gauge, MapPin, SlidersHorizontal, FlaskConical, Volume2, Play, Square } from 'lucide-react'
import { loadSettings, saveSettings, MIN_SPEED_LIMIT, MAX_SPEED_LIMIT, type Settings as SettingsType } from '../core/settings'
import { playTestWarnings, speechAvailable } from '../core/warnings'
import { CONFIG } from '../core/config'

// Settings page: speed limit, speed source, demo mode and voice warnings. Changes are saved immediately.
function Settings() {
  const [settings, setSettings] = useState<SettingsType>(loadSettings)
  const [limitText, setLimitText] = useState(String(settings.speedLimitKmh))

  // "Test warnings": the message being played (null = not playing) and a function to stop the test
  const [testMessage, setTestMessage] = useState<string | null>(null)
  const stopTest = useRef<(() => void) | null>(null)
  useEffect(() => () => stopTest.current?.(), []) // stop the test when leaving the page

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

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <h1 className="text-2xl font-bold text-slate-100">Settings</h1>

      {/* Speed limit */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <label htmlFor="speed-limit" className="flex items-center gap-2 font-semibold text-slate-100">
          <Gauge size={18} className="text-emerald-400" /> Speed limit
        </label>
        <div className="mt-3 flex items-center gap-2">
          <input
            id="speed-limit"
            type="number"
            inputMode="numeric"
            min={MIN_SPEED_LIMIT}
            max={MAX_SPEED_LIMIT}
            value={limitText}
            onChange={(e) => changeLimit(e.target.value)}
            className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-lg text-slate-100"
          />
          <span className="text-slate-400">km/h</span>
        </div>
        <p className={`mt-2 text-xs ${limitInvalid ? 'text-amber-400' : 'text-slate-500'}`}>
          {limitInvalid
            ? `Enter a number from ${MIN_SPEED_LIMIT} to ${MAX_SPEED_LIMIT}. Using ${settings.speedLimitKmh} km/h.`
            : `Overspeed = more than ${settings.speedLimitKmh + CONFIG.OVERSPEED_TOLERANCE_KMH} km/h for ${CONFIG.OVERSPEED_SECONDS} s.`}
        </p>
      </div>

      {/* Speed source */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <p className="font-semibold text-slate-100">Speed source</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <SourceButton
            active={settings.speedSource === 'gps'}
            onClick={() => update({ speedSource: 'gps' })}
            icon={<MapPin size={18} />}
            title="Phone GPS"
            text="Real speed while driving"
          />
          <SourceButton
            active={settings.speedSource === 'simulation'}
            onClick={() => update({ speedSource: 'simulation' })}
            icon={<SlidersHorizontal size={18} />}
            title="Simulation"
            text="Speed slider (laptop / demo)"
          />
        </div>
      </div>

      {/* Demo mode */}
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <span>
          <span className="flex items-center gap-2 font-semibold text-slate-100">
            <FlaskConical size={18} className="text-sky-400" /> Demo mode
          </span>
          <span className="text-xs text-slate-400">Shows a "Simulate phone" switch on the Live page for indoor demos.</span>
        </span>
        <input
          type="checkbox"
          checked={settings.demoMode}
          onChange={(e) => update({ demoMode: e.target.checked })}
          className="h-6 w-6 accent-emerald-500"
        />
      </label>

      {/* Voice warnings */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="flex items-center gap-2 font-semibold text-slate-100">
              <Volume2 size={18} className="text-amber-400" /> Voice warnings
            </span>
            <span className="text-xs text-slate-400">
              {speechAvailable()
                ? 'Off = warning tone + text on screen only.'
                : 'This browser cannot speak — tone + text on screen will be used.'}
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.voiceEnabled}
            onChange={(e) => update({ voiceEnabled: e.target.checked })}
            className="h-6 w-6 accent-emerald-500"
          />
        </label>

        <button
          onClick={toggleTest}
          className="mt-3 flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-100 hover:bg-slate-700"
        >
          {testMessage ? <Square size={16} /> : <Play size={16} />}
          {testMessage ? 'Stop test' : 'Test warnings'}
        </button>
        {testMessage && <p className="mt-2 text-sm text-amber-300">▶ {testMessage}</p>}
      </div>

      <p className="text-xs text-slate-500">Settings are saved on this device automatically.</p>
    </section>
  )
}

type SourceButtonProps = { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; text: string }

function SourceButton({ active, onClick, icon, title, text }: SourceButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg border p-3 text-left ${
        active ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300' : 'border-slate-700 text-slate-300 hover:border-slate-500'
      }`}
    >
      <span className="flex items-center gap-2 font-semibold">
        {icon} {title}
      </span>
      <span className="text-xs text-slate-400">{text}</span>
    </button>
  )
}

export default Settings
