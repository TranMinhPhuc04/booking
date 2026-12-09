import '@mui/material/styles'
import React from 'react'

// Mở rộng interface Typography để thêm custom variants
declare module '@mui/material/styles' {
  interface TypographyVariants {
    largeTitle: React.CSSProperties
    largeTitleSemiBold: React.CSSProperties

    title22SemiBold: React.CSSProperties
    title22Medium: React.CSSProperties

    title20SemiBold: React.CSSProperties
    title20Medium: React.CSSProperties
    title20Regular: React.CSSProperties

    heading18Bold: React.CSSProperties
    heading18SemiBold: React.CSSProperties
    heading18Medium: React.CSSProperties

    heading16SemiBold: React.CSSProperties
    heading16Medium: React.CSSProperties
    heading16Regular: React.CSSProperties

    subheadline14Bold: React.CSSProperties
    subheadline14SemiBold: React.CSSProperties
    subheadline14Medium: React.CSSProperties

    body14Regular: React.CSSProperties
    body14SemiBold: React.CSSProperties

    callout12Medium: React.CSSProperties
    callout12Regular: React.CSSProperties
    callout11Regular: React.CSSProperties

    masteryKingdom: React.CSSProperties
  }

  interface TypographyVariantsOptions {
    largeTitle?: React.CSSProperties
    largeTitleSemiBold?: React.CSSProperties

    title22SemiBold?: React.CSSProperties
    title22Medium?: React.CSSProperties

    title20SemiBold?: React.CSSProperties
    title20Medium?: React.CSSProperties
    title20Regular?: React.CSSProperties

    heading18Bold?: React.CSSProperties
    heading18SemiBold?: React.CSSProperties
    heading18Medium?: React.CSSProperties

    heading16SemiBold?: React.CSSProperties
    heading16Medium?: React.CSSProperties
    heading16Regular?: React.CSSProperties

    subheadline14Bold?: React.CSSProperties
    subheadline14SemiBold?: React.CSSProperties
    subheadline14Medium?: React.CSSProperties

    body14Regular?: React.CSSProperties
    body14SemiBold?: React.CSSProperties

    callout12Medium?: React.CSSProperties
    callout12Regular?: React.CSSProperties
    callout11Regular?: React.CSSProperties

    masteryKingdom?: React.CSSProperties
  }
}

// Mở rộng TypographyProps để có thể dùng variant="largeTitle" trong component
declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    largeTitle: true
    largeTitleSemiBold: true

    title22SemiBold: true
    title22Medium: true

    title20SemiBold: true
    title20Medium: true
    title20Regular: true

    heading18Bold: true
    heading18SemiBold: true
    heading18Medium: true

    heading16SemiBold: true
    heading16Medium: tru
    heading16Regular: true

    subheadline14Bold: true
    subheadline14SemiBold: true
    subheadline14Medium: true

    body14Regular: true
    body14SemiBold: true

    callout12Medium: true
    callout12Regular: true
    callout11Regular: true

    masteryKingdom: true
  }
}

export type { TypographyVariants, TypographyVariantsOptions, TypographyPropsVariantOverrides }
