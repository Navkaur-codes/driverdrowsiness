// User settings, saved in the browser (localStorage) so they are remembered between visits.
import { CONFIG } from './config'
import type { SpeedSource } from './signals'

export type Settings = {
  speedLimitKmh: number
  speedSource: SpeedSource // 'gps' = phone GPS, 'simulation' = speed slider (laptop / indoor demo)
  demoMode: boolean // shows the "Simulate phone" switch on the Live page
  voiceEnabled: boolean // spoken warnings; off = tone + on-screen text only
}

const STORAGE_KEY = 'drivesafe-settings'
export const MIN_SPEED_LIMIT = 10
export const MAX_SPEED_LIMIT = 200

// Phones (touch screen) have real GPS; laptops usually don't -> start them on the simulation slider.
function isTouchDevice(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
}

export function defaultSettings(): Settings {
  return {
    speedLimitKmh: CONFIG.DEFAULT_SPEED_LIMIT_KMH,
    speedSource: isTouchDevice() ? 'gps' : 'simulation',
    demoMode: false,
    voiceEnabled: true,
  }
}

// Read saved settings. Anything missing or invalid falls back to the default value.
export function loadSettings(): Settings {
  const defaults = defaultSettings()
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    const limit = Number(saved.speedLimitKmh)
    return {
      speedLimitKmh: limit >= MIN_SPEED_LIMIT && limit <= MAX_SPEED_LIMIT ? limit : defaults.speedLimitKmh,
      speedSource: saved.speedSource === 'gps' || saved.speedSource === 'simulation' ? saved.speedSource : defaults.speedSource,
      demoMode: typeof saved.demoMode === 'boolean' ? saved.demoMode : defaults.demoMode,
      voiceEnabled: typeof saved.voiceEnabled === 'boolean' ? saved.voiceEnabled : defaults.voiceEnabled,
    }
  } catch {
    return defaults // storage blocked (e.g. private mode) or broken data
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage blocked: settings still work for this visit, they just won't be remembered.
  }
}
