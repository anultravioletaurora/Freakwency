import { Text, type TextProps } from 'nitro-ui-renderer'
import { fonts } from '../theme/fonts'

/** The app's text component: `Text` set in the app font. Use it everywhere instead of `Text`. */
export function AppText({ fontWeight = 'regular', ...props }: TextProps) {
  return <Text {...props} font={fonts[fontWeight]} />
}
