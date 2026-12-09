import { Suspense, FC } from 'react'
import { Routes, Route } from 'react-router'
import { map } from 'lodash'
import { Box } from '@mui/material'
import { GradientCircularProgress, NotFound } from '../components'
import routes from '../constants/intialRoute'

const AppRoutes: FC = () => {
  const renderRoute = () =>
    map(routes, ({ path, Component, Layout }) => (
      <Route
        key={path}
        path={path}
        element={
          <Layout>
            <Component />
          </Layout>
        }
      />
    ))
  return (
    <Suspense
      fallback={
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
          <GradientCircularProgress />
        </Box>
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
