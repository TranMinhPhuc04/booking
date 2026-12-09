import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import useTitle from '@/hooks/useTitle'
import { useConfig } from '@/context/ConfigContext'
import { HeaderBack, BookingStepper } from '@/components'

const BookingLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation()
  const params = useParams()
  const [isLoading, setIsLoading] = useState(true)
  const { name, logo } = useConfig()

  // Lấy title từ params hoặc từ pathname
  const getPageTitle = () => {
    const pathname = location.pathname
    const titleParam = params.title as string

    if (titleParam) {
      return titleParam
    }

    // Mapping pathname to title
    const titleMap: Record<string, string> = {
      '/services': 'Select services',
      '/location': 'Select location',
      '/therapists': 'Select therapist',
      '/information': 'Your information',
      '/consent-form': 'Consent form',
      '/summary': 'Booking summary',
      '/checkout': 'Checkout',
      '/success': 'Booking successful'
    }

    return titleMap[pathname] || 'Booking'
  }

  useTitle(`${name} - Booking`, logo)

  useEffect(() => {
    setIsLoading(true)
    const timer = setTimeout(() => setIsLoading(false), 300)
    return () => clearTimeout(timer)
  }, [location.key])

  return (
    <div className='flex justify-center items-center flex-1 w-screen h-screen overflow-hidden min-h-0 flex-col'>
      {isLoading && (
        <div className='fixed inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50'>
          <div className='flex flex-col items-center gap-3'>
            <div className='animate-spin rounded-full h-8 w-8 border-4 border-orange-500 border-t-transparent'></div>
          </div>
        </div>
      )}
      {/* Chỉ hiển thị HeaderBack khi không phải trang home */}

      <div className='overflow-hidden w-full h-full max-w-[1440px]'>{children}</div>
    </div>
  )
}

export default BookingLayout
