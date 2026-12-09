import { useTheme, useMediaQuery } from '@mui/material'

interface ResponsiveState {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  isLargeScreen: boolean
}

/**
 * Custom Hook giúp kiểm tra breakpoints của MUI theo cách Mobile-first.
 * @returns {ResponsiveState} - Trả về trạng thái boolean cho từng kích thước màn hình.
 */
const useResponsive = (): ResponsiveState => {
  const theme = useTheme()

  return {
    isMobile: useMediaQuery(theme.breakpoints.down('sm')), // < 600px
    isTablet: useMediaQuery(theme.breakpoints.between('sm', 'md')), // 600px - 959px
    isDesktop: useMediaQuery(theme.breakpoints.up('md')), // >= 960px
    isLargeScreen: useMediaQuery(theme.breakpoints.up('lg')) // >= 1280px
  }
}

export default useResponsive
