import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { appStorage, takeLegacyValue } from '../storage'

interface SettingsState {
  /** `#rrggbb`, or undefined for the default accent. */
  accent?: string
  setAccent: (accent: string | undefined) => void
}

const isHexColor = (value: string | undefined) => value !== undefined && /^#[0-9a-f]{6}$/i.test(value)

/** User preferences, saved to the plain MMKV store. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      accent: undefined,
      setAccent: (accent) => set({ accent: isHexColor(accent) ? accent : undefined }),
    }),
    {
      name: 'settings',
      version: 1,
      storage: createJSONStorage(() => appStorage),
      partialize: ({ accent }) => ({ accent }),
    },
  ),
)

const legacyAccent = takeLegacyValue('theme.accent')
if (legacyAccent !== undefined && useSettings.getState().accent === undefined) {
  useSettings.getState().setAccent(legacyAccent)
}
