package com.margelo.nitro.app.storage

import com.margelo.nitro.renderer.AndroidHost
import com.tencent.mmkv.MMKV
import java.io.File

class HybridStorage private constructor(private val store: MMKV) : HybridStorageSpec() {
  override fun getString(key: String): String? = store.decodeString(key)

  override fun set(key: String, value: String) {
    check(store.encode(key, value)) { "Storage could not write $key." }
  }

  override fun remove(key: String) {
    store.removeValueForKey(key)
  }

  override fun clearAll() {
    store.clearAll()
  }

  companion object : HybridStorageSpec.Companion {
    /**
     * MMKV must be initialized once per process. Files go in noBackupFilesDir: Auto Backup
     * would otherwise restore an encrypted store to a device whose Keystore key is gone.
     */
    private val initialized: Unit by lazy {
      val context = AndroidHost.context.applicationContext
      MMKV.initialize(context, File(context.noBackupFilesDir, "mmkv").absolutePath)
      Unit
    }

    override fun constructor(id: String, encryptionKey: String?): HybridStorage {
      initialized
      if (encryptionKey != null) {
        val length = encryptionKey.toByteArray(Charsets.UTF_8).size
        require(length == 32) { "Storage encryption keys must be 32 bytes, got $length." }
      }
      val store =
        if (encryptionKey == null) MMKV.mmkvWithID(id, MMKV.SINGLE_PROCESS_MODE)
        else MMKV.mmkvWithID(id, MMKV.SINGLE_PROCESS_MODE, encryptionKey, true)
      return HybridStorage(store)
    }
  }
}
