import { TypographyVariants, TypographyPropsVariantOverrides, TypographyVariantsOptions } from './typography'
import { Palette, PaletteOptions } from './palette'
interface Theme
  extends TypographyVariants,
    TypographyPropsVariantOverrides,
    TypographyVariantsOptions,
    Palette,
    PaletteOptions {}

export type { Theme }
