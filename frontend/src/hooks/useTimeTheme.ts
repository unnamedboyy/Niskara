import { useEffect, useState } from 'react'
import { applyTheme } from '../theme'
import type { ThemeName } from '../theme'

export function useTimeTheme(): ThemeName {
  const [theme, setTheme] = useState<ThemeName>(() => applyTheme())

  useEffect(() => {
    const id = setInterval(() => setTheme(applyTheme()), 30_000)
    return () => clearInterval(id)
  }, [])

  return theme
}