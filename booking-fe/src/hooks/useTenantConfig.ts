import { useEffect } from 'react'
import { useConfig } from '../components/ConfigProvider/ConfigProvider'

const useTenantConfig = () => {
  const tenant = useConfig()

  useEffect(() => {
    // Thiết lập title
    if (tenant.name) {
      document.title = `${tenant.name} - Booking`
    } else {
      document.title = 'Booking'
    }

    // Thiết lập favicon
    if (tenant.logo) {
      const link = (document.querySelector("link[rel*='icon']") || document.createElement('link')) as HTMLLinkElement

      // Xác định type dựa trên extension của URL
      const getImageType = (url: string) => {
        const extension = url.split('.').pop()?.toLowerCase()
        switch (extension) {
          case 'svg':
            return 'image/svg+xml'
          case 'png':
            return 'image/png'
          case 'jpg':
          case 'jpeg':
            return 'image/jpeg'
          case 'ico':
            return 'image/x-icon'
          default:
            return 'image/x-icon'
        }
      }

      link.type = getImageType(tenant.logo)
      link.rel = 'shortcut icon'
      link.href = tenant.logo

      // Thêm vào head nếu chưa có
      if (!document.querySelector("link[rel*='icon']")) {
        document.getElementsByTagName('head')[0].appendChild(link)
      }
    }
  }, [tenant.name, tenant.logo])

  return tenant
}

export default useTenantConfig 