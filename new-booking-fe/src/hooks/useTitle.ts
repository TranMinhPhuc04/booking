import { useEffect } from 'react'

const useTitle = (title: string, favicon?: string) => {
  useEffect(() => {
    // Cập nhật title
    document.title = title

    // Cập nhật favicon nếu có
    if (favicon) {
      const link = document.querySelector('link[rel="icon"]') as HTMLLinkElement
      if (link) {
        link.href = favicon
      } else {
        const newLink = document.createElement('link')
        newLink.rel = 'icon'
        newLink.href = favicon
        document.head.appendChild(newLink)
      }
    }
  }, [title, favicon])
}

export default useTitle
