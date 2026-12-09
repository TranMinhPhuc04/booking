import { type AvatarProps } from '@/types'

const Avatar = ({ firstName = '', lastName = '', size = 'md', className = '' }: AvatarProps) => {
  // Lấy 2 chữ cái đầu (firstName + lastName)
  const getInitials = () => {
    const firstInitial = firstName.charAt(0).toUpperCase()
    const lastInitial = lastName.charAt(0).toUpperCase()
    return firstInitial + lastInitial
  }

  // Size classes
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl'
  }

  return (
    <div
      className={`
        ${sizeClasses[size]}
        ${className}
        rounded-full
        bg-gradient-to-br from-orange-400 to-orange-600
        text-white
        font-semibold
        flex
        items-center
        justify-center
        shadow-md
        border-2
        border-white
      `}
    >
      {getInitials()}
    </div>
  )
}

export default Avatar
