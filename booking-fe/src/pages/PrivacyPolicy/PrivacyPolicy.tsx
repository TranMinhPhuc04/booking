import { BookingLayout } from '../../layouts'
import { commonSettings } from '../../utils/settings'

const PrivacyPolicy = () => {
  const privacyPolicy = commonSettings.getStorage('privacy_policy') as string
  console.log('privacyPolicy', privacyPolicy)

  return (
    <BookingLayout title='Privacy Policy'>
      <div dangerouslySetInnerHTML={{ __html: privacyPolicy }} />
    </BookingLayout>
  )
}

export default PrivacyPolicy
