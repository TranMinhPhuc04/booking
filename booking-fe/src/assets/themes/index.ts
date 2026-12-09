import '@mui/material/styles'
import { createTheme } from '@mui/material/styles'
import { Theme } from '../../types/theme'
const theme: Theme = createTheme({
  palette: {
    primary: {
      main: '#F36F40',
      light: '#F68B46',
      dark: '#F05123',
      contrastText: '#FFFFFF'
    },
    secondary: {
      main: '#34C759',
      contrastText: '#FFFFFF'
    },
    error: {
      main: '#DA1E28'
    },

    // Custom Colors
    customColors: {
      primaryLightest: '#FDD1B3',
      primaryLighter: '#F9AA76',
      primaryLight: '#F68B46',
      primaryDark: '#F05123',

      accentMain: '#DA1E28',
      accentLighter: '#E76D74',
      accentSecondary: '#34C759',

      neutralWhite: '#FFFFFF',
      neutralLightest: '#E5E5EA',
      neutralLighter: '#D1D1D6',
      neutralLight: '#AEAEB2',
      neutralMain: '#8E8E93',
      neutralDark: '#6D6D6D',
      neutralBlack: '#000000'
    }
  },
  typography: {
    fontFamily: 'Poppins, sans-serif',

    // Large Titles
    largeTitle: {
      fontSize: '34px',
      fontWeight: 700, // Bold
      lineHeight: '51px'
    },

    largeTitleSemiBold: {
      fontSize: '34px',
      fontWeight: 600, // SemiBold
      lineHeight: '51px'
    },

    // Titles
    title22SemiBold: {
      fontSize: '22px',
      fontWeight: 600,
      lineHeight: '33px'
    },

    title22Medium: {
      fontSize: '22px',
      fontWeight: 500,
      lineHeight: '33px'
    },

    title20SemiBold: {
      fontSize: '20px',
      fontWeight: 600,
      lineHeight: '30px'
    },

    title20Medium: {
      fontSize: '20px',
      fontWeight: 500,
      lineHeight: '30px'
    },

    title20Regular: {
      fontSize: '20px',
      fontWeight: 400,
      lineHeight: '30px'
    },

    // Headings
    heading18Bold: {
      fontSize: '18px',
      fontWeight: 700,
      lineHeight: '27px'
    },

    heading18SemiBold: {
      fontSize: '18px',
      fontWeight: 600,
      lineHeight: '27px'
    },

    heading18Medium: {
      fontSize: '18px',
      fontWeight: 500,
      lineHeight: '27px'
    },

    heading16SemiBold: {
      fontSize: '16px',
      fontWeight: 600,
      lineHeight: '27px'
    },

    heading16Medium: {
      fontSize: '16px',
      fontWeight: 500,
      lineHeight: '24px'
    },

    heading16Regular: {
      fontSize: '16px',
      fontWeight: 400,
      lineHeight: '27px'
    },

    // Subheadlines
    subheadline14Bold: {
      fontSize: '14px',
      fontWeight: 700,
      lineHeight: '21px'
    },

    subheadline14SemiBold: {
      fontSize: '14px',
      fontWeight: 600,
      lineHeight: '21px'
    },

    subheadline14Medium: {
      fontSize: '14px',
      fontWeight: 500,
      lineHeight: '21px'
    },

    // Body
    body14Regular: {
      fontSize: '14px',
      fontWeight: 400,
      lineHeight: '21px'
    },
    body14SemiBold: {
      fontSize: '14px',
      fontWeight: 600,
      lineHeight: '21px'
    },

    // Callout
    callout12Medium: {
      fontSize: '12px',
      fontWeight: 500,
      lineHeight: '18px'
    },
    callout12Regular: {
      fontSize: '12px',
      fontWeight: 400,
      lineHeight: '18px'
    },
    callout11Regular: {
      fontSize: '11px',
      fontWeight: 400,
      lineHeight: '16.5px'
    },

    // Custom Font for "Eyedesign"
    masteryKingdom: {
      fontFamily: 'Mastery Kingdom, sans-serif',
      fontSize: '48px',
      fontWeight: 400,
      lineHeight: '56px'
    }
  },
  components: {
    MuiTypography: {
      defaultProps: {
        variantMapping: {
          largeTitle: 'h1',
          largeTitleSemiBold: 'h2',
          title22SemiBold: 'h3',
          title22Medium: 'h4',
          title20SemiBold: 'h5',
          title20Regular: 'h6',
          heading18Bold: 'h2',
          heading18SemiBold: 'h3',
          heading18Medium: 'h4',
          heading16SemiBold: 'h5',
          heading16Regular: 'p',
          subheadline14Bold: 'strong',
          subheadline14SemiBold: 'strong',
          body14Regular: 'p',
          body14SemiBold: 'p',
          callout12Medium: 'span',
          callout12Regular: 'span',
          masteryKingdom: 'h1'
        }
      }
    }
  }
})

export default theme
