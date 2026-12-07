import { useLayoutEffect, useState } from 'react'

const storageKey = 'sitgnal-service-preferences'
const defaults = { seatAlerts: true, requestAlerts: true, animations: true, reduceMotion: false }

/** @typedef {typeof defaults} ServicePreferences */

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return {
      seatAlerts: typeof saved?.seatAlerts === 'boolean' ? saved.seatAlerts : defaults.seatAlerts,
      requestAlerts: typeof saved?.requestAlerts === 'boolean' ? saved.requestAlerts : defaults.requestAlerts,
      animations: typeof saved?.animations === 'boolean' ? saved.animations : defaults.animations,
      reduceMotion: typeof saved?.reduceMotion === 'boolean' ? saved.reduceMotion : defaults.reduceMotion,
    }
  } catch {
    return defaults
  }
}

export function useServicePreferences() {
  const [preferences, setPreferences] = useState(readPreferences)

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = preferences.animations && !preferences.reduceMotion ? 'enabled' : 'reduced'
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences))
    } catch {
      // Preferences still work in memory when storage is blocked.
    }
  }, [preferences])

  /** @param {keyof ServicePreferences} key */
  function togglePreference(key) {
    setPreferences(current => ({ ...current, [key]: !current[key] }))
  }

  return { preferences, togglePreference }
}
