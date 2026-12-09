import { HeaderBack } from '@/components'
import { useConfig } from '@/context/ConfigContext'

const Privacy = () => {
  const { pac } = useConfig()
  return (
    <div className='h-screen bg-white flex flex-col'>
      <div className='p-4 flex-1 overflow-y-auto'>
        <HeaderBack title='Privacy policy' closeTo='/' />
        <div className='m-4'>
          <div dangerouslySetInnerHTML={{ __html: pac }} />
        </div>
      </div>
    </div>
  )
}

export default Privacy
