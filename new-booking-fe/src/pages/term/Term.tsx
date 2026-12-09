import { HeaderBack } from '../../components'
import { useConfig } from '../../context/ConfigContext'

const Terms = () => {
  const { toc } = useConfig()
  return (
    <div className='h-screen bg-white flex flex-col'>
      <div className='p-4 flex-1 overflow-y-auto'>
        <HeaderBack title='Terms of service' closeTo='/' />

        <div className='mt-4'>
          <div dangerouslySetInnerHTML={{ __html: toc }} />
        </div>
      </div>
    </div>
  )
}

export default Terms
