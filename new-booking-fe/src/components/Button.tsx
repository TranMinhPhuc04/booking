import { useState } from 'react'
import { type ButtonProps } from '@/types'

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  onClick,
  className = '',
  type = 'button',
  loadingText = 'Loading...',
  isLoading = false
}: ButtonProps) => {
  const [internalLoading, setInternalLoading] = useState(false)
  const effectiveLoading = isLoading ?? internalLoading
  const baseClasses = 'font-medium rounded-lg focus:outline-none flex items-center justify-center'

  const variantClasses = {
    primary: 'bg-orange-500 text-white hover:bg-orange-600 focus:ring-orange-500',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-gray-500',
    link: 'text-orange-500 hover:text-orange-600'
  }

  const sizeClasses = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-3 text-base',
    lg: 'px-6 py-4 text-lg'
  }

  const disabledClasses = disabled || effectiveLoading ? 'bg-gray-400 text-white cursor-not-allowed' : 'cursor-pointer'

  const classes =
    disabled || effectiveLoading
      ? `${baseClasses} ${sizeClasses[size]} ${disabledClasses} ${className}`
      : `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${className}`

  const handleClick = async () => {
    if (effectiveLoading || disabled) return

    if (!onClick) return

    // Auto loading if consumer không truyền isLoading
    const shouldAuto = isLoading === undefined
    try {
      if (shouldAuto) setInternalLoading(true)
      await onClick()
    } finally {
      if (shouldAuto) setInternalLoading(false)
    }
  }

  return (
    <button type={type} className={classes} onClick={handleClick} disabled={disabled || effectiveLoading}>
      {effectiveLoading ? (
        <div className='flex items-center justify-center'>
          <div className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2'></div>
          {loadingText}
        </div>
      ) : (
        children
      )}
    </button>
  )
}

export default Button
