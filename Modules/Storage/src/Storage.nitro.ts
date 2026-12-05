import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/Storage'

/**
 * A synchronous key-value store backed by Tencent MMKV (https://github.com/Tencent/MMKV).
 * Each `id` is its own memory-mapped file. Data stays on this device: it is not
 * included in Android backups.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridStorage' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridStorage' } })
export declare class Storage extends HybridObject {
  /**
   * Opens, or creates, the store named `id`.
   * With an `encryptionKey` (32 bytes, for AES-256) the file is encrypted at rest.
   * Opening an existing encrypted store with a different key loses its contents.
   */
  public constructor(id: string, encryptionKey?: string)
  /** Returns `undefined` when nothing is stored for `key`. */
  getString(key: string): string | undefined
  set(key: string, value: string): void
  remove(key: string): void
  clearAll(): void
}
