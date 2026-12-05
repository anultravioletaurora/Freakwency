import { useColorScheme } from 'nitro-ui-renderer'
import { useSettings } from '../state/settings'

/** The NitroUI orange. The default accent, which users will be able to change. */
export const DEFAULT_ACCENT = '#ff5a0b'

export interface Theme {
  scheme: 'light' | 'dark'
  accent: string
  /** Text and icons drawn on top of `accent`. */
  onAccent: string
  background: string
  surface: string
  text: string
  secondaryText: string
  separator: string
  danger: string
}

function buildTheme(scheme: 'light' | 'dark', accent: string): Theme {
  const dark = scheme === 'dark'
  return {
    scheme,
    accent,
    onAccent: contrastingText(accent),
    background: dark ? '#000000' : '#ffffff',
    surface: dark ? '#1c1c1e' : '#f2f2f7',
    text: dark ? '#ffffff' : '#000000',
    secondaryText: dark ? '#98989f' : '#6c6c70',
    separator: dark ? '#38383a' : '#d1d1d6',
    danger: dark ? '#ff453a' : '#ff3b30',
  }
}

/** Black or white, whichever reads better on the given `#rrggbb` color. */
function contrastingText(hex: string): string {
  const value = Number.parseInt(hex.slice(1, 7), 16)
  const r = (value >> 16) & 0xff
  const g = (value >> 8) & 0xff
  const b = value & 0xff
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.6 ? '#000000' : '#ffffff'
}

interface ThemeValue {
  theme: Theme
  /** Pass `undefined` to go back to the default accent. Saved with the user's settings. */
  setAccent: (accent: string | undefined) => void
}

/** The current theme: the system light/dark scheme plus the user's saved accent. */
export function useTheme(): ThemeValue {
  const colorScheme = useColorScheme()
  const accent = useSettings((state) => state.accent)
  const setAccent = useSettings((state) => state.setAccent)
  return { theme: buildTheme(colorScheme === 'dark' ? 'dark' : 'light', accent ?? DEFAULT_ACCENT), setAccent }
}
