import React from 'react'
import { useLocation } from 'react-router-dom'
import { Stepper, Step, StepLabel, Box } from '@mui/material'

interface BookingStep {
  path: string
  label: string
}

const BookingStepper: React.FC = () => {
  const location = useLocation()

  // Định nghĩa các bước trong quá trình booking
  const steps: BookingStep[] = [
    { path: '/', label: 'Chọn địa điểm' },
    { path: '/services', label: 'Chọn dịch vụ' },
    { path: '/therapists', label: 'Chọn bác sĩ' },
    { path: '/information', label: 'Thông tin cá nhân' },
    { path: '/summary', label: 'Tóm tắt đặt lịch' },
    { path: '/checkout', label: 'Thanh toán' },
    { path: '/success', label: 'Hoàn thành' }
  ]

  // Tìm index của step hiện tại dựa trên path
  const getCurrentStepIndex = (): number => {
    const currentPath = location.pathname
    const stepIndex = steps.findIndex((step) => step.path === currentPath)
    return stepIndex >= 0 ? stepIndex : 0
  }

  const currentStepIndex = getCurrentStepIndex()

  // Chỉ hiển thị stepper khi không phải trang home và không phải các trang không liên quan đến booking
  const shouldShowStepper = () => {
    const currentPath = location.pathname
    const bookingPaths = steps.map((step) => step.path)
    return bookingPaths.includes(currentPath) && currentPath !== '/'
  }

  if (!shouldShowStepper()) {
    return null
  }

  return (
    <Box sx={{ width: '100%', mb: 3, px: { xs: 2, md: 0 } }}>
      <Stepper activeStep={currentStepIndex} alternativeLabel>
        {steps.slice(1).map((step, index) => (
          <Step key={step.path}>
            <StepLabel
              sx={{
                '& .MuiStepLabel-label': {
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  fontWeight: currentStepIndex === index + 1 ? 600 : 400
                },
                '& .MuiStepIcon-root': {
                  fontSize: { xs: '1.25rem', sm: '1.5rem' },
                  '&.Mui-completed': {
                    color: '#f97316' // Orange-500
                  },
                  '&.Mui-active': {
                    color: '#f97316' // Orange-500
                  }
                }
              }}
            >
              {step.label}
            </StepLabel>
          </Step>
        ))}
      </Stepper>
    </Box>
  )
}

export default BookingStepper
