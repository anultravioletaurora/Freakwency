import { SecureStore } from 'app-securestore'
import { Storage } from 'app-storage'
import type { StateStorage } from 'zustand/middleware'

// Storage layout:
// - `app`: plain MMKV for preferences (accent color, ...).
// - `session`: MMKV encrypted with AES-256. Its key is generated once and kept in the
//   iOS Keychain / Android Keystore by SecureStore, so the token is never stored in the clear.

const secureStore = new SecureStore()
const SESSION_KEY_NAME = 'storage.session.encryptionKey'

/** Plain store for preferences, in Zustand's `persist` format. */
export const appStorage = zustandStorage(new Storage('app'))
/** Encrypted store for the session, in Zustand's `persist` format. */
export const sessionStorage = openSessionStorage()

/** Without a usable Keychain/Keystore the session only lives in memory, never unencrypted on disk. */
function openSessionStorage(): StateStorage {
  try {
    return zustandStorage(new Storage('session', secureStore.getOrCreateKey(SESSION_KEY_NAME)))
  } catch (error) {
    console.error('Encrypted storage is unavailable; the session will not be saved.', error)
    const memory = new Map<string, string>()
    return {
      getItem: (name) => memory.get(name) ?? null,
      setItem: (name, value) => void memory.set(name, value),
      removeItem: (name) => void memory.delete(name),
    }
  }
}

/** Adapts an MMKV store to Zustand's `persist` middleware. Reads are synchronous, so stores hydrate at creation. */
function zustandStorage(store: Storage): StateStorage {
  return {
    getItem: (name) => store.getString(name) ?? null,
    setItem: (name, value) => store.set(name, value),
    removeItem: (name) => store.remove(name),
  }
}

/**
 * Builds 0.1 kept the session and accent directly in SecureStore. Hands those values to the
 * new stores once, then deletes them. Remove after the first release.
 */
export function takeLegacyValue(key: 'listenbrainz.token' | 'listenbrainz.userName' | 'theme.accent'): string | undefined {
  try {
    const value = secureStore.getItem(key)
    if (value !== undefined) secureStore.removeItem(key)
    return value
  } catch {
    return undefined
  }
}
