import { Suspense } from 'react';
import { useRoutes } from 'react-router-dom';
import { LoadingSpinner } from '../components';
import routes from '../constants/initialRoute';
const AppRoutes = () => {
  const route = useRoutes(routes);
  return (
    <Suspense fallback={<LoadingSpinner message="Loading the application..." />}>{route}</Suspense>
  );
};

export default AppRoutes;
