import '@mui/material/styles'

declare module '@mui/material/styles' {
  interface Palette {
    customColors: {
      primaryLightest: string
      primaryLighter: string
      primaryLight: string
      primaryDark: string

      accentMain: string
      accentLighter: string
      accentSecondary: string

      neutralWhite: string
      neutralLightest: string
      neutralLighter: string
      neutralLight: string
      neutralMain: string
      neutralDark: string
      neutralBlack: string
    }
  }

  interface PaletteOptions {
    customColors?: {
      primaryLightest?: string
      primaryLighter?: string
      primaryLight?: string
      primaryDark?: string

      accentMain?: string
      accentLighter?: string
      accentSecondary?: string

      neutralWhite?: string
      neutralLightest?: string
      neutralLighter?: string
      neutralLight?: string
      neutralMain?: string
      neutralDark?: string
      neutralBlack?: string
    }
  }
}

export type { Palette, PaletteOptions }
