import { type CircularImageProps } from '@/types'

const CircularImage = ({ src, alt, size = 'md', className = '' }: CircularImageProps) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-18 h-18',
    xl: 'w-24 h-24'
  }

  return (
    <>
      {src && (
        <div className={`rounded-full border-1 border-black p-1 ${sizeClasses[size]} ${className}`}>
          <div className='rounded-full border-1 border-gray-300 overflow-hidden w-full h-full p-1 shadow-2xl'>
            <img src={src} alt={alt} className='w-full h-full object-contain aspect-auto' />
          </div>
        </div>
      )}
    </>
  )
}

export default CircularImage
