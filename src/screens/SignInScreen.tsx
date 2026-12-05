import { useState } from 'react'
import { Linking } from 'nitro-ui-core'
import { Image, Keyboard, useKeyboardInset, useSafeAreaInsets, View } from 'nitro-ui-renderer'
import logo from '../assets/headphones.svg'
import { SignInError, useAuth } from '../state/auth'
import { AppText } from '../components/AppText'
import { AppTextInput } from '../components/AppTextInput'
import { Button } from '../components/Button'
import { LISTENBRAINZ_SETTINGS_URL } from '../config'
import { useTheme } from '../theme'

export function SignInScreen() {
  const { theme } = useTheme()
  const signIn = useAuth((state) => state.signIn)
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()

  const [token, setToken] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (checking) return
    setChecking(true)
    setError(null)
    try {
      await signIn(token)
      Keyboard.dismiss()
    } catch (caught) {
      setError(caught instanceof SignInError ? caught.message : 'Something went wrong. Try again.')
      setChecking(false)
    }
  }

  const openSettings = () => {
    Linking.openURL(LISTENBRAINZ_SETTINGS_URL).catch(console.error)
  }

  return (
    <View
      style={{ background: theme.background }}
      layout={{
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingTop: insets.top,
        paddingBottom: Math.max(insets.bottom, keyboardInset) + 16,
      }}
    >
      <View layout={{ alignItems: 'center', marginBottom: 32 }}>
        <Image image={logo} style={{ tintColor: theme.accent }} layout={{ width: 86, height: 80, marginBottom: 20 }} />
        <AppText fontSize={34} fontWeight="bold" color={theme.text}>
          Freakwency
        </AppText>
        <AppText fontSize={16} color={theme.secondaryText} textAlign="center" layout={{ marginTop: 8 }}>
          Your ListenBrainz listens, stats and collages.
        </AppText>
      </View>

      <AppText fontSize={13} fontWeight="semibold" color={theme.secondaryText} layout={{ marginBottom: 8, marginLeft: 4 }}>
        USER TOKEN
      </AppText>
      <View
        style={{ background: theme.surface, cornerRadius: 12, borderColor: error ? theme.danger : theme.separator }}
        layout={{ borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 }}
      >
        <AppTextInput
          placeholder="Paste your ListenBrainz token"
          secureTextEntry
          autoCorrect={false}
          autoCapitalize="none"
          onTextChanged={(change) => {
            setToken(change.text)
            if (error) setError(null)
          }}
          layout={{ minHeight: 24 }}
        />
      </View>

      {error ? (
        <AppText fontSize={14} color={theme.danger} layout={{ marginTop: 8, marginLeft: 4 }}>
          {error}
        </AppText>
      ) : (
        <AppText fontSize={14} color={theme.secondaryText} layout={{ marginTop: 8, marginLeft: 4 }}>
          Find it on your ListenBrainz settings page. It stays encrypted on this device.
        </AppText>
      )}

      <View layout={{ marginTop: 24 }}>
        <Button title={checking ? 'Checking…' : 'Sign In'} onPress={submit} disabled={checking || !token.trim()} />
        <View layout={{ marginTop: 8 }}>
          <Button title="Get my token" variant="plain" onPress={openSettings} />
        </View>
      </View>
    </View>
  )
}
