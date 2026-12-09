import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Elements, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { PaymentElement } from '@stripe/react-stripe-js'
import { HeaderBack, Button } from '@/components'
import { useConfig } from '@/context/ConfigContext'
import { useAppSelector, useAppDispatch } from '@/store'
import { clearAllBookingData, clearSelectedServices } from '@/store/slice'
import { stripeServices, bookingServices } from '@/services'

const returnUrl = `${window.location.origin}/success`
// Component con để sử dụng Stripe hooks
const PaymentForm = ({
  clientSecret,
  payment_intent_id,
  finalAmount
}: {
  clientSecret: string
  payment_intent_id: string
  finalAmount: number
}) => {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const stripe = useStripe()
  const elements = useElements()
  const isProcessingRef = useRef(false)
  const [isLoading, setIsLoading] = useState(false)
  const { booking } = useAppSelector((state) => state.booking)
  const handleCompletePayment = useCallback(async () => {
    // Kiểm tra điều kiện trước khi bắt đầu
    if (!stripe || !elements) {
      alert('Stripe is not ready. Please try again.')
      return
    }

    if (!clientSecret) {
      alert('Payment intent is not ready. Please try again.')
      return
    }

    if (isProcessingRef.current || isLoading) {
      return
    }

    try {
      isProcessingRef.current = true
      setIsLoading(true)

      // Submit elements trước khi confirm payment (yêu cầu bắt buộc của Stripe)
      const { error: submitError } = await elements.submit()
      if (submitError) {
        alert(`Validation error: ${submitError.message || 'Please check your payment information.'}`)
        setIsLoading(false)
        isProcessingRef.current = false
        return
      }

      // Retrieve payment intent để kiểm tra trạng thái
      const { paymentIntent: retrievedPaymentIntent, error: retrieveError } =
        await stripe.retrievePaymentIntent(clientSecret)

      if (retrieveError) {
        alert(`Error retrieving payment intent: ${retrieveError.message}`)
        setIsLoading(false)
        isProcessingRef.current = false
        return
      }
      // Confirm payment với PaymentElement
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret: clientSecret,
        confirmParams: {
          return_url: returnUrl
        },
        redirect: 'if_required'
      })

      if (error) {
        alert(`Payment error: ${error.message || 'An error occurred during payment. Please try again.'}`)
        setIsLoading(false)
        isProcessingRef.current = false
        return
      }

      // Kiểm tra trạng thái payment
      if (paymentIntent && paymentIntent.status === 'succeeded') {
        try {
          const bookingRes = await bookingServices.createBooking({
            ...(booking || {}),
            payment_intent_id
          })

          if (bookingRes?.message === 'booking_create_success') {
            const bookingId = bookingRes.data?.booking?.id
            if (bookingId) {
              if (booking?.voucher_code) {
                await bookingServices.applyVoucher({
                  voucher_code: booking?.voucher_code,
                  customer_phone: booking?.phone,
                  booking_id: bookingId
                })
              }
              // e.g., "Voucher application completed"
              navigate('/success')
              setTimeout(() => {
                dispatch(clearSelectedServices())
                dispatch(clearAllBookingData())
              }, 500)
            }
          } else {
            alert('Payment successful but failed to create booking. Please contact support.')
            setIsLoading(false)
            isProcessingRef.current = false
          }
        } catch (bookingError) {
          alert('Payment successful but failed to create booking. Please contact support.')
          setIsLoading(false)
          isProcessingRef.current = false
        }
      } else {
        alert('Payment not completed. Please try again.')
        setIsLoading(false)
        isProcessingRef.current = false
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'An error occurred during payment. Please try again.'
      alert(errorMessage)
      setIsLoading(false)
      isProcessingRef.current = false
    }
  }, [stripe, elements, clientSecret, finalAmount, dispatch, navigate, returnUrl])
  return (
    <div className='overflow-y-auto scrollbar-hide'>
      <PaymentElement />
      <Button
        disabled={!stripe || !elements || isLoading}
        onClick={handleCompletePayment}
        className='w-full px-4 mt-4 mb-8 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-base'
      >
        {isLoading ? (
          <div className='flex items-center justify-center gap-2'>
            <div className='animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent'></div>
            Processing...
          </div>
        ) : (
          'Complete Payment'
        )}
      </Button>
    </div>
  )
}

const Checkout = () => {
  const { stripekey } = useConfig()
  const { booking } = useAppSelector((state) => state.booking)

  // State
  const [client, setClient] = useState<any>(null)
  // Stripe promise
  const stripePromise = loadStripe(stripekey)
  // Lấy finalAmount từ booking data (đã được tính ở Summary)
  const finalAmount = Math.round(booking?.finalAmount || 0)

  // Tạo payment intent khi component mount
  useEffect(() => {
    const createPaymentIntent = async () => {
      try {
        const body = {
          amount: finalAmount,
          order_id: 'ORD123456',
          return_url: returnUrl,
          automatic_payment_methods: {
            enabled: true,
            allow_redirects: 'always'
          }
        }

        const response = await stripeServices.getStripe(body)
        setClient(response)
      } catch (error) {
        alert('An error occurred while creating payment intent. Please try again.')
      }
    }

    createPaymentIntent()
  }, [finalAmount])

  // Loading state
  if (!client?.clientSecret) {
    return (
      <div className='bg-white flex flex-col h-screen w-full pt-4'>
        <div className='p-4 flex-1 overflow-y-auto scrollbar-hide'>
          <HeaderBack title='Checkout' closeTo='/' />

          {/* Loading */}
          <div className='flex items-center justify-center h-64'>
            <div className='text-center'>
              <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4'></div>
              <p className='text-gray-600'>Preparing payment form...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: client?.clientSecret
      }}
    >
      <div className='bg-white flex flex-col w-full h-full pt-4'>
        <div className='flex-1'>
          <div className='px-2'>
            <HeaderBack title='Checkout' closeTo='/' />
          </div>
          <div className='mt-6 px-4'>
            <div className='font-semibold text-lg text-gray-900 mb-4'>Payment Information</div>
            <PaymentForm
              clientSecret={client?.clientSecret}
              payment_intent_id={client?.transaction_id}
              finalAmount={finalAmount}
            />
          </div>
        </div>
      </div>
    </Elements>
  )
}

export default Checkout
