import { FC, JSX } from 'react'
import { useTenantConfig } from './hooks'
import { ErrorBoundary } from 'react-error-boundary'
import { FallbackErrorBoundary } from './components'
import AppRoutes from './routes/AppRoutes'

const AppComponent: FC = (): JSX.Element => {
  const tenant = useTenantConfig()
  console.log('🔍 Tenant:', tenant)

  return (
    <ErrorBoundary fallbackRender={FallbackErrorBoundary}>
      <AppRoutes />
    </ErrorBoundary>
  )
}

export default AppComponent
