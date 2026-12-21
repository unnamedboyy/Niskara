export type ThemeName = 'pagi' | 'siang' | 'sore' | 'malam'

export const THEME_LABEL: Record<ThemeName, string> = {
  pagi: 'Pagi',
  siang: 'Siang',
  sore: 'Sore',
  malam: 'Malam',
}

export function themeForHour(hour: number): ThemeName {
  if (hour >= 5 && hour < 11) return 'pagi'
  if (hour >= 11 && hour < 15) return 'siang'
  if (hour >= 15 && hour < 18) return 'sore'
  return 'malam'
}

function isThemeName(v: string | null): v is ThemeName {
  return v === 'pagi' || v === 'siang' || v === 'sore' || v === 'malam'
}

export function currentTheme(): ThemeName {
  if (import.meta.env.DEV) {
    const forced = new URLSearchParams(window.location.search).get('tema')
    if (isThemeName(forced)) return forced
  }
  return themeForHour(new Date().getHours())
}

export function applyTheme(): ThemeName {
  const theme = currentTheme()
  const root = document.documentElement

  if (root.dataset.theme !== theme) {
    root.dataset.theme = theme

    const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
    let meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'theme-color')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', bg)
  }
  return theme
}