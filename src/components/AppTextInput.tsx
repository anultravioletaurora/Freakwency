import { TextInput, type TextInputProps } from 'nitro-ui-renderer'
import { useTheme } from '../theme'
import { fonts } from '../theme/fonts'

/** The app's text field: `TextInput` set in the app font and theme colors. */
export function AppTextInput(props: TextInputProps) {
  const { theme } = useTheme()
  return (
    <TextInput
      font={fonts.regular}
      color={theme.text}
      placeholderColor={theme.secondaryText}
      selectionColor={theme.accent}
      {...props}
    />
  )
}
