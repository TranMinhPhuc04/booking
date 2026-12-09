import { Routes, Route } from 'react-router-dom'
import { map } from 'lodash'
import { NotFound, ProtectedRoute } from '../components'
import routes from '../constants/routes'
import { Suspense } from 'react'

const AppRoutes = () => {
  const renderRoute = () =>
    map(routes, ({ path, Component, Layout, protected: isProtected }) => (
      <Route
        key={path}
        path={path}
        element={
          <Layout>
            {isProtected ? (
              <ProtectedRoute allowedRoutes={['/', '/location/:location']}>
                <Component />
              </ProtectedRoute>
            ) : (
              <Component />
            )}
          </Layout>
        }
      />
    ))

  return (
    <Suspense
      fallback={
        <div className='absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50'>
          <div className='flex flex-col items-center gap-3'>
            <div className='animate-spin rounded-full h-8 w-8 border-4 border-orange-500 border-t-transparent'></div>
          </div>
        </div>
      }
    >
      <Routes>
        {renderRoute()}
        <Route path='*' element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default AppRoutes
