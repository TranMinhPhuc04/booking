import type { Location } from './store'

export interface ButtonProps {
  children: React.ReactNode
  variant?: 'primary' | 'outline' | 'link'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  className?: string
  onClick?: () => Promise<void> | void
  loadingText?: string
  isLoading?: boolean
}

export interface CircularImageProps {
  src: string
  alt: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export interface HeaderBackProps {
  title: string
  closeTo: string
}

export interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoutes?: string[]
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode
  iconPosition?: 'start' | 'end'
  errorMessage?: string
  fullWidth?: boolean
  multiline?: boolean
  rows?: number
}

export interface NotFoundProps {
  title?: string
  message?: string
  showBackButton?: boolean
  onBack?: () => void
}

export interface LocationItemProps {
  location: Location
  onClick: () => void
  className?: string
  isShowContact?: boolean
}

export type DynamicCategory = { id: string; label: string; selectedCount: number }

export type ServiceGroupId = string

export type ServiceItem = {
  id: string
  name: string
  price: number
  status: string
  deposit: number | null
  duration: string
  visibility: string
  max_discount: number
  service_code: string | null
  is_complementary: number
  service_group_id: string
  beforeTouchUpDate: number | null
  tag: string[]
}

// Avatar component interfaces
export interface AvatarProps {
  firstName?: string
  lastName?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

// Calendar component interfaces
export interface CalendarProps {
  open: boolean
  serviceId?: string | null // Thêm serviceId để biết update selectedDate cho service nào
  onClose: () => void
  onConfirm?: () => void
}

// PaymentForm component interfaces
export interface PaymentFormData {
  nameOnCard: string
  cardNumber: string
  expiryDate: string
  cvv: string
  country: string
}

// PhoneNumberField component interfaces
export interface PhoneNumberFieldProps {
  name: string
  formik: any // FormikProps<any>
}

export interface CountryFormat {
  code: string
  name: string
  dialCode: string
  format: {
    leadingDigit?: string
    stripLeadingZero: boolean
    minLength: number
    maxLength: number
  }
}

export interface ServiceAccordionProps {
  service: {
    id: string
    name: string
    duration: string | number
    price: number | string
    selectedDate?: string
  }
  expanded: boolean
  onToggle: () => void
  onRemove: (serviceId: string) => void
  onOpenCalendar: (serviceId: string) => void
  selectedDate?: string
  selectedLocation?: any // Location type
}
