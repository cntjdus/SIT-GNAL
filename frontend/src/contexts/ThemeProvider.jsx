import { useLayoutEffect, useState } from 'react'
import { ThemeContext, themeStorageKey } from './theme.js'

/** @import { ReactNode } from 'react' */
/** @import { Theme } from './theme.js' */

/** @param {{ children: ReactNode }} props */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(/** @returns {Theme} */ () =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(themeStorageKey, theme)
    } catch {
      // Keep the theme available in this session when storage is blocked.
    }
  }, [theme])

  function toggleTheme() {
    setTheme(current => current === 'dark' ? 'light' : 'dark')
  }

  return <ThemeContext.Provider value={{ theme, isDarkMode: theme === 'dark', toggleTheme }}>{children}</ThemeContext.Provider>
}
