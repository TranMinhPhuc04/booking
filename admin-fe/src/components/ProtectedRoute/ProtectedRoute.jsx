// components/ProtectedRoute.jsx
import { usePermissions } from '../../context/PermissionContext';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, moduleName, viewName, manageName }) => {
  const { canView, loading, canManage } = usePermissions();
  if (loading) {
    return <div>Loading...</div>; // Hoặc loading spinner
  }

  if (viewName && !canView(moduleName, viewName)) {
    return <Navigate to="/not-found" replace />;
  }

  if (manageName && !canManage(moduleName, manageName)) {
    return <Navigate to="/not-found" replace />;
  }

  return children;
};

export default ProtectedRoute;