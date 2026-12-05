import { useEffect, useRef, useState } from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import { TapGestureRecognizer, View } from 'nitro-ui-renderer'
import { AppText } from './AppText'
import { useTheme } from '../theme'

interface ButtonProps {
  title: string
  onPress: () => void
  /** `filled` uses the accent color; `plain` is accent-colored text. */
  variant?: 'filled' | 'plain'
  disabled?: boolean
}

export function Button({ title, onPress, variant = 'filled', disabled = false }: ButtonProps) {
  const { theme } = useTheme()

  // A native recognizer is created once per button (a lazy initializer, not memoization),
  // and the ref hands it the latest handler without recreating it each render.
  const handler = useRef({ onPress, disabled })
  useEffect(() => {
    handler.current = { onPress, disabled }
  })
  const [gestures] = useState(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => {
      if (!handler.current.disabled) handler.current.onPress()
    }
    return [tap]
  })

  if (variant === 'plain') {
    return (
      <View gestureRecognizers={gestures} layout={{ paddingVertical: 10, alignItems: 'center' }}>
        <AppText color={theme.accent} fontSize={16} fontWeight="medium" style={{ opacity: disabled ? 0.4 : 1 }}>
          {title}
        </AppText>
      </View>
    )
  }

  const label = (
    <AppText color={theme.onAccent} fontSize={17} fontWeight="semibold">
      {title}
    </AppText>
  )
  const layout = { paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center' } as const
  const opacity = disabled ? 0.5 : 1
  const style = { cornerRadius: 14, background: theme.accent, opacity }

  return isLiquidGlassSupported ? (
    <LiquidGlassView
      interactive
      tintColor={theme.accent}
      style={{ cornerRadius: 14, opacity }}
      layout={layout}
      gestureRecognizers={gestures}
    >
      {label}
    </LiquidGlassView>
  ) : (
    <View style={style} layout={layout} gestureRecognizers={gestures}>
      {label}
    </View>
  )
}
