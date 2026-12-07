import { createContext, useContext } from 'react'

/** @typedef {'light' | 'dark'} Theme */
/** @typedef {{ theme: Theme, isDarkMode: boolean, toggleTheme: () => void }} ThemeContextValue */

export const themeStorageKey = 'sitgnal-theme'
export const ThemeContext = createContext(/** @type {ThemeContextValue | null} */ (null))

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme requires ThemeProvider.')
  return context
}
