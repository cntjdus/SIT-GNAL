const base = new URL(import.meta.env.VITE_API_BASE_URL || window.location.origin)

/** @param {string} path */
export function socketUrl(path) {
  const url = new URL(path, base)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url
}

/** @template T @param {string} path @param {RequestInit} options @returns {Promise<T>} */
export async function requestJson(path, options) {
  const response = await fetch(new URL(path, base), {
    ...options,
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error(`API HTTP ${response.status}`)
  return response.json()
}
