import type { FontAsset, FontWeight } from 'nitro-ui-renderer'
import alloBold from '../assets/fonts/Allo-Bold.otf'
import alloMedium from '../assets/fonts/Allo-Medium.otf'
import alloRegular from '../assets/fonts/Allo-Regular.otf'
import alloSemiBold from '../assets/fonts/Allo-SemiBold.otf'

// Allo (SIL Open Font License 1.1, see assets/fonts/OFL.txt): https://github.com/joshpuckett/allo
// A custom font file fixes its own weight, so each weight is its own file.
export const fonts: Record<FontWeight, FontAsset> = {
  regular: alloRegular,
  medium: alloMedium,
  semibold: alloSemiBold,
  bold: alloBold,
}
