import { useState, useEffect } from 'react'

const useMobile = () => {
  const [isMobile, setIsMobile] = useState<boolean>(false)

  useEffect(() => {
    const checkIsMobile = () => {
      // Kiểm tra kích thước màn hình
      const isSmallScreen = window.innerWidth <= 768

      // Kiểm tra user agent
      const userAgent = navigator.userAgent.toLowerCase()
      const isMobileUserAgent = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent)

      // Kiểm tra touch capability
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0

      // Kết hợp các điều kiện để xác định thiết bị di động
      const mobile = isSmallScreen || (isMobileUserAgent && isTouchDevice)

      setIsMobile(mobile)
    }

    // Kiểm tra lần đầu
    checkIsMobile()

    // Lắng nghe sự kiện resize
    window.addEventListener('resize', checkIsMobile)

    // Cleanup
    return () => {
      window.removeEventListener('resize', checkIsMobile)
    }
  }, [])

  return isMobile
}

export default useMobile
