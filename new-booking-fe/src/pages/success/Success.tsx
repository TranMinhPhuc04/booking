import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components'
import { Illustrator } from '@/assets/imgs'
import Confetti from 'react-confetti'

const Success = () => {
  const navigate = useNavigate()
  const handleGoHome = () => {
    navigate('/')
  }

  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const update = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  return (
    <div className='h-screen bg-white flex flex-col relative overflow-hidden'>
      {/* Confetti Effect */}
      <Confetti width={size.width} height={size.height} recycle={false} numberOfPieces={300} gravity={0.3} />
      <div className='p-4 flex-1 flex flex-col items-center justify-center'>
        {/* Success Icon */}
        <div className='mb-8'>
          <img src={Illustrator} alt='Booking Success Icon' className='w-36 h-36 mx-auto' />
        </div>

        {/* Success Message */}
        <div className='text-center mb-8'>
          <h1 className='text-2xl font-bold text-gray-900 mb-4'>Thank you! Your booking has been confirmed.</h1>
          <p className='text-lg text-gray-600 mb-2'>Please check your email for receipt and booking details</p>
        </div>
        {/* Action Buttons */}
        <div className='w-full max-w-sm space-y-3'>
          <Button variant='outline' className='w-full text-orange-500 border-orange-500' onClick={handleGoHome}>
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  )
}

export default Success
