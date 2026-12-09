import { BookingLayout } from '../../layouts'
import { commonSettings } from '../../utils/settings'

const TermsOfService = () => {
  const termsOfService = commonSettings.getStorage('terms_of_service') as string
  return (
    <BookingLayout title='Terms of Service'>
      <div dangerouslySetInnerHTML={{ __html: termsOfService }} />
    </BookingLayout>
  )
}

export default TermsOfService
