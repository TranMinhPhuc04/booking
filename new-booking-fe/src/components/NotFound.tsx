import { useNavigate } from 'react-router-dom'
import { Button } from '@/components'

const NotFound = () => {
  const navigate = useNavigate()
  const handleBack = () => {
    navigate('/')
  }

  return (
    <div className='min-h-screen bg-gray-50 flex items-center justify-center px-4'>
      <div className='text-center max-w-md'>
        {/* 404 Icon */}
        <div className='mb-8'>
          <div className='relative'>
            <div className='text-9xl font-bold text-gray-200'>404</div>
            <div className='absolute inset-0 flex items-center justify-center'>
              <svg className='w-24 h-24 text-gray-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={1.5}
                  d='M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.47-.881-6.08-2.33M15 9a3 3 0 11-6 0 3 3 0 016 0z'
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Title */}
        <h1 className='text-3xl font-bold text-gray-800 mb-4'>404</h1>

        {/* Message */}
        <p className='text-gray-600 text-lg mb-8 leading-relaxed'>Trang bạn đang tìm kiếm không tồn tại</p>

        {/* Action Buttons */}
        <div className='space-y-4'>
          <Button variant='primary' size='lg' onClick={handleBack} className='w-full'>
            Quay lại trang trước
          </Button>

          <Button
            variant='outline'
            size='md'
            onClick={() => {
              window.location.href = '/'
            }}
            className='w-full'
          >
            Về trang chủ
          </Button>
        </div>

        {/* Decorative Elements */}
        <div className='mt-12 flex justify-center space-x-2'>
          <div className='w-2 h-2 bg-gray-300 rounded-full animate-bounce'></div>
          <div className='w-2 h-2 bg-gray-300 rounded-full animate-bounce' style={{ animationDelay: '0.1s' }}></div>
          <div className='w-2 h-2 bg-gray-300 rounded-full animate-bounce' style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
