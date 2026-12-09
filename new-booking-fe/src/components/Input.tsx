import { forwardRef, type Ref } from 'react'
import { type InputProps } from '@/types'
import { type ChangeEventHandler, type FocusEventHandler } from 'react'

const Input = forwardRef<HTMLInputElement | HTMLTextAreaElement, InputProps>((props, ref) => {
  const {
    icon,
    iconPosition = 'start',
    errorMessage,
    fullWidth = false,
    className = '',
    multiline = false,
    rows = 4,
    ...restProps
  } = props

  const hasError = !!errorMessage

  const baseClasses = 'w-full px-3 py-2 rounded-lg border transition-colors duration-200 focus:outline-none'
  const errorClasses = hasError
    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
    : 'border-gray-300 focus:ring-orange-500 focus:border-orange-500 hover:border-gray-400'

  const inputClasses = `${baseClasses} ${errorClasses} ${className}`

  return (
    <div className={fullWidth ? 'w-full' : ''}>
      <div className='relative'>
        {iconPosition === 'start' && icon && (
          <div className='absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none'>
            <div className={hasError ? 'text-red-500' : 'text-gray-500'}>{icon}</div>
          </div>
        )}

        {multiline ? (
          <textarea
            ref={ref as Ref<HTMLTextAreaElement>}
            rows={rows}
            className={`${inputClasses} resize-none ${iconPosition === 'start' && icon ? 'pl-10' : ''} ${
              iconPosition === 'end' && icon ? 'pr-10' : ''
            }`}
            onChange={restProps.onChange as unknown as ChangeEventHandler<HTMLTextAreaElement>}
            onBlur={restProps.onBlur as unknown as FocusEventHandler<HTMLTextAreaElement>}
            onFocus={restProps.onFocus as unknown as FocusEventHandler<HTMLTextAreaElement>}
            placeholder={restProps.placeholder}
            disabled={restProps.disabled}
            name={restProps.name}
            id={restProps.id}
          />
        ) : (
          <input
            ref={ref as Ref<HTMLInputElement>}
            type='text'
            className={`${inputClasses} ${iconPosition === 'start' && icon ? 'pl-10' : ''} ${
              iconPosition === 'end' && icon ? 'pr-10' : ''
            }`}
            {...restProps}
          />
        )}

        {iconPosition === 'end' && icon && (
          <div className='absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none'>
            <div className={hasError ? 'text-red-500' : 'text-gray-500'}>{icon}</div>
          </div>
        )}
      </div>

      {errorMessage && <p className='mt-1 text-sm text-red-500'>{errorMessage}</p>}
    </div>
  )
})

Input.displayName = 'Input'

export default Input
