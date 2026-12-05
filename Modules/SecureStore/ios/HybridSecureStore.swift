internal import Foundation
internal import NitroModules
internal import Security

/// Generic-password Keychain items under one service name.
/// Items are readable after the first unlock so a future background scrobbler can use them,
/// and `ThisDeviceOnly` keeps them out of backups.
final class HybridSecureStore: HybridSecureStoreSpec {
  private let service = (Bundle.main.bundleIdentifier ?? "app") + ".securestore"

  #if targetEnvironment(simulator)
  // The NitroUI CLI builds simulator apps unsigned (CODE_SIGNING_ALLOWED=NO), so the Keychain
  // rejects every call with errSecMissingEntitlement. Simulator builds fall back to UserDefaults.
  // Signed device builds always use the Keychain.
  private var keychainUnavailable = false
  private let fallback = UserDefaults(suiteName: "securestore.simulator")!

  private func usesFallback(_ status: OSStatus) -> Bool {
    if status == errSecMissingEntitlement { keychainUnavailable = true }
    return keychainUnavailable
  }
  #endif

  func getItem(key: String) throws -> String? {
    #if targetEnvironment(simulator)
    if keychainUnavailable { return fallback.string(forKey: key) }
    #endif
    var query = baseQuery(key)
    query[kSecReturnData as String] = true
    query[kSecMatchLimit as String] = kSecMatchLimitOne

    var result: AnyObject?
    let status = SecItemCopyMatching(query as CFDictionary, &result)
    #if targetEnvironment(simulator)
    if usesFallback(status) { return fallback.string(forKey: key) }
    #endif
    if status == errSecItemNotFound { return nil }
    try check(status, "read")
    guard let data = result as? Data else { return nil }
    return String(data: data, encoding: .utf8)
  }

  func setItem(key: String, value: String) throws {
    #if targetEnvironment(simulator)
    if keychainUnavailable { return fallback.set(value, forKey: key) }
    #endif
    let data = Data(value.utf8)
    let attributes: [String: Any] = [
      kSecValueData as String: data,
      kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]
    let status = SecItemUpdate(baseQuery(key) as CFDictionary, attributes as CFDictionary)
    #if targetEnvironment(simulator)
    if usesFallback(status) { return fallback.set(value, forKey: key) }
    #endif
    if status == errSecItemNotFound {
      let query = baseQuery(key).merging(attributes) { _, new in new }
      try check(SecItemAdd(query as CFDictionary, nil), "write")
    } else {
      try check(status, "write")
    }
  }

  func removeItem(key: String) throws {
    #if targetEnvironment(simulator)
    if keychainUnavailable { return fallback.removeObject(forKey: key) }
    #endif
    let status = SecItemDelete(baseQuery(key) as CFDictionary)
    #if targetEnvironment(simulator)
    if usesFallback(status) { return fallback.removeObject(forKey: key) }
    #endif
    if status == errSecItemNotFound { return }
    try check(status, "delete")
  }

  func getOrCreateKey(key: String) throws -> String {
    if let existing = try getItem(key: key) { return existing }
    let alphabet = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")
    var bytes = [UInt8](repeating: 0, count: 32)
    guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
      throw RuntimeError("SecureStore could not generate a key.")
    }
    // 62 symbols leave a slight modulo bias; at 32 characters the key still has ~190 bits.
    let generated = String(bytes.map { alphabet[Int($0) % alphabet.count] })
    try setItem(key: key, value: generated)
    return generated
  }

  private func baseQuery(_ key: String) -> [String: Any] {
    [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
    ]
  }

  private func check(_ status: OSStatus, _ action: String) throws {
    guard status == errSecSuccess else {
      let message = SecCopyErrorMessageString(status, nil) as String? ?? "OSStatus \(status)"
      throw RuntimeError("SecureStore could not \(action) the item: \(message)")
    }
  }
}
