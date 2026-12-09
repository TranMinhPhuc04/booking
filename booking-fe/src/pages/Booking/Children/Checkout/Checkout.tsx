import { useState, useEffect, useRef } from 'react'
import { Box, Button, CircularProgress, Fade, Modal, Typography } from '@mui/material'
import { useStripe, useElements, PaymentElement, Elements } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { BookingLayout } from '../../../../layouts'
import { commonSettings } from '../../../../utils/settings'
import { useNavigate } from 'react-router'
import type { NotificationMethods } from '../../../../types/Components/NotificationProps'
import { get } from 'lodash'
import { useConfig } from '../../../../components/ConfigProvider/ConfigProvider'
import { stripeServices } from '../../../../services'
import { X } from '@mui/icons-material'

const host = window.location.hostname === 'localhost' ? 'booking-dev.mykomo.co' : window.location.hostname
const validReturnUrl = `${host}/successful`
const returnUrl = validReturnUrl.startsWith('http') ? validReturnUrl : `https://${validReturnUrl}`

const PaymentForm = ({ clientSecret }: { clientSecret: string }) => {
  const navigate = useNavigate()
  const stripe = useStripe()
  const elements = useElements()
  const [openModal, setOpenModal] = useState<{ open: boolean; type: string }>({
    open: false,
    type: 'progress'
  })
  const notificationRef = useRef<NotificationMethods | null>(null)

  const handlePaymentSubmit = async () => {
    if (!stripe || !elements) return
    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl
        },
        redirect: 'if_required'
      })

      if (result.error) {
        console.error('Payment Error:', result.error)
        if (notificationRef.current) {
          notificationRef.current?.showNotification(get(result.error, 'message', ''), 'error')
        }
      } else if (result.paymentIntent?.status === 'succeeded') {
        try {
          await stripe.retrievePaymentIntent(clientSecret)

          setOpenModal({ open: true, type: 'progress' })
          setTimeout(() => {
            localStorage.setItem('paymentSuccess', 'true')
            navigate('/successful')
            return
          }, 5000)
        } catch (error) {
          setOpenModal({ open: true, type: 'error' })

          console.error('Error:', error)
        }
      } else {
        setOpenModal({ open: true, type: 'progress' })
      }
    } catch (error) {
      setOpenModal({ open: true, type: 'error' })
      console.error('Error:', error)
    }
  }

  return (
    <Box sx={{ padding: 3, border: '1px solid #ddd', borderRadius: 2 }}>
      {/* Stripe Payment Element */}
      <PaymentElement />

      <Button
        variant='contained'
        color='primary'
        sx={{ width: '100%', mt: 3 }}
        onClick={handlePaymentSubmit}
        disabled={!stripe || !elements}
      >
        Confirm Payment
      </Button>
      <Modal
        open={openModal.open}
        onClose={() => setOpenModal({ open: false, type: 'progress' })}
        aria-labelledby='modal-modal-title'
        aria-describedby='modal-modal-description'
      >
        <Fade in={openModal.open}>
          <Box
            sx={{
              position: 'absolute',
              top: '25%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: '400px',
              textAlign: 'center',
              bgcolor: 'background.paper',
              borderRadius: 5,
              boxShadow: 24,
              gap: '16px',
              p: 6
            }}
          >
            <Box
              sx={{
                width: '60px',
                height: '60px',
                bgcolor: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%'
              }}
            >
              {openModal.type === 'progress' ? (
                <CircularProgress sx={{ color: 'white' }} />
              ) : (
                <X sx={{ color: 'white' }} />
              )}
            </Box>
            <Typography variant='heading16SemiBold' sx={{ color: 'black' }}>
              {openModal.type === 'progress' ? 'Processing Your Payment...' : 'Payment Failed'}
            </Typography>
            <Typography sx={{ color: '#939393', fontSize: '14px', fontWeight: 400 }}>
              {openModal.type === 'progress'
                ? 'Please wait while we complete your transaction.'
                : "We couldn't process your payment. Please check your card details or try another payment method."}
            </Typography>
            {openModal.type === 'error' && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
                <Button
                  onClick={() => setOpenModal({ open: false, type: 'progress' })}
                  variant='contained'
                  sx={{ width: '100%', bgcolor: '#F05123', p: 1.5, color: 'white' }}
                >
                  Try Again
                </Button>
                <Button
                  variant='text'
                  sx={{ width: '100%', color: '#F05123', border: '1px solid #F05123', bgcolor: 'white' }}
                >
                  Change Payment Method
                </Button>
              </Box>
            )}
          </Box>
        </Fade>
      </Modal>
    </Box>
  )
}

const PaymentMethodComponent = () => {
  const config = useConfig()
  const stripePromise = loadStripe(config.stripekey)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const depositAmount = commonSettings.getStorageJson('depositAmount')
  const notificationRef = useRef<NotificationMethods | null>(null)
  const fetchClientSecret = async () => {
    const body = {
      amount: depositAmount,
      order_id: 'ORD123456',
      payment_method_id: 'pm_card_visa',
      return_url: returnUrl,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never'
      }
    }
    try {
      const response: { clientSecret: string } = await stripeServices.getStripe(body)

      setClientSecret(response.clientSecret)
    } catch (error) {
      console.error('Error fetching clientSecret:', error)
      if (notificationRef.current) {
        notificationRef.current?.showNotification(get(error, 'message', ''), 'error')
      }
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    fetchClientSecret()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <BookingLayout title='Select payment'>
      {clientSecret && (
        <Elements stripe={stripePromise} options={{ clientSecret }}>
          <PaymentForm clientSecret={clientSecret} />
        </Elements>
      )}
    </BookingLayout>
  )
}

export default PaymentMethodComponent
