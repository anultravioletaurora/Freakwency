internal import Foundation
internal import MMKV
internal import NitroModules

final class HybridStorage: HybridStorageSpec {
  /// MMKV must be initialized once per process, before the first instance is opened.
  /// Files live in Application Support rather than MMKV's default of Documents,
  /// which is user-visible and backed up by default.
  private static let initialized: Void = {
    let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    let directory = support.appendingPathComponent("mmkv", isDirectory: true)
    try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    MMKV.initialize(rootDir: directory.path)
  }()

  private let store: MMKV

  init(id: String, encryptionKey: String?) throws {
    _ = Self.initialized
    let key = encryptionKey.map { Data($0.utf8) }
    if let key, key.count != 32 {
      throw RuntimeError("Storage encryption keys must be 32 bytes, got \(key.count).")
    }
    let opened = key == nil
      ? MMKV(mmapID: id)
      : MMKV(mmapID: id, cryptKey: key, aes256: true)
    guard let opened else {
      throw RuntimeError("Storage \(id) could not be opened.")
    }
    store = opened
    try super.init()
  }

  func getString(key: String) throws -> String? {
    return store.string(forKey: key)
  }

  func set(key: String, value: String) throws {
    guard store.set(value, forKey: key) else {
      throw RuntimeError("Storage could not write \(key).")
    }
  }

  func remove(key: String) throws {
    store.removeValue(forKey: key)
  }

  func clearAll() throws {
    store.clearAll()
  }
}
