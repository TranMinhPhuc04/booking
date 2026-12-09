// context/PermissionContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import AuthServices from '../services/Auth.services';
// import data from './../../payload.json';

const PermissionContext = createContext();

export const PermissionProvider = ({ children }) => {
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  // Load permissions từ backend hoặc localStorage
  useEffect(() => {
    loadPermissions();
  }, []);

  const loadPermissions = async () => {
    try {
      setLoading(true);

      // Lấy từ localStorage hoặc API
      const storedPermissions = await AuthServices.getPermissionForUser();
      // const storedPermissions = data;
      // convert data from storedPermissions
      const newDataPermissions = {};
      Object.entries(storedPermissions).forEach(([key, data]) => {
        newDataPermissions[key] = data.value;
      });
      if (storedPermissions) {
        setPermissions(newDataPermissions);
      }
    } catch (error) {
      console.error('Error loading permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check quyền thao tác (manage)
  const canManage = (moduleName, action) => {
    const module = permissions[moduleName];
    if (!module || !module.manage) return false;

    const manageAction = module.manage.value[action];
    return manageAction && manageAction.value;
  };

  // Check quyền xem nội dung (view)
  const canView = (moduleName, content) => {
    const module = permissions[moduleName];
    if (!module || !module.view) return false;

    const viewContent = module.view.value[content];
    return viewContent && viewContent.value;
  };

  // Check quyền dựa trên permission code
  const hasPermission = permissionCode => {
    if (!permissions || !permissionCode) {
      return false;
    }

    // Tách permission code thành các phần
    const parts = permissionCode.split('.');
    if (parts.length < 2) {
      return false;
    }

    const moduleName = parts[0];
    const action = parts[1];
    const subAction = parts.slice(2).join('-');

    const module = permissions[moduleName];
    if (!module) {
      return false;
    }

    // Kiểm tra quyền manage
    if (action === 'manage' && module.manage && module.manage.value) {
      if (subAction && module.manage.value[subAction]) {
        return module.manage.value[subAction].value === true;
      }
      return false;
    }

    // Kiểm tra quyền view
    if (action === 'view' && module.view && module.view.value) {
      if (subAction && module.view.value[subAction]) {
        return module.view.value[subAction].value === true;
      }
      return false;
    }

    return false;
  };

  const value = {
    permissions,
    loading,
    canManage,
    canView,
    hasPermission,
  };

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
};

export const usePermissions = () => {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermissions must be used within PermissionProvider');
  }
  return context;
};
