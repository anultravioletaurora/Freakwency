package com.margelo.nitro.app.securestore

import android.content.Context
import android.content.SharedPreferences
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.margelo.nitro.renderer.AndroidHost
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Values are encrypted with AES-256-GCM using a key that never leaves the Android Keystore,
 * then stored as Base64 in a private SharedPreferences file. This replaces the deprecated
 * androidx.security EncryptedSharedPreferences without adding a dependency.
 */
class HybridSecureStore : HybridSecureStoreSpec() {
  private val prefs: SharedPreferences by lazy {
    AndroidHost.context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  override fun getItem(key: String): String? {
    val stored = prefs.getString(key, null) ?: return null
    return try {
      val bytes = Base64.decode(stored, Base64.NO_WRAP)
      val iv = bytes.copyOfRange(0, IV_LENGTH)
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(Cipher.DECRYPT_MODE, secretKey(), GCMParameterSpec(TAG_BITS, iv))
      String(cipher.doFinal(bytes, IV_LENGTH, bytes.size - IV_LENGTH), Charsets.UTF_8)
    } catch (error: Exception) {
      // The key can be lost, for example after a device restore. The value can't be recovered.
      prefs.edit().remove(key).apply()
      null
    }
  }

  override fun setItem(key: String, value: String) {
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.ENCRYPT_MODE, secretKey())
    val encrypted = cipher.iv + cipher.doFinal(value.toByteArray(Charsets.UTF_8))
    prefs.edit().putString(key, Base64.encodeToString(encrypted, Base64.NO_WRAP)).apply()
  }

  override fun removeItem(key: String) {
    prefs.edit().remove(key).apply()
  }

  override fun getOrCreateKey(key: String): String {
    getItem(key)?.let { return it }
    val alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    val random = SecureRandom()
    val generated = buildString { repeat(32) { append(alphabet[random.nextInt(alphabet.length)]) } }
    setItem(key, generated)
    return generated
  }

  private fun secretKey(): SecretKey {
    val keyStore = KeyStore.getInstance(KEYSTORE).apply { load(null) }
    (keyStore.getKey(KEY_ALIAS, null) as? SecretKey)?.let { return it }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
    generator.init(
      KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .build()
    )
    return generator.generateKey()
  }

  companion object : HybridSecureStoreSpec.Companion {
    private const val PREFS_NAME = "securestore"
    private const val KEYSTORE = "AndroidKeyStore"
    private const val KEY_ALIAS = "securestore"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val IV_LENGTH = 12
    private const val TAG_BITS = 128

    override fun constructor() = HybridSecureStore()
  }
}
