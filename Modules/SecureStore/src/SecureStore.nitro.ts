import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/SecureStore'

/**
 * Small string values kept in encrypted platform storage: the iOS Keychain, and on
 * Android, SharedPreferences encrypted with an AES key held in the Android Keystore.
 * Values stay on this device and are not backed up or synced.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridSecureStore' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridSecureStore' } })
export declare class SecureStore extends HybridObject {
  public constructor()
  /** Returns `undefined` when nothing is stored for `key`. */
  getItem(key: string): string | undefined
  setItem(key: string, value: string): void
  removeItem(key: string): void
  /**
   * Returns the encryption key stored under `key`, first generating it from the platform's
   * secure random source if needed: 32 ASCII characters, suitable for AES-256.
   */
  getOrCreateKey(key: string): string
}
